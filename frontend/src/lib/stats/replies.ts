// What /api/stats/* answer (src/stats/). Days count from a reply's `first`.

export interface People {
	/** The viewer. */
	me: string;
	primary: string | null;
	servers: PickableServer[];
	names: Record<string, string | null>;
	/** Most played first. */
	games: string[];
	favourite: string;
}

export interface PickableServer {
	id: string;
	name: string | null;
	members: string[];
}

export interface Result {
	game: string;
	player: string;
	day: number;
	score: number | null;
	lost: boolean;
	time: number | null;
	place: number;
	/** How many played the puzzle. */
	field: number;
}
/** With how good it was by the player's own standards. */
export interface OwnResult extends Result {
	percent: number;
}

/** Meetings between two players: puzzles both finished. */
export interface Meetings {
	won: number;
	drawn: number;
	lost: number;
	met: number;
	share: number | null;
}

/** A group record (src/stats/records.py). */
export type GameRecord = {
	player: string;
	day?: number;
	live?: boolean;
	met?: number;
} & (
	| { kind: "best"; value: { score: number } }
	| { kind: "fastest"; value: { time: number } }
	| { kind: "streak"; value: { days: number } }
	| { kind: "champion"; value: { share: number } }
);

export interface StandingsRow {
	player: string;
	rank: number | null;
	value: number | null;
	/** Whether it shows before the list is opened. */
	near: boolean;
}
export interface Standings<Row extends StandingsRow> {
	/** The fewest shared puzzles that rank. */
	least: number;
	rows: Row[];
}

export interface Scale {
	lo: number;
	top: number;
	step: number;
}
interface Envelope {
	/** A date. */
	first: string;
	today: number;
	last: number;
	scales: Record<string, Scale>;
}
interface Empty extends Envelope {
	empty: true;
}

// ---------- The group ----------

/** An award (src/stats/awards.py). */
export type Award = {
	player?: string;
	game?: string;
	day?: number;
	result?: Result;
} & (
	| { kind: "best"; result: Result; percent: number }
	| { kind: "improved"; player: string; points: number }
	| { kind: "upset"; result: Result; other: Result }
	| { kind: "photo"; other: string; seconds: number }
	| { kind: "allrounder"; games: number }
	| { kind: "fullest"; game: string; players: number; winner: string }
);

export interface GroupRow extends StandingsRow {
	/** Since the period before. */
	moved: number | "new" | null;
	met: number;
}

export interface ChartLine {
	player: string;
	/** Its place among the lines. */
	index: number;
	points: [day: number, value: number][];
}

export interface Champion {
	game: string;
	top: { player: string; value: number } | null;
	second: string;
	/** The viewer's rank. */
	mine: number | null;
	rated: number;
}

export interface GroupReply extends Envelope {
	page: "group";
	period: { from: number; to: number; back: number; most_back: number };
	players: number;
	finished: number;
	awards: Award[];
	standings: Standings<GroupRow>;
	chart: { start: number; cut: boolean; lines: ChartLine[] };
	champions: Champion[];
	turnout: {
		from: number;
		to: number;
		rows: { player: string; days: Record<number, number> }[];
	};
	matrix: {
		players: string[];
		all: number;
		cells: Record<string, Record<string, Meetings | undefined>>;
	};
}

// ---------- A player ----------

export interface PlayerGame {
	game: string;
	played: number;
	streak: number;
	usual: number | null;
	best: Result | null;
	form: OwnResult[];
	share: number | null;
	met: number;
}

export interface Duel extends Meetings {
	player: string;
	/** The latest meetings: 1 won, 0.5 tied, 0 lost. */
	last: number[];
	games: (Meetings & { game: string })[];
}

export interface PlayerPage extends Envelope {
	empty?: undefined;
	player: string;
	share: number | null;
	rank: number | null;
	rated: number;
	firsts: number;
	achievements: { game: string; records: GameRecord[] }[];
	record_count: number;
	since: number;
	favourites: string[];
	against: Meetings | null;
	finished: number;
	/** Of those, how many weren't alone. */
	company: number;
	longest: { game: string; days: number };
	results: OwnResult[];
	games: PlayerGame[];
	duels: Duel[];
	menu: string[];
	/** Puzzles by hour of the day; null on anyone else's page. */
	hours: number[] | null;
}
export type PlayerReply = { page: "player" } & (
	PlayerPage | (Empty & { player: string })
);

// ---------- A game ----------

export interface GameRow extends StandingsRow {
	usual: number | null;
	form: OwnResult[];
}

/** Scores from `from` to `to`, or more; or losses. */
export interface Bin {
	from: number;
	to: number;
	lost: boolean;
	more: boolean;
	/** Shares of the viewer's results and of everyone else's. */
	me: number;
	all: number;
}

export interface Puzzle {
	day: number;
	players: number;
	top: Result;
	/** The subject's. */
	theirs: Result | null;
}

/** What happened inside a game (src/stats/panel.py). */
export type Inside = { title: string; results: number } & (
	| {
			kind: "split";
			parts: { label: string; color: string }[];
			mine: number[];
			rest: number[];
	  }
	| { kind: "rounds"; rounds: { name: string; me: number; all: number }[] }
);

/** A result with a score, in the chart over time. */
export type Win = Result & { score: number };

export interface GamePage extends Envelope {
	empty?: undefined;
	game: string;
	mine: {
		usual: number | null;
		best: Result | null;
		time: number | null;
		streak: number;
		longest: number;
		played: number;
		today: Result | null;
	};
	others: { usual: number | null; time: number | null };
	total: number;
	standings: Standings<GameRow>;
	/** Who the charts follow: the viewer, or whoever leads until they've played. */
	subject: string;
	versus: string | null;
	compare: string[];
	spread: Bin[];
	recent: Puzzle[];
	trend: { results: Win[]; versus: Win[] };
	inside: Inside | null;
	records: GameRecord[];
	toughest: { day: number; players: number; best: Result } | null;
}
export type GameReply = { page: "game" } & (
	GamePage | (Empty & { game: string })
);

export type Reply = GroupReply | PlayerReply | GameReply;
