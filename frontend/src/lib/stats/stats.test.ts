import { expect, test } from "vitest";
import { linePath, spreadLabels } from "./chart.ts";
import { makePick, pickedPeople, restorePick } from "./pick.ts";
import type { People } from "./replies.ts";
import { median, ordinal, plural, signed } from "./text.ts";

const people: People = {
	me: "me",
	primary: "b",
	servers: [
		{ id: "a", name: "A", members: ["me", "1", "2"] },
		{ id: "b", name: "B", members: ["me", "2", "3"] },
	],
	names: {},
	games: [],
	favourite: "",
};

test("places are worded past ten", () => {
	expect(
		[1, 2, 3, 4, 11, 12, 13, 21, 22, 103, 111].map(ordinal).join(" ")
	).toBe("1st 2nd 3rd 4th 11th 12th 13th 21st 22nd 103rd 111th");
});

test("numbers", () => {
	expect([plural(1, "day"), plural(1200, "day")]).toEqual([
		"1 day",
		"1,200 days",
	]);
	expect([signed(2), signed(-2)]).toEqual(["+2", "−2"]);
	expect([median([3, 1, 2]), median([4, 1, 2, 3])]).toEqual([2, 2.5]);
});

test("labels are spread without overlapping or passing the bottom", () => {
	expect(spreadLabels([10, 12, 50], 17, 100)).toEqual([10, 27, 50]);
	expect(spreadLabels([80, 90, 95], 10, 100)).toEqual([80, 90, 100]);
	expect(spreadLabels([95, 96], 10, 100)).toEqual([90, 100]);
	expect(
		linePath([
			[1, 2],
			[3, 4.56],
		])
	).toBe("M1.0 2.0L3.0 4.6");
});

test("a pick starts as the primary server, and forgets who is no longer shared", () => {
	expect(restorePick(null, people)).toEqual({ guilds: ["b"], people: [] });
	expect(
		restorePick(
			{ guilds: ["a", "gone"], people: ["3", "me", "left"] },
			people
		)
	).toEqual({
		guilds: ["a"],
		people: ["3"],
	});
});

test("a server is picked whole only while everyone in it is", () => {
	const all = pickedPeople({ guilds: ["a", "b"], people: [] }, people);
	expect(makePick(all, ["a", "b"], people)).toEqual({
		guilds: ["a", "b"],
		people: [],
	});
	all.delete("3");
	expect(makePick(all, ["a", "b"], people)).toEqual({
		guilds: ["a"],
		people: [],
	});
	all.delete("1");
	expect(makePick(all, ["a", "b"], people)).toEqual({
		guilds: [],
		people: ["2"],
	});
});
