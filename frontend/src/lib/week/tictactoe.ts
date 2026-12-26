// A game of tic-tac-toe for each week, the same for everyone. It's a move a day,
// so that whoever starts wins with Sunday's, the seventh, or it's a tie by then.

export type Mark = "X" | "O";

export interface TicTacToe {
	/** Whose mark goes in which cell, from 0 to 8, in the order they're made. */
	moves: { mark: Mark; cell: number }[];
	/** The winner's three cells, or null for a tie. */
	line: Line | null;
}

type Line = readonly [number, number, number];
type Roll = () => number;

export const MOVES = 7;
export const LINES: readonly Line[] = [
	[0, 1, 2],
	[3, 4, 5],
	[6, 7, 8],
	[0, 3, 6],
	[1, 4, 7],
	[2, 5, 8],
	[0, 4, 8],
	[2, 4, 6],
];

/** Random numbers from 0 to 1, the same for the same seed (mulberry32). Unlike
    `dice` in draw.ts, seeds in a row give nothing alike. */
export function rolls(seed: number): Roll {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
	};
}

/** Whoever starts is as likely to be either, and to win as not to. */
export function gameOf(week: number): TicTacToe {
	const roll = rolls(week);
	const starter: Mark = roll() < 0.5 ? "X" : "O";
	const other: Mark = starter === "X" ? "O" : "X";
	// X wins as often as O does, and as often as they tie.
	const isTie = roll() < 1 / 3;
	for (;;) {
		const game = playOut(starter, other, roll);
		if (game && (game.line === null) === isTie) return game;
	}
}

/**
 * Both take a win when there's one, block when they have to, and otherwise go
 * anywhere. null if that's over early, or if either could still win at the end.
 */
function playOut(starter: Mark, other: Mark, roll: Roll): TicTacToe | null {
	const board: (Mark | null)[] = Array.from({ length: 9 }, () => null);
	const moves: TicTacToe["moves"] = [];
	const free = () => [...board.keys()].filter((cell) => !board[cell]);
	/** The line that `mark` would complete at `cell`. */
	const won = (mark: Mark, cell: number) =>
		LINES.find(
			(line) =>
				line.includes(cell) &&
				line.every((c) => c === cell || board[c] === mark)
		);
	while (moves.length < MOVES) {
		const [mark, rival] =
			moves.length % 2 ? [other, starter] : [starter, other];
		const wins = free().filter((cell) => won(mark, cell));
		const blocks = free().filter((cell) => won(rival, cell));
		const options = wins.length ? wins : blocks.length ? blocks : free();
		const cell = options[Math.floor(roll() * options.length)]!;
		moves.push({ mark, cell });
		const line = won(mark, cell);
		if (line) return moves.length === MOVES ? { moves, line } : null;
		board[cell] = mark;
	}
	const isOpen = free().some((cell) => won("X", cell) || won("O", cell));
	return isOpen ? null : { moves, line: null };
}
