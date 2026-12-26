import { expect, test } from "vitest";
import { gameOf, LINES, type Mark, MOVES } from "./tictactoe.ts";
import { weekDay } from "./week.ts";

// Some twenty years of them.
const weeks = Array.from({ length: 1000 }, (_, i) => 2900 + i);
const games = weeks.map(gameOf);

test("weeks go from Monday to Sunday", () => {
	const { week } = weekDay("2026-12-21");
	expect(weekDay("2026-12-20")).toEqual({ week: week - 1, weekday: 6 });
	expect(weekDay("2026-12-21")).toEqual({ week, weekday: 0 });
	// Across a new year.
	expect(weekDay("2027-01-03")).toEqual({ week: week + 1, weekday: 6 });
	expect(weekDay("2027-01-04")).toEqual({ week: week + 2, weekday: 0 });
});

test("a week's game is always the same", () => {
	expect(weeks.map(gameOf)).toEqual(games);
});

test("a game is a move a day, by turns, each in a cell of its own", () => {
	for (const { moves } of games) {
		expect(moves).toHaveLength(MOVES);
		expect(new Set(moves.map(({ cell }) => cell)).size).toBe(MOVES);
		for (const [i, { mark }] of moves.entries())
			expect(mark).toBe(moves[i % 2]!.mark);
		expect(moves[0]!.mark).not.toBe(moves[1]!.mark);
	}
});

test("a game is won on Sunday, or can't be anymore", () => {
	for (const { moves, line } of games) {
		const at = (cell: number) => moves.find((m) => m.cell === cell)?.mark;
		const has = (mark: Mark, n: number, cells: readonly number[]) =>
			cells.filter((cell) => at(cell) === mark).length === n;
		const last = moves.at(-1)!;
		if (line) {
			expect(has(last.mark, 3, line)).toBe(true);
			expect(line).toContain(last.cell);
			// And not before: what's complete all has Sunday's move in it.
			for (const cells of LINES)
				if (has("X", 3, cells) || has("O", 3, cells))
					expect(cells).toContain(last.cell);
			continue;
		}
		for (const cells of LINES)
			for (const mark of ["X", "O"] as const) {
				expect(has(mark, 3, cells)).toBe(false);
				const free = cells.some((cell) => !at(cell));
				expect(has(mark, 2, cells) && free).toBe(false);
			}
	}
});

test("X wins, O wins and ties come about as often", () => {
	const ends = games.map(({ moves, line }) =>
		line ? moves.at(-1)!.mark : "tie"
	);
	for (const end of ["X", "O", "tie"]) {
		const share = ends.filter((e) => e === end).length / ends.length;
		expect(share).toBeGreaterThan(0.28);
		expect(share).toBeLessThan(0.39);
	}
});
