// What the launcher shows, and what its controls do.
import { goto } from "$app/navigation";
import { createContext, flushSync } from "svelte";
import { getJson, postJson } from "#lib/shared/api.ts";
import { boot, type Game } from "#lib/shared/boot.ts";
import { playerName } from "#lib/shared/format.ts";
import { gameDay, isoDate } from "#lib/shared/game-day.ts";
import {
	recall,
	recallJson,
	remember,
	rememberJson,
} from "#lib/shared/storage.ts";
import { addDays, dayTitle, parseDay, type Day } from "./days.ts";
import {
	groupByGame,
	playerCount,
	rank,
	visibleRanks,
	type ByGame,
	type Result,
} from "./results.ts";

const REFRESH_MS = 30_000;
/** In place of a server's ID: every server the viewer is in. */
export const ALL_SERVERS = "all";
// What a click in edit mode goes through.
const HIDE_CYCLE = ["shown", "card", "all"] as const;

export type HideLevel = (typeof HIDE_CYCLE)[number];

export interface Server {
	id: string;
	name: string | null;
}

/** A row of a scoreboard. */
export interface Row {
	result: Result;
	/** From 0. */
	rank: number;
	/** It arrived while the page was open. */
	isNew: boolean;
}

export interface BoardData {
	game: Game;
	ranked: Result[];
	rows: Row[];
	/** Its place among the boards, by which they come in one after another. */
	index: number;
	entering: boolean;
	/** A new result is below the cut. */
	hiddenNew: boolean;
	/** How many of the primary server's players are. */
	hiddenPrimary: number;
	hasMine: boolean;
}

/** The scoreboards of a game's modes, or the one of a game without. */
export interface BoardGroup {
	name: string;
	isStack: boolean;
	boards: BoardData[];
}

export type DialogContent = { game: Game; title: string } & (
	| { view: "announcement"; result: Result; back?: () => void }
	| { view: "everyone"; ranked: Result[]; focus?: string }
	| { view: "invite" }
);

interface Streak {
	days: number;
	last_day: Day;
}

/** A stack of modes on the page (ModeStack.svelte). */
export interface Shuffler {
	group: string;
	/**
	 * Called before `game` is put on top; what it returns is called once the
	 * page shows that, to animate the change.
	 */
	shuffle(game: string, direction: 1 | -1): (() => void) | null;
}

/** A game by name, which may since have been removed. */
export function gameNamed(name: string): Game {
	return (
		boot.games[name] ?? {
			name,
			title: name,
			fullTitle: name,
			mode: null,
			description: "",
			icon: null,
			url: "",
			coop: false,
			higherWins: false,
			reset: { minutes: 0, timezone: null },
			stats: null,
		}
	);
}

// The games with modes, by each mode's name, that game's included.
const stackOf = new Map(
	boot.stacks
		.filter((stack) => stack.length > 1)
		.flatMap((stack) => stack.map((game) => [game, stack] as const))
);

const games = Object.values(boot.games);

export class Launcher {
	// ---------- The viewer ----------

	/** Their Discord ID, once the server has said. */
	viewer = $state<string | null>(null);
	/** The servers they've registered with by running /play in them. */
	servers = $state.raw<Server[]>([]);
	/** Whose scores show, beside the viewer's own: a server's ID, or null with none. */
	server = $state<string | null>(null);
	primaryName = $state<string | null>(null);

	async start(): Promise<void> {
		// Left over from when the page kept the token (and before it, the
		// Discord ID) itself.
		localStorage.removeItem("token");
		localStorage.removeItem("discord_id");
		// The scoreboard waits for the viewer's ID: it marks their rows, and
		// whether they've played tomorrow's games decides the day it opens on.
		try {
			const me = await getJson<{
				discord_id: string;
				guilds: Server[];
				primary_guild: string | null;
			}>("/api/me");
			this.viewer = me.discord_id;
			this.setUpServers(me.guilds, me.primary_guild);
			this.loadPings();
			this.loadHidden();
			this.loadInvites();
		} catch {
			// The page still shows the games.
		}
		this.setViewDay(this.dayInAddress(), true);
		if (this.viewDay) this.refresh();
	}

	/** Refreshes until the function returned is called. */
	keepFresh(): () => void {
		const timer = setInterval(() => {
			if (!this.ready) return;
			// The server couldn't be reached when the page opened.
			if (this.viewer === null) this.start();
			else this.refresh();
		}, REFRESH_MS);
		return () => clearInterval(timer);
	}

