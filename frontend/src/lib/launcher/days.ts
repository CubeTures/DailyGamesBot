// Days, as YYYY-MM-DD: they compare as strings, and are free of time zones.
import { Temporal } from "temporal-polyfill";
import type { Reset } from "#lib/shared/boot.ts";

export type Day = string;

export function addDays(day: Day, n: number): Day {
	return Temporal.PlainDate.from(day).add({ days: n }).toString();
}

export function parseDay(text: string | undefined): Day | null {
	if (!text || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
	try {
		return Temporal.PlainDate.from(text).toString();
	} catch {
		return null; // Such as February 30.
	}
}

export function dayTitle(day: Day, today: Day): string {
	if (day === today) return "Today's Scores";
	if (day === addDays(today, 1)) return "Tomorrow's Scores";
	const date = Temporal.PlainDate.from(day).toLocaleString(undefined, {
		weekday: "short",
		month: "short",
		day: "numeric",
	});
	return `Scores · ${date}`;
}

/** The next instant after `now` that `minutes` past midnight comes round in `zone`. */
export function nextReset(minutes: number, zone: string, now: number): Date {
	const from =
		Temporal.Instant.fromEpochMilliseconds(now).toZonedDateTimeISO(zone);
	const plainTime = Temporal.PlainTime.from("00:00").add({ minutes });
	const on = (day: Temporal.PlainDate) =>
		day.toZonedDateTime({ timeZone: zone, plainTime });
	const today = from.toPlainDate();
	const reset =
		Temporal.ZonedDateTime.compare(on(today), from) > 0
			? on(today)
			: on(today.add({ days: 1 }));
	return new Date(reset.epochMilliseconds);
}

/**
 * When a game's next puzzle is out on the player's clock, e.g. "5 PM". null
 * if there's nothing to say: it's the same wall-clock time as the game's own
 * reset, as it is for games that go by the player's clock.
 */
export function resetLabel({ minutes, timezone }: Reset): string | null {
	if (!timezone) return null;
	let at: Date;
	try {
		at = nextReset(minutes, timezone, Date.now());
	} catch {
		return null; // A time zone the browser doesn't know.
	}
	if (at.getHours() * 60 + at.getMinutes() === minutes) return null;
	return at.toLocaleTimeString([], {
		hour: "numeric",
		minute: at.getMinutes() ? "2-digit" : undefined,
	});
}
