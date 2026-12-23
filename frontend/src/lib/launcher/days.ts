// Days, as YYYY-MM-DD: they compare as strings, and are free of time zones.
import type { Reset } from "#lib/shared/boot.ts";
import { isoDate } from "#lib/shared/game-day.ts";

export type Day = string;

/** Its midnight on the player's clock. */
function midnight(day: Day): Date {
	const [year, month, date] = day.split("-").map(Number) as [
		number,
		number,
		number,
	];
	return new Date(year, month - 1, date);
}

export function addDays(day: Day, n: number): Day {
	const date = midnight(day);
	return isoDate(
		new Date(date.getFullYear(), date.getMonth(), date.getDate() + n)
	);
}

export function parseDay(text: string | undefined): Day | null {
	return text && /^\d{4}-\d{2}-\d{2}$/.test(text) ? addDays(text, 0) : null;
}

export function dayTitle(day: Day, today: Day): string {
	if (day === today) return "Today's Scores";
	if (day === addDays(today, 1)) return "Tomorrow's Scores";
	const date = midnight(day).toLocaleDateString(undefined, {
		weekday: "short",
		month: "short",
		day: "numeric",
	});
	return `Scores · ${date}`;
}

/** Milliseconds `zone`'s wall clock is ahead of UTC at `at`. */
function zoneOffset(zone: string, at: number): number {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: zone,
		hourCycle: "h23",
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
	}).formatToParts(at);
	const p = Object.fromEntries(
		parts.map(({ type, value }) => [type, Number(value)])
	);
	const wall = Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!);
	return wall - Math.floor(at / 60_000) * 60_000;
}

/** The next instant after `now` that `minutes` past midnight comes round in `zone`. */
export function nextReset(minutes: number, zone: string, now: number): Date {
	const offset = zoneOffset(zone, now);
	const wall = new Date(now + offset);
	let target =
		Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate()) +
		minutes * 60_000;
	if (target <= now + offset) target += 86_400_000;
	// Use the offset at the reset itself, in case DST changes before it.
	return new Date(target - zoneOffset(zone, target - offset));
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
