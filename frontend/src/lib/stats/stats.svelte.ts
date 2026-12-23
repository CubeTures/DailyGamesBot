// What the stats pages show, asking the server for it, and how they write
// what depends on that. The server does the maths (src/stats/).
import { createContext, tick } from "svelte";
import { innerWidth } from "svelte/reactivity/window";
import { ApiError, getJson } from "#lib/shared/api.ts";
import { boot, type Game } from "#lib/shared/boot.ts";
import { playerName, serverName } from "#lib/shared/format.ts";
import { recallJson, rememberJson } from "#lib/shared/storage.ts";
import {
	everyoneIn,
	hasAll,
	makePick,
	othersIn,
	pickedPeople,
	restorePick,
	type Pick,
} from "./pick.ts";
import type {
	GameRecord,
	People,
	PickableServer,
	Reply,
	Result,
	Scale,
} from "./replies.ts";
import { count, duration, isWin, plural, signed } from "./text.ts";

const DAY_MS = 864e5;

export type PageName = Reply["page"];
export interface Route {
	page: PageName;
	/** A Discord ID or a game's name. */
	id: string;
}

/** What the server is asked for. */
export interface Asked {
	period: "week" | "month" | "all";
	/** Periods before the current one. */
	back: number;
	by: "share" | "elo";
	/** The game whose matrix shows, or '' for all. */
	matrix: string;
	versus: string;
}

/** What only changes the drawing. */
export interface Look {
	/** The long list that's opened. */
	open: string;
	/** The games table's column. */
	sort: string;
	// The player page's month (counting back), day and rival.
	month: number;
	day: number | null;
	rival: string | null;
}

/** The games the stats pages cover, by name. */
export const GAMES: Record<
	string,
	Game & { stats: NonNullable<Game["stats"]> }
> = Object.fromEntries(
	Object.values(boot.games).flatMap((game) =>
		game.stats ? [[game.name, { ...game, stats: game.stats }]] : []
	)
);

export function titleOf(game: string): string {
	return GAMES[game]!.fullTitle;
}

/** #group, #player-<Discord ID> or #game-<name>. */
function routeIn(hash: string): Route {
	const [, page, id] = /^#(player|game)-(\w+)$/.exec(hash) ?? [];
	if (page === "player" || (page === "game" && Object.hasOwn(GAMES, id!)))
		return { page, id: id! };
	return { page: "group", id: "" };
}

export class Stats {
	/** Who can be picked. null until the server has said. */
	private people = $state.raw<People | null>(null);
	private route = $state.raw<Route>(routeIn(location.hash));
	private asked: Asked = {
		period: "month",
		back: 0,
		by: "share",
		matrix: "",
		versus: "",
	};

	/**
	 * The page showing, with what it was asked for. null while loading; the
	 * one before stays up meanwhile if it's of the same thing.
	 */
	shown = $state.raw<{ reply: Reply; asked: Asked } | null>(null);
	error = $state<string | null>(null);
	look = $state.raw<Look>({
		open: "",
		sort: "played",
		month: 0,
		day: null,
		rival: null,
	});

	/** Phones get fewer columns and lines, not smaller ones. */
	phone = $derived((innerWidth.current ?? 0) <= 600);
	/** Whether halves are side by side. */
	wide = $derived((innerWidth.current ?? 0) > 760);

	// ---------- Loading ----------

	async start(): Promise<void> {
		try {
			const people = await getJson<People>("/api/stats/people");
			// The primary server first.
			people.servers.sort(
				(a, b) =>
					Number(b.id === people.primary) -
					Number(a.id === people.primary)
			);
			this.pick = restorePick(recallJson("stats_pick"), people);
			this.people = people;
		} catch (e) {
			this.fail(e);
			return;
		}
		this.load();
	}

	/** Goes where the address says. */
	follow(): void {
		if (!this.people) return;
		const route = routeIn(location.hash);
		if (route.page !== this.route.page || route.id !== this.route.id) {
			this.route = route;
			this.shown = null;
			this.asked = { ...this.asked, versus: "" };
			this.look = {
				...this.look,
				day: null,
				rival: null,
				month: 0,
				open: "",
			};
		}
		this.load();
	}

	ask(asked: Partial<Asked>): void {
		if (asked.period) asked.back = 0;
		this.asked = { ...this.asked, ...asked };
		this.load();
	}

	private requests = 0;

