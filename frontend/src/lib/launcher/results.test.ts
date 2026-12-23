import { expect, test } from "vitest";
import { formatScore, rank, visibleRanks, type Result } from "./results.ts";

function result(id: string, data: Result["data"], captured_at = "1"): Result {
	return {
		game: "g",
		discord_id: id,
		name: null,
		data,
		captured_at,
		announcement: null,
	};
}
const ids = (results: Result[]) => results.map((r) => r.discord_id).join("");

test("ranks by score, then time, then who was first, with losses last", () => {
	const results = [
		result("f", { score: 1, won: false }),
		result("e", { time_secs: 1 }),
		result("d", { score: 2 }),
		result("c", { score: 2, time_secs: 9 }, "2"),
		result("b", { score: 2, time_secs: 9 }, "1"),
		result("a", { score: 1, time_secs: 99 }),
	];
	expect(ids(rank(results, false))).toBe("abcdef");
	expect(ids(rank(results, true))).toBe("bcdaef");
});

test("a loss or a missing score is a dash, and zero is a score", () => {
	expect(formatScore(result("a", { score: 3, won: false }))).toBe("–");
	expect(formatScore(result("a", {}))).toBe("–");
	expect(formatScore(result("a", { score: 0 }))).toBe("0");
});

test("a long board is cut, but never by one row, and keeps the viewer", () => {
	const players = (n: number) =>
		Array.from({ length: n }, (_, i) => result(String(i), {}));
	expect(visibleRanks(players(6), "5")).toEqual([0, 1, 2, 3, 4, 5]);
	expect(visibleRanks(players(7), "6")).toEqual([0, 1, 2, 3, 6]);
	expect(visibleRanks(players(7), "1")).toEqual([0, 1, 2, 3, 4]);
	expect(visibleRanks(players(7), null)).toEqual([0, 1, 2, 3, 4]);
});
