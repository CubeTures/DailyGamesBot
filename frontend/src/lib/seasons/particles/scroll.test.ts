import { expect, test } from "vitest";
import { canvasTop, MARGIN, wrapped } from "./scroll.ts";

test("what's moved out of the canvas comes in at the other edge", () => {
	expect(wrapped(300, 800, 10)).toBe(300);
	// Still partly in view.
	expect(wrapped(-5, 800, 10)).toBe(-5);
	expect(wrapped(-15, 800, 10)).toBe(805);
	expect(wrapped(815, 800, 10)).toBe(-5);
	// However far it was moved.
	expect(wrapped(300 - 820 * 5, 800, 10)).toBe(300);
});

test("the canvas has plenty to spare on both sides of the screen", () => {
	for (let scroll = 0; scroll < 3000; scroll += 7) {
		const above = scroll - canvasTop(scroll);
		expect(above).toBeGreaterThanOrEqual(MARGIN * 0.75);
		expect(above).toBeLessThanOrEqual(MARGIN * 1.25);
	}
});

test("the canvas stays where it is for most scrolling", () => {
	const tops = Array.from({ length: 1000 }, (_, y) => canvasTop(y));
	expect(new Set(tops).size).toBeLessThanOrEqual(5);
});
