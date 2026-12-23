// A day's results, as /api/results gives them, and how they rank.

export interface Result {
	game: string;
	discord_id: string;
	name: string | null;
	data: { score?: number | null; time_secs?: number | null; won?: boolean };
	captured_at: string;
	/** What the bot posts, or null if the game's config is gone. */
	announcement: string | null;
	/** With every server showing: whether they're in the viewer's primary one. */
	in_primary?: boolean;
	/** Of the players a co-op game's announcement mentions, who may have no row. */
	names?: Record<string, string>;
}

export type ByGame = Record<string, Result[]>;

/** Rows a scoreboard shows before the rest move to the full list. */
const BOARD_ROWS = 5;

export function isLost(result: Result): boolean {
	return result.data.won === false;
}

export function hasScore(result: Result): boolean {
	return typeof result.data.score === "number";
}

/** Just the number: players know each game's scale, so no "/6". */
export function formatScore(result: Result): string {
	return isLost(result) || !hasScore(result)
		? "–"
		: String(result.data.score);
}

// Lower is better unless `higherWins`; outright losses sort last, then no
// score. Ties go to the fastest time (results without one after those with),
// then the earliest finish.
function compare(a: Result, b: Result, higherWins: boolean): number {
	if (isLost(a) !== isLost(b)) return isLost(a) ? 1 : -1;
	if (hasScore(a) !== hasScore(b)) return hasScore(a) ? -1 : 1;
	if (hasScore(a) && a.data.score !== b.data.score) {
		const diff = a.data.score! - b.data.score!;
		return higherWins ? -diff : diff;
	}
	const aTime = a.data.time_secs ?? Infinity;
	const bTime = b.data.time_secs ?? Infinity;
	if (aTime !== bTime) return aTime < bTime ? -1 : 1;
	return a.captured_at < b.captured_at ? -1 : 1;
}

export function rank(results: Result[], higherWins: boolean): Result[] {
	return results.toSorted((a, b) => compare(a, b, higherWins));
}

/**
 * Which ranks (from 0) a scoreboard shows: everyone, or if that's too many the
 * top ones, with the viewer's own in place of the last if lower. Cutting a
 * single row would save nothing, so that never happens.
 */
export function visibleRanks(
	ranked: Result[],
	viewer: string | null
): number[] {
	if (ranked.length <= BOARD_ROWS + 1) return ranked.map((_, i) => i);
	const top = Array.from({ length: BOARD_ROWS }, (_, i) => i);
	const mine = ranked.findIndex((r) => r.discord_id === viewer);
	if (mine >= BOARD_ROWS) top[BOARD_ROWS - 1] = mine;
	return top;
}

export function groupByGame(results: Result[]): ByGame {
	const byGame: ByGame = {};
	for (const result of results) (byGame[result.game] ??= []).push(result);
	return byGame;
}

export function playerCount(n: number): string {
	return n + (n === 1 ? " player" : " players");
}
