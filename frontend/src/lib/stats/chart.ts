// Maths for the line charts, which are drawn at the width they have.

export type Point = [x: number, y: number];

export function linePath(points: Point[]): string {
	return (
		"M" +
		points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")
	);
}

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

/** An attachment telling `set` how wide an element is. */
export function widthOf(
	set: (width: number) => void
): (element: Element) => () => void {
	return (element) => {
		set(element.clientWidth);
		const observer = new ResizeObserver(() => set(element.clientWidth));
		observer.observe(element);
		return () => observer.disconnect();
	};
}