	// Opens on the server last picked in this browser, else the primary one.
	private setUpServers(servers: Server[], primary: string | null): void {
		this.servers = servers;
		const ids = servers.map((s) => s.id);
		const last = recall("guild");
		const options = servers.length > 1 ? [...ids, ALL_SERVERS] : ids;
		this.server =
			last !== null && options.includes(last)
				? last
				: primary !== null && ids.includes(primary)
					? primary
					: (ids[0] ?? null);
		this.primaryName = servers.find((s) => s.id === primary)?.name ?? null;
	}

	pickServer(server: string): void {
		this.server = server;
		remember("guild", server);
		this.shown = null;
		this.latest = null;
		this.boards = null;
		if (this.viewDay) this.loadDay(this.viewDay);
		else this.refresh();
	}

	// ---------- Days ----------
	// Results are filed by game day (when each game's puzzle changes), so a
	// game that resets in another time zone shows on the board of its puzzle's
	// date, which may be the viewer's tomorrow or yesterday.

	today = $state<Day>("");
	/** The game day of each game's current puzzle. */
	gameDays = $state.raw<Record<string, Day>>({});
	// The latest day the viewer has a result on if that's ahead of today
	// (they've moved on to puzzles that reset before their midnight), else
	// today. null until refresh() has first looked.
	private homeDay = $state<Day | null>(null);
	/** null to follow the home day, also across midnight. */
	viewDay = $state<Day | null>(null);

	/** Where the scoreboard opens, and where the button back goes. */
	home = $derived(
		this.homeDay !== null && this.homeDay >= this.today
			? this.homeDay
			: this.today
	);
	shownDay = $derived(this.viewDay ?? this.home);
	/** The last day with a puzzle out: tomorrow while some game is on it. */
	lastDay = $derived(
		Object.values(this.gameDays).reduce(
			(a, b) => (b > a ? b : a),
			this.today
		)
	);
	// Until the home day is known, don't flash today's title before moving on
	// to tomorrow's.
	title = $derived(
		this.viewDay || this.homeDay
			? dayTitle(this.shownDay, this.today)
			: "Today's scores"
	);
	/** Goes up as the scoreboard moves to another day. */
	moves = $state(0);
	/** Which side new boards slide in from: where the viewer moved towards. */
	slide = $state<-1 | 0 | 1>(0);
	// The day of the last move, once the home day is known.
	private movedTo: Day | null = null;

	constructor() {
		this.readClock();
	}

	private readClock(): void {
		this.today = isoDate(new Date());
		this.gameDays = Object.fromEntries(
			games.map((g) => [g.name, gameDay(g.reset)])
		);
	}

