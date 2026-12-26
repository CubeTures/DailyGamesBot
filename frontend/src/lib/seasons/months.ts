import type { Day } from "#lib/launcher/days.ts";

export const MONTHS = [
	"january",
	"february",
	"march",
	"april",
	"may",
	"june",
	"july",
	"august",
	"september",
	"october",
	"november",
	"december",
] as const;

export type MonthName = (typeof MONTHS)[number];

export function monthOf(day: Day): MonthName {
	return MONTHS[Number(day.slice(5, 7)) - 1]!;
}
