// Where a day is in its week, which starts on Monday.
import { Temporal } from "temporal-polyfill";
import type { Day } from "#lib/launcher/days.ts";

const FIRST_MONDAY = Temporal.PlainDate.from("1970-01-05");

export interface WeekDay {
	/** A number of its own, one up from the week before's. */
	week: number;
	/** From 0, Monday, to 6, Sunday. */
	weekday: number;
}

export function weekDay(day: Day): WeekDay {
	const { days } = Temporal.PlainDate.from(day).since(FIRST_MONDAY);
	const week = Math.floor(days / 7);
	return { week, weekday: days - week * 7 };
}
