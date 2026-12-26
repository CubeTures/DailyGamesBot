import { expect, test } from "vitest";
import { wrapped } from "./scroll.ts";

test("what's scrolled out of view comes in at the other edge", () => {
	expect(wrapped(300, 800, 10)).toBe(300);
	// Still partly in view.
	expect(wrapped(-5, 800, 10)).toBe(-5);
	expect(wrapped(-15, 800, 10)).toBe(805);
	expect(wrapped(815, 800, 10)).toBe(-5);
	// However far it was scrolled.
	expect(wrapped(300 - 820 * 5, 800, 10)).toBe(300);
});
