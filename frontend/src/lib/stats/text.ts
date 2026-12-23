// How the stats pages write numbers and results; what depends on who is
// looking or on the reply showing is in stats.svelte.ts.
import { formatTime, medalOrRank } from "#lib/shared/format.ts";
import type { Meetings, Result } from "./replies.ts";

export function clamp(n: number, low: number, high: number): number {
	return Math.max(low, Math.min(high, n));
}
export function count(n: number): string {
	return n.toLocaleString("en-US");
}
export function plural(n: number, word: string): string {
	return `${count(n)} ${word}${n === 1 ? "" : "s"}`;
}
export function percent(n: number | null): string {
	return n === null ? "–" : n + "%";
}
export function signed(n: number): string {
	return (n > 0 ? "+" : "−") + Math.abs(n);
}
export function wonLost(record: Meetings): string {
	return `${count(record.won)}–${count(record.lost)}`;
}

export function ordinal(n: number): string {
	const teens = n % 100 > 10 && n % 100 < 14;
	return n + ((!teens && ["", "st", "nd", "rd"][n % 10]) || "th");
}

export function isWin(result: Result): boolean {
	return !result.lost && result.score !== null;
}
export function isFirst(result: Result): boolean {
	return isWin(result) && result.place === 1 && result.field > 1;
}
export function duration(secs: number | null): string {
	return secs === null ? "–" : formatTime(secs);
}

/** "🥇 of 12", or "alone" without company. */
export function placeOf(result: Result): string {
	if (result.field < 2) return "alone";
	const place =
		result.place < 4 ? medalOrRank(result.place) : ordinal(result.place);
	return `${place} of ${result.field}`;
}
