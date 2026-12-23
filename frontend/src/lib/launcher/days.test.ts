import { expect, test } from "vitest";
import { addDays, dayTitle, nextReset, parseDay } from "./days.ts";

const EASTERN = "America/New_York";
const next = (minutes: number, now: string, zone = EASTERN) =>
	nextReset(minutes, zone, Date.parse(now)).toISOString();

test("goes through months, years and changes of the clock", () => {
	expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
	expect(addDays("2026-03-08", 1)).toBe("2026-03-09");
	expect(addDays("2026-11-01", -1)).toBe("2026-10-31");
});

test("takes only days", () => {
	expect(parseDay("2026-03-18")).toBe("2026-03-18");
	for (const text of ["", "today", "2026-3-18", undefined])
		expect(parseDay(text)).toBeNull();
});

test("names the days around today", () => {
	expect(dayTitle("2026-03-18", "2026-03-18")).toBe("Today's Scores");
	expect(dayTitle("2026-03-19", "2026-03-18")).toBe("Tomorrow's Scores");
	expect(dayTitle("2026-03-17", "2026-03-18")).toMatch(/^Scores · /);
});

test("a reset is the next one, later today or tomorrow", () => {
	expect(next(60, "2026-01-10T05:30:00Z")).toBe("2026-01-10T06:00:00.000Z");
	expect(next(60, "2026-01-10T06:00:00Z")).toBe("2026-01-11T06:00:00.000Z");
	expect(next(0, "2026-01-10T12:00:00Z", "UTC")).toBe(
		"2026-01-11T00:00:00.000Z"
	);
});

test("a reset is right across a change of the clock", () => {
	// Clocks go forward at 2 AM on March 8, and back on November 1.
	expect(next(180, "2026-03-08T04:00:00Z")).toBe("2026-03-08T07:00:00.000Z");
	expect(next(180, "2026-11-01T03:00:00Z")).toBe("2026-11-01T08:00:00.000Z");
});
