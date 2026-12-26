// Maths for the line charts, which are drawn at the width they have.
import { line } from "d3-shape";

/** Looks shared by the charts' SVG: what's written on them, and their lines. */
export const CHART_TEXT = "text-[12px] max-sm:text-[13px]";
export const CHART_LINE =
	"fill-none stroke-2 [stroke-linecap:round] [stroke-linejoin:round] max-sm:stroke-[2.5]";

/** What colors stand for in charts and their legends. */
export const COLORS = {
	mine: "var(--color-accent)",
	rest: "var(--color-quiet)",
	versus: "var(--color-fire)",
	won: "var(--color-accent)",
	tied: "var(--color-line-strong)",
	lost: "var(--color-fire)",
};

export type Point = [x: number, y: number];

/** The path through some points. */
export const linePath = line<Point>().digits(1);

let pen: CanvasRenderingContext2D | null = null;

/** Text as wide as it will be drawn: 16 letters can be 60 or 200 pixels. */
export function textWidth(text: string): number {
	pen ??= document.createElement("canvas").getContext("2d")!;
	pen.font = "700 12px " + getComputedStyle(document.body).fontFamily;
	return pen.measureText(text).width;
}

export function fitText(text: string, width: number): string {
	if (textWidth(text) <= width) return text;
	while (text && textWidth(text + "…") > width) text = text.slice(0, -1);
	return text + "…";
}

/**
 * Where to write labels wanted at `ys` (in order) so that none overlap or
 * pass `bottom`.
 */
export function spreadLabels(
	ys: number[],
	gap: number,
	bottom: number
): number[] {
	const spread: number[] = [];
	for (const y of ys)
		spread.push(Math.max(y, (spread.at(-1) ?? -Infinity) + gap));
	const last = ys.length - 1;
	return spread.map((y, i) => Math.min(y, bottom - (last - i) * gap));
}
