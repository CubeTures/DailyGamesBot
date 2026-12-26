import { expect, test } from "vitest";
import type { Month } from "./draw.ts";
import { PLACES } from "./places.ts";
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
	const { strip, symbol, footer, cards } = files[`./months/${month}.ts`]!;
	for (const draw of [strip, symbol, footer])
		for (const width of [320, 1280]) {
			const drawing = draw(width);
			expect(drawing).toContain("<svg");
			expect(drawing).not.toMatch(/undefined|NaN|null|\[object/);
			expect(draw(width)).toBe(drawing);
		}
	for (const { art, where } of Object.values(cards))
		expect(art + where).not.toMatch(/undefined|NaN|null|\[object/);
});

test.each(MONTHS)("%s has about half the cards decorated", (month) => {
	const { cards, caps } = files[`./months/${month}.ts`]!;
	const places = [...Object.keys(cards).map(Number), ...(caps?.places ?? [])];
	expect(new Set(places).size).toBe(places.length);
	expect(Math.max(...places)).toBeLessThan(PLACES);
	expect(places.length).toBeGreaterThanOrEqual(10);
	expect(places.length).toBeLessThanOrEqual(11);
});

test.each(MONTHS)("%s has particles for both themes", (month) => {
	const { particles } = files[`./months/${month}.ts`]!;
	for (const dark of [false, true]) {
		const spec = particles(dark);
		expect(spec.n).toBeGreaterThan(0);
		expect(JSON.stringify(spec)).not.toMatch(/undefined|NaN|null|\[object/);
	}
});
