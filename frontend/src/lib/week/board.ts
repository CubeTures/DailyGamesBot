// The pencil lines of a game of tic-tac-toe, on a board 40 wide and high.
import { rolls, type Mark, type TicTacToe } from "./tictactoe.ts";

type Point = readonly [number, number];

export const GRID =
	"M13 0L12.600 40M27 0.500L27.400 40M0 13.200L40 12.600M0 27L40 27.500";

const at = ([x, y]: Point) => `${x.toFixed(1)} ${y.toFixed(1)}`;
const toward = ([x, y]: Point, [x2, y2]: Point, share: number): Point => [
	x + (x2 - x) * share,
	y + (y2 - y) * share,
];
const middle = (cell: number): Point => [
	6 + (cell % 3) * 14,
	6 + Math.floor(cell / 3) * 14,
];

export function markPath({ mark, cell }: { mark: Mark; cell: number }): string {
	const [x, y] = middle(cell);
	return mark === "X"
		? `M${x - 3.6} ${y - 4}L${x + 3.8} ${y + 3.8}M${x + 3.8} ${y - 3.6}L${x - 3.6} ${y + 4}`
		: `M${x + 0.5} ${y - 4}A4 4.200 0 1 0 ${x + 1.5} ${y - 3.6}`;
}

/** Through the winner's three, and a little past them. */
export function strikePath(line: NonNullable<TicTacToe["line"]>): string {
	const [first, last] = [middle(line[0]), middle(line[2])];
	return `M${at(toward(last, first, 1.25))}L${at(toward(first, last, 1.25))}`;
}

/**
 * A tie: the board scratched out, quickly but without a grudge. A few strokes
 * back and forth from corner to corner, a bit different each week.
 */
export function scratchPath(week: number): string {
	const roll = rolls(-week);
	const strokes = 7;
	// They end by turns on the top and right edges, and the left and bottom.
	const ends = Array.from({ length: strokes + 1 }, (_, i): Point => {
		const t = 0.3 + (i / strokes) * 1.4;
		const far = Math.min(1, t) * 40 + (roll() - 0.5) * 3.5;
		const near = Math.max(0, t - 1) * 40 + (roll() - 0.5) * 3.5;
		return i % 2 ? [far, near] : [near, far];
	});
	// Each bows a little, as a wrist's do, and turns in a small curve.
	let path = `M${at(ends[0]!)}`;
	for (let i = 1; i <= strokes; i++) {
		const [from, to, next] = [ends[i - 1]!, ends[i]!, ends[i + 1]];
		const [x, y] = toward(from, to, 0.5);
		path += `Q${at([x - 1.6, y - 1.6])} `;
		path += next
			? `${at(toward(to, from, 0.07))}Q${at(to)} ${at(toward(to, next, 0.07))}`
			: at(to);
	}
	return path;
}