	private async load(): Promise<void> {
		const { page, id } = this.route;
		const request = ++this.requests;
		const { asked } = this;
		const params: Record<string, string> = {
			tz: Intl.DateTimeFormat().resolvedOptions().timeZone || "",
			guilds: this.pick.guilds.join(","),
			people: [this.me, ...this.pick.people].join(","),
		};
		if (page === "group") {
			const { period, back, by, matrix } = asked;
			Object.assign(params, { period, back: String(back), by, matrix });
		} else if (page === "player") params.id = id;
		else Object.assign(params, { game: id, versus: asked.versus });
		this.error = null;
		try {
			const reply = {
				page,
				...(await getJson<object>(`/api/stats/${page}`, params)),
			} as Reply;
			if (request !== this.requests) return;
			const moved = !this.shown;
			// It may not go back as far as asked.
			if (reply.page === "group")
				this.asked = { ...asked, back: reply.period.back };
			this.shown = { reply, asked: this.asked };
			if (!moved) return;
			await tick();
			scrollTo(0, 0);
		} catch (e) {
			if (request === this.requests) this.fail(e);
		}
	}

	private fail(error: unknown): void {
		this.shown = null;
		this.error =
			error instanceof ApiError && error.status === 404
				? "There's no such page."
				: "Couldn't load the stats. Check your connection and reload.";
	}

	// ---------- Getting around ----------

	nav = $derived.by(() => {
		if (!this.people) return [];
		const { page, id } = this.route;
		return [
			{ page: "group", href: "#group", label: "Group" },
			{
				page: "player",
				href: "#player-" + this.me,
				label: page === "player" && !this.isMe(id) ? "Players" : "You",
			},
			{
				page: "game",
				href: "#game-" + (page === "game" ? id : this.people.favourite),
				label: "Games",
			},
		].map((link) => ({ ...link, current: link.page === page }));
	});

	title = $derived.by(() => {
		if (!this.shown) return "Daily Games stats";
		const { page, id } = this.route;
		const title =
			page === "group"
				? "Group"
				: page === "player"
					? this.nameOf(id)
					: titleOf(id);
		return `${title} – Daily Games stats`;
	});

	/** Every game, most played first. */
	get games(): string[] {
		return this.people?.games ?? [];
	}

	// ---------- Long lists ----------

	isOpen(list: string): boolean {
		return this.look.open === list;
	}
	toggleOpen(list: string): void {
		this.look = { ...this.look, open: this.isOpen(list) ? "" : list };
	}

	/**
	 * For a long list that shows its first `n` rows and the viewer's own until
	 * it's opened, or all if that would save only a row or two.
	 */
	shorten<Row>(
		list: string,
		rows: Row[],
		n: number,
		playerOf?: (row: Row) => string
	): Row[] {
		if (this.isOpen(list) || rows.length <= n + 2) return rows;
		return rows.filter(
			(row, i) => i < n || (playerOf && this.isMe(playerOf(row)))
		);
	}

	// ---------- Who is compared ----------
	// Whole servers and single people, picked in the bar above every page and
	// saved in the browser.

	private pick = $state.raw<Pick>({ guilds: [], people: [] });
	picked = $derived(
		this.people ? pickedPeople(this.pick, this.people) : new Set<string>()
	);

	get servers(): PickableServer[] {
		return this.people?.servers ?? [];
	}
	/** The viewer. */
	get me(): string {
		return this.people?.me ?? "";
	}
	primaryServer = $derived(
		this.servers.find((s) => s.id === this.people?.primary)
	);
	/** The server picked with nobody else, if the pick is one. */
	pickedServer = $derived(
		this.servers.find((s) => {
			const others = this.othersIn(s);
			return (
				others.length === this.picked.size - 1 &&
				hasAll(this.picked, others)
			);
		})
	);
	pickName = $derived.by(() => {
		if (this.pickedServer) return serverName(this.pickedServer);
		if (this.picked.size === 1) return "Just you";
		return this.picked.size === everyoneIn(this.servers, this.me).size
			? "All your servers"
			: count(this.picked.size) + " people";
	});

	othersIn(server: PickableServer): string[] {
		return othersIn(server, this.me);
	}
	isPickedWhole(server: PickableServer): boolean {
		return this.pick.guilds.includes(server.id);
	}

	private setPick(picked: ReadonlySet<string>, whole: string[]): void {
		this.pick = makePick(picked, whole, this.people!);
		rememberJson("stats_pick", this.pick);
		this.load();
	}
	pickOnly(servers: PickableServer[]): void {
		this.setPick(
			everyoneIn(servers, this.me),
			servers.map((s) => s.id)
		);
	}
	toggleServer(server: PickableServer, on: boolean): void {
		const picked = new Set(this.picked);
		for (const id of this.othersIn(server)) {
			if (on) picked.add(id);
			else picked.delete(id);
		}
		const { guilds } = this.pick;
		this.setPick(
			picked,
			on
				? [...guilds, server.id]
				: guilds.filter((id) => id !== server.id)
		);
	}
	togglePerson(id: string, on: boolean): void {
		const picked = new Set(this.picked);
		if (on) picked.add(id);
		else picked.delete(id);
		// Ticking the last of a server picks the server.
		const theirs = on
			? this.servers.filter((s) => s.members.includes(id))
			: [];
		this.setPick(picked, [...this.pick.guilds, ...theirs.map((s) => s.id)]);
	}

