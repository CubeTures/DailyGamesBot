import { expect, test } from "vitest";
import type { Month } from "./draw.ts";
import { monthOf, MONTHS } from "./months.ts";

const files = import.meta.glob<Month>("./months/*.ts", {
	eager: true,
	import: "default",
});

test("a day's month", () => {
	expect(monthOf("2026-01-01")).toBe("january");
	expect(monthOf("2026-09-30")).toBe("september");
	expect(monthOf("2026-12-31")).toBe("december");
});

test("every month has a file", () => {
	expect(Object.keys(files).sort()).toEqual(
		MONTHS.map((month) => `./months/${month}.ts`).sort()
	);
});

test.each(MONTHS)("%s is drawn whole, and the same each time", (month) => {
	const { strip, symbol, footer } = files[`./months/${month}.ts`]!;
	for (const draw of [strip, symbol, footer])
		for (const width of [320, 1280]) {
			const drawing = draw(width);
			expect(drawing).toContain("<svg");
			expect(drawing).not.toMatch(/undefined|NaN|null|\[object/);
			expect(draw(width)).toBe(drawing);
		}
});
