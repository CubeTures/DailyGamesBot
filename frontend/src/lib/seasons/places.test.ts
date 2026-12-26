import { expect, test } from "vitest";
import { PLACES, placesOf } from "./places.ts";

const all = () => true;

test("a stack takes a place but isn't decorated", () => {
	expect(placesOf([["a"], ["b", "b2"], ["c"]], all)).toEqual(
		new Map([
			["a", 0],
			["c", 2],
		])
	);
});

test("hidden games leave their place to the next", () => {
	const shown = (game: string) => !["a", "b", "b2"].includes(game);
	expect(placesOf([["a"], ["b", "b2"], ["c"]], shown)).toEqual(
		new Map([["c", 0]])
	);
	// One mode still shows.
	const mode = (game: string) => game !== "b";
	expect(placesOf([["b", "b2"], ["c"]], mode).get("c")).toBe(1);
});

test("starts again after the last place", () => {
	const games = Array.from({ length: PLACES + 2 }, (_, i) => [`${i}`]);
	expect(placesOf(games, all).get(`${PLACES + 1}`)).toBe(1);
});