	// ---------- Writing people ----------

	isMe(id: string): boolean {
		return id === this.me;
	}
	nameOf(id: string): string {
		return this.isMe(id) ? "You" : playerName(id, this.people?.names[id]);
	}
	/** The same, mid-sentence. */
	nameInSentence(id: string): string {
		return this.isMe(id) ? "you" : this.nameOf(id);
	}
	/** Sorts by name, the viewer first. */
	byName = (a: string, b: string): number =>
		Number(this.isMe(b)) - Number(this.isMe(a)) ||
		this.nameOf(a).localeCompare(this.nameOf(b));

	// Whether there's anyone from outside the primary server to tell its
	// players from.
	private mixed = $derived.by(() => {
		const { primaryServer, picked } = this;
		if (!primaryServer) return false;
		const reply = this.shown?.reply;
		const listed = [
			...picked,
			...(reply?.page === "player" ? [reply.player] : []),
		];
		return listed.some((id) => !primaryServer.members.includes(id));
	});

	/**
	 * The class coloring a player's row or name, as on the launcher's
	 * scoreboard: the viewer, or someone from their primary server where there
	 * are others.
	 */
	whoClass(id: string): string {
		if (this.isMe(id)) return "me";
		return this.mixed && this.primaryServer?.members.includes(id)
			? "primary"
			: "";
	}

	// ---------- Writing scores ----------

	private scaleOf(game: string): Scale {
		return this.shown?.reply.scales[game] ?? { lo: 0, top: 1, step: 1 };
	}
	hasFewScores(game: string): boolean {
		const { lo, top } = this.scaleOf(game);
		return top - lo <= 12;
	}

	/** A score of `game`, or an average of some. */
	formatScore(game: string, n: number | null): string {
		if (n === null) return "–";
		const { scoreIsPar, scoreSuffix } = GAMES[game]!.stats;
		const tenths = Math.round(n * 10) / 10;
		if (scoreIsPar) return n === 0 ? "par" : signed(tenths);
		const { step, top } = this.scaleOf(game);
		const shown = step < 1 || top <= 10 ? tenths : Math.round(n);
		return (shown < 0 ? "−" + Math.abs(shown) : count(shown)) + scoreSuffix;
	}
	/** A loss is "–", as on the launcher. */
	resultScore(result: Result): string {
		return isWin(result)
			? this.formatScore(result.game, result.score)
			: "–";
	}
	/** A game's group record. */
	recordValue(record: GameRecord, game: string): string {
		switch (record.kind) {
			case "best":
				return this.formatScore(game, record.value.score);
			case "fastest":
				return duration(record.value.time);
			case "streak":
				return plural(record.value.days, "day");
			case "champion":
				return record.value.share + "% beaten";
		}
	}

	// ---------- Writing days ----------

	utcDate(day: number): Date {
		return new Date(Date.parse(this.shown!.reply.first) + day * DAY_MS);
	}
	/** The other way round. */
	dayOf(date: Date): number {
		return Math.round(
			(date.getTime() - Date.parse(this.shown!.reply.first)) / DAY_MS
		);
	}
	formatDay(day: number): string {
		const { today } = this.shown!.reply;
		if (day === today) return "Today";
		const date = this.utcDate(day);
		const thisYear =
			date.getUTCFullYear() === this.utcDate(today).getUTCFullYear();
		return date.toLocaleDateString("en-US", {
			month: "short",
			day: "numeric",
			year: thisYear ? undefined : "numeric",
			timeZone: "UTC",
		});
	}
	formatDays(from: number, to: number): string {
		return from === to
			? this.formatDay(from)
			: `${this.formatDay(from)} – ${this.formatDay(to)}`;
	}

	// ---------- Pointing at things ----------

	/** Whose line is picked out in the chart, by pointing at them in the standings or back. */
	lit = $state<string | null>(null);
}

export const RECORD_TITLES: Record<GameRecord["kind"], string> = {
	best: "Best score",
	fastest: "Fastest",
	streak: "Longest streak",
	champion: "Champion",
};

export const [getStats, setStats] = createContext<Stats>();