	// Kept in the address as #day=YYYY-MM-DD, so it can be linked.
	private dayInAddress(): Day | null {
		return parseDay(/^#day=(.*)$/.exec(location.hash)?.[1]);
	}

	private writeAddress(): void {
		const url = new URL(location.href);
		url.hash = this.viewDay ? `day=${this.viewDay}` : "";
		goto(url, { shallow: true, replace: true });
	}

	readAddress(): void {
		if (this.ready) this.setViewDay(this.dayInAddress(), true);
	}

	setViewDay(day: Day | null, fromAddress = false): void {
		this.readClock();
		const from = this.shownDay;
		const isHome = this.homeDay !== null && day === this.home;
		this.viewDay = day && day <= this.lastDay && !isHome ? day : null;
		if (!fromAddress) this.writeAddress();
		this.move(from);
		if (this.viewDay) this.loadDay(this.viewDay);
		else this.refresh();
	}

	private move(from: Day): void {
		const to = this.shownDay;
		this.slide = to < from ? -1 : to > from ? 1 : 0;
		if (this.viewDay || this.homeDay) this.movedTo = to;
		this.moves++;
		this.shown = null;
	}

	// ---------- Results ----------

	/** Whether the server has said who the viewer is, so there's a day showing. */
	private get ready(): boolean {
		return this.moves > 0;
	}

	/** The viewer's result for each game's current puzzle. */
	mine = $state.raw<Record<string, Result>>({});
	/** Games finished while the page was open. */
	justDone = $state.raw<ReadonlySet<string>>(new Set());
	private sawCards = false;

	private fetchResults(day: Day): Promise<Result[]> {
		return getJson("/api/results", {
			day,
			...(this.server && { guild: this.server }),
		});
	}

	// A card's "done" is for its game's current puzzle, whatever day the
	// scoreboard shows, and a game that resets in an earlier time zone may
	// already be on the viewer's tomorrow. So this gets today plus any such
	// day. That's also every day the home day can be, and the scoreboard
	// follows it forward when the viewer's first result on tomorrow lands.
	async refresh(): Promise<void> {
		this.readClock();
		const { today, gameDays, server } = this;
		const days = [...new Set([today, ...Object.values(gameDays)])];
		let byDay: Record<Day, ByGame>;
		try {
			const lists = await Promise.all(
				days.map((day) => this.fetchResults(day))
			);
			byDay = Object.fromEntries(
				days.map((day, i) => [day, groupByGame(lists[i]!)])
			);
		} catch {
			return; // Next time, then.
		}
		this.setMine(byDay, gameDays);
		this.loadStreaks();

		this.homeDay = days
			.filter(
				(day) =>
					day > today &&
					Object.values(byDay[day]!).some((r) => this.hasMine(r))
			)
			.reduce((a, b) => (b > a ? b : a), today);
		if (this.viewDay === this.homeDay) {
			this.viewDay = null;
			this.writeAddress();
		}
		if (!this.viewDay && this.movedTo !== this.home)
			this.move(this.movedTo ?? this.home);
		// The viewer has switched servers since: its own refresh draws the boards.
		if (server !== this.server) return;
		const results = byDay[this.shownDay];
		if (results) this.showResults(results, this.shownDay);
		else if (this.failedDay === this.viewDay) this.loadDay(this.shownDay);
	}

	private setMine(
		byDay: Record<Day, ByGame>,
		gameDays: Record<string, Day>
	): void {
		const mine: Record<string, Result> = {};
		for (const [game, day] of Object.entries(gameDays)) {
			const result = byDay[day]?.[game]?.find(
				(r) => r.discord_id === this.viewer
			);
			if (result) mine[game] = result;
		}
		// Celebrate a result that arrives while the page is open.
		const isJustDone = (game: string) =>
			this.justDone.has(game) || (this.sawCards && !this.mine[game]);
		this.justDone = new Set(Object.keys(mine).filter(isJustDone));
		this.mine = mine;
		this.sawCards = true;
	}

	private hasMine(results: Result[]): boolean {
		return results.some((r) => r.discord_id === this.viewer);
	}

	private dayRequests = 0;
	/** The day that couldn't be loaded, for refresh() to try again. */
	private failedDay: Day | null = null;

	private async loadDay(day: Day): Promise<void> {
		const request = ++this.dayRequests;
		this.failedDay = null;
		this.boards = null;
		try {
			const results = await this.fetchResults(day);
			// A slow answer for a day the viewer has already left.
			if (request !== this.dayRequests || this.viewDay !== day) return;
			this.showResults(groupByGame(results), day);
		} catch {
			// Keep saying it's loading.
			if (request === this.dayRequests) this.failedDay = day;
		}
	}

	// ---------- Scoreboards ----------

	/** What to show, a message if there's no score, or null while loading. */
	boards = $state.raw<BoardGroup[] | string | null>(null);
	// What they were made from, to make them again when the viewer hides one.
	private latest: { byGame: ByGame; empty: string } | null = null;
	// The games, and "game:player"s, that showed last. null after a move, so
	// the next boards come in whole.
	private shown: Set<string> | null = null;

	private showResults(byGame: ByGame, day: Day): void {
		this.latest = { byGame, empty: this.emptyText(day) };
		this.drawBoards();
	}

	private emptyText(day: Day): string {
		if (this.viewer === null)
			return "Couldn't load the scores. Trying again soon.";
		// Without a server, there are only the viewer's own results.
		if (!this.server)
			return "Run /play in a Discord server to see its players' scores here.";
		if (day === this.today)
			return "Nobody has finished a game yet today. Be the first!";
		if (day > this.today) {
			return "Nobody has finished one of tomorrow's games yet. Be the first!";
		}
		return "Nobody finished a game that day.";
	}

	private drawBoards(): void {
		if (!this.latest) return;
		const { byGame, empty } = this.latest;
		const played = Object.keys(byGame);
		// A game's modes sort together, in their order.
		const place = (game: string) => stackOf.get(game)?.indexOf(game) ?? 0;
		const names = played
			.filter((game) => this.hidden[game] !== "all")
			.sort(
				(a, b) =>
					gameNamed(a).title.localeCompare(gameNamed(b).title) ||
					place(a) - place(b)
			);
		const before = this.shown;
		this.shown = new Set();
		if (!names.length) {
			this.boards = played.length
				? "Only games you've hidden have scores."
				: empty;
			return;
		}
		const groups: BoardGroup[] = [];
		for (const [index, name] of names.entries()) {
			const group = stackOf.get(name)?.[0] ?? name;
			if (groups.at(-1)?.name !== group) {
				groups.push({
					name: group,
					isStack: stackOf.has(name),
					boards: [],
				});
			}
			groups
				.at(-1)!
				.boards.push(this.board(name, byGame[name]!, index, before));
		}
		this.boards = groups;
	}

	private board(
		name: string,
		results: Result[],
		index: number,
		before: Set<string> | null
	): BoardData {
		const game = gameNamed(name);
		const ranked = rank(results, game.higherWins);
		const entering = !before?.has(name);
		this.shown!.add(name);
		const rows = ranked.map((result, i): Row => {
			const key = `${name}:${result.discord_id}`;
			this.shown!.add(key);
			return { result, rank: i, isNew: !entering && !before?.has(key) };
		});
		const visible = visibleRanks(ranked, this.viewer);
		const cut = rows.filter((row) => !visible.includes(row.rank));
		return {
			game,
			ranked,
			rows: visible.map((i) => rows[i]!),
			index,
			entering,
			hiddenNew: cut.some((row) => row.isNew),
			hiddenPrimary: cut.filter(({ result }) => result.in_primary).length,
			hasMine: this.hasMine(results),
		};
	}

	/** Every name on the boards showing, for the players announcements mention. */
	private nameOf(id: string): string | null | undefined {
		return Object.values(this.latest?.byGame ?? {})
			.flat()
			.find((r) => r.discord_id === id && r.name)?.name;
	}

	mentionName(result: Result, id: string): string {
		return playerName(id, this.nameOf(id) || result.names?.[id]);
	}

	// ---------- The dialog ----------

	dialog = $state.raw<DialogContent | null>(null);

	showAnnouncement(result: Result, back?: () => void): void {
		const game = gameNamed(result.game);
		const title = `${game.fullTitle} · ${playerName(result.discord_id, result.name)}`;
		this.dialog = { view: "announcement", game, title, result, back };
	}

	/** Coming back from a player's announcement, `focus` is them. */
	showEveryone(game: Game, ranked: Result[], focus?: string): void {
		const title = `${game.fullTitle} · ${playerCount(ranked.length)}`;
		this.dialog = { view: "everyone", game, title, ranked, focus };
	}

	// ---------- Streaks ----------

	private streaks = $state.raw<Record<string, Streak>>({});
	/** Games whose streak grew while the page was open. */
	streakUp = $state.raw<ReadonlySet<string>>(new Set());
	private sawStreaks = false;

	/**
	 * A streak of two or more game days: "live" when the viewer has played the
	 * game's current day and those before it in a row, "pending" when the run
	 * ended the day before (playing today keeps it going). A single day isn't a
	 * streak yet.
	 */
	streak(game: string): { days: number; state: "live" | "pending" } | null {
		const streak = this.streaks[game];
		const current = this.gameDays[game]!;
		if (!streak || streak.days < 2) return null;
		if (streak.last_day === current)
			return { days: streak.days, state: "live" };
		if (streak.last_day === addDays(current, -1))
			return { days: streak.days, state: "pending" };
		return null;
	}

	private async loadStreaks(): Promise<void> {
		try {
			const { streaks } = await getJson<{
				streaks: Record<string, Streak>;
			}>("/api/streaks");
			const live = () =>
				games
					.map((g) => g.name)
					.filter((g) => this.streak(g)?.state === "live");
			const before = new Set(live());
			this.streaks = streaks;
			this.streakUp = new Set(
				live().filter(
					(g) =>
						this.streakUp.has(g) ||
						(this.sawStreaks && !before.has(g))
				)
			);
			this.sawStreaks = true;
		} catch {
			// Next time, then.
		}
	}

	// ---------- Bells ----------
	// The bell on each card toggles the game's Discord role; the bot gives or
	// takes it within a few seconds.

	/** The games whose role the viewer has, once known. */
	pings = $state.raw<ReadonlySet<string> | null>(null);

	private async loadPings(): Promise<void> {
		if (!boot.rolesEnabled) return;
		try {
			const { games } = await getJson<{ games: string[] }>(
				"/api/subscriptions"
			);
			this.pings = new Set(games);
		} catch {
			// There are no bells, then.
		}
	}

	async setPinged(game: string, subscribed: boolean): Promise<void> {
		const set = (on: boolean) => {
			const pings = new Set(this.pings);
			if (on) pings.add(game);
			else pings.delete(game);
			this.pings = pings;
		};
		set(subscribed);
		try {
			await postJson("/api/subscriptions", { game, subscribed });
		} catch {
			set(!subscribed);
		}
	}

	// ---------- Hiding games ----------
	// The pencil beside "Games" lets players choose which games they see. While
	// editing, every card shows, and a click on one cycles it through shown,
	// card hidden, and card and scoreboard hidden. The choice is saved on the
	// server, and in the browser so hidden cards don't flash on load.

	editing = $state(false);
	private hidden = $state.raw<Record<string, HideLevel>>(
		recallJson("hidden_games") ?? {}
	);

	hideLevel(game: string): HideLevel {
		return this.hidden[game] ?? "shown";
	}

	private async loadHidden(): Promise<void> {
		try {
			this.setHidden(
				(
					await getJson<{ games: Record<string, HideLevel> }>(
						"/api/hidden"
					)
				).games
			);
		} catch {
			// Those the browser remembers, then.
		}
	}

	private setHidden(hidden: Record<string, HideLevel>): void {
		this.hidden = hidden;
		rememberJson("hidden_games", hidden);
		this.drawBoards();
	}

	private setHideLevel(game: string, level: HideLevel): void {
		const { [game]: _, ...others } = this.hidden;
		this.setHidden(
			level === "shown" ? others : { ...others, [game]: level }
		);
	}

	async cycleHidden(game: string): Promise<void> {
		const from = this.hideLevel(game);
		const level =
			HIDE_CYCLE[(HIDE_CYCLE.indexOf(from) + 1) % HIDE_CYCLE.length]!;
		this.setHideLevel(game, level);
		try {
			await postJson("/api/hidden", { game, level });
		} catch {
			this.setHideLevel(game, from);
		}
	}

	// ---------- Co-op invites ----------
	// Opening a co-op game's card first asks which of the viewer's servers the
	// bot should post a link to join them in when they start a game.

	/** The servers picked for each game; one without has yet to be asked about. */
	private invites = $state.raw<Record<string, string[]>>({});
	private invitesKnown = $state(false);

	private async loadInvites(): Promise<void> {
		if (!boot.rolesEnabled || !this.servers.length) return;
		try {
			this.invites =
				(
					await getJson<{ games?: Record<string, string[]> }>(
						"/api/invites"
					)
				).games ?? {};
		} catch {
			// Every server, then.
		}
		// Asks only now, so it never shows stale picks.
		this.invitesKnown = true;
	}

	/** Whether opening the game asks about invites first. */
	asksInvites(game: Game): boolean {
		return game.coop && this.invitesKnown;
	}

	/** No pick yet means all of them. */
	invited(game: string): string[] {
		return this.invites[game] ?? this.servers.map((s) => s.id);
	}

	async saveInvites(game: string, servers: string[]): Promise<void> {
		const before = this.invites;
		this.invites = { ...before, [game]: servers };
		try {
			await postJson("/api/invites", { game, guilds: servers });
		} catch {
			this.invites = before;
		}
	}

	// ---------- Stacks of modes ----------

	/** The mode on top of each stack, by group, as last picked in this browser. */
	private tops = $state.raw<Record<string, string>>(
		recallJson("stack_tops") ?? {}
	);

	/** The one of `modes` on top. */
	top(group: string, modes: string[]): string | undefined {
		const top = this.tops[group];
		return top !== undefined && modes.includes(top) ? top : modes[0];
	}

	/** The stacks on the page: a group can have one of cards and one of boards. */
	readonly stacks = new Set<Shuffler>();

	/**
	 * Brings `game` to the top of its group's stacks, the front ones flying off
	 * towards `direction` (1 for left, -1 for right).
	 */
	pickMode(group: string, game: string, direction: 1 | -1): void {
		const shuffles = [...this.stacks]
			.filter((stack) => stack.group === group)
			.map((stack) => stack.shuffle(game, direction));
		this.tops = { ...this.tops, [group]: game };
		rememberJson("stack_tops", this.tops);
		flushSync();
		for (const play of shuffles) play?.();
	}
}

export const [getLauncher, setLauncher] = createContext<Launcher>();
