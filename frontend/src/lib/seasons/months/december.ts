// Christmas: twinkling lights, a wriggling present, paper snowflakes, stockings and candy canes, and Santa popping out of the village chimneys.
import {
	anim,
	at,
	box,
	corner,
	dot,
	ground,
	line,
	mist,
	p,
	range,
	strew,
	svg,
	swags,
	type Month,
} from "../draw.ts";
import { pine } from "../things.ts";

const santa = () =>
	p("M-7 6V-3Q-7 -8 0 -8Q7 -8 7 -3V6Z", "#d64b45") +
	dot(0, -11, 5, "#f0c9a8") +
	p(
		"M-5.500 -11Q-6 -3 0 -2.500Q6 -3 5.500 -11Q3 -8.500 0 -8.500Q-3 -8.500 -5.500 -11Z",
		"#fff"
	) +
	dot(-1.8, -12, 0.8, "#333") +
	dot(1.8, -12, 0.8, "#333") +
	dot(0, -10, 1, "#e08a7a") +
	p("M-5 -14Q-3 -22 5 -21Q9 -20 9 -16L5 -14Z", "#d64b45") +
	line("M-5 -14H5", "#fff", 2.6) +
	dot(9, -15.5, 1.9, "#fff") +
	`<g class="a-greet" style="transform-origin:-6px -3px">${line("M-6 -3L-10 -9", "#d64b45", 3) + dot(-10.5, -10, 1.9, "#fff")}</g>`;

const holly = () =>
	[-65, 0, 65]
		.map((a) =>
			at(
				0,
				0,
				p(
					"M0 0Q-3 -3 -6 -4Q-4 -7 -6 -10Q-3 -12 -3 -15Q-1 -17 0 -21Q1 -17 3 -15Q3 -12 6 -10Q4 -7 6 -4Q3 -3 0 0Z",
					a ? "#3f8058" : "#4d9468"
				) + line("M0 0V-15", "#0002", 1),
				0.9,
				a
			)
		)
		.join("") +
	dot(-3, 1, 3.2, "#cf3f3a") +
	dot(3.5, 1, 3.2, "#cf3f3a") +
	dot(0, 5, 3.2, "#e2554c");
const candyCane = () =>
	line("M0 14V-6A6 6 0 0 1 12 -6V-3", "#d9b3b0", 6.5) +
	line("M0 14V-6A6 6 0 0 1 12 -6V-3", "#fff", 5) +
	line(
		"M0 14V-6A6 6 0 0 1 12 -6V-3",
		"#d64b45",
		5,
		'stroke-dasharray="4 5.500" style="stroke-linecap:butt"'
	);
const stocking = () =>
	p("M-6 0H6V14Q14 15 13 21Q12 25 5 25H-1Q-6 25 -6 19Z", "#d64b45") +
	box(-8, -3, 16, 7, "#fff", 2.5, 'stroke="#d9e2de"') +
	p("M8 15Q14 16 13 21Q12 25 7 25Z", "#4c9f70");
const bauble = (c: string) =>
	line("M0 0V7", "#b9a15a", 1) +
	box(-2, 6, 4, 3, "#d8b659", 0.8) +
	dot(0, 15, 6.5, c) +
	line("M-6 15Q0 18 6 15", "#fff9", 1.5);

/** A paper snowflake, as they fall. */
const flake = (c: string) =>
	range(
		6,
		(i) =>
			`<g transform="rotate(${i * 60})">${line("M0 0V-10M0 -5L-3 -8M0 -5L3 -8", c, 1.3)}</g>`
	);

export default {
	strip: (w) =>
		swags(w, 250, 10, 6, "#5d7a6d", (i) => {
			const c = ["#e2554c", "#f3b83f", "#4c9f70", "#5b93d6"][i % 4]!;
			return (
				box(-2.5, 0, 5, 5, "#4d6459", 1) +
				`<g class="a-twinkle" style="animation-delay:${-(i % 4) * 0.75}s">${dot(0, 11, 12, c, 'opacity=".2"') + p("M-4 5Q-6 13 0 18Q6 13 4 5Z", c)}</g>`
			);
		}),
	symbol: () =>
		svg(
			86,
			84,
			box(14, 36, 58, 46, "#3f8058", 3) +
				box(37, 36, 12, 46, "#e2554c") +
				`<g class="a-lid" style="transform-origin:12px 40px">${box(9, 26, 68, 14, "#4d9468", 3) + box(37, 26, 12, 14, "#e2554c") + p("M43 26C30 27 18 20 23 12C28 5 40 14 43 26C46 14 58 5 63 12C68 20 56 27 43 26Z", "#e2554c") + p("M43 26C36 23 28 19 30 15C33 12 40 18 43 26C46 18 53 12 56 15C58 19 50 23 43 26Z", "#b8423a") + box(38, 21, 10, 8, "#ef7268", 3)}</g>` +
				[
					[4, 18, 0] as const,
					[80, 30, 1.2] as const,
					[72, 4, 2.2] as const,
				]
					.map(([x, y, d]) =>
						at(
							x,
							y,
							anim(
								"twinkle",
								p(
									"M0 -6L1.500 -1.500L6 0L1.500 1.500L0 6L-1.500 1.500L-6 0L-1.500 -1.500Z",
									"#e5ae45"
								),
								d
							)
						)
					)
					.join("")
		),
	footer: (w) => {
		// Santa is in one chimney at a time, going round them in strides.
		const homes = Math.ceil((Math.ceil(w / 96) * 2) / 3),
			stride = [7, 5, 3].find((s) => homes % s) ?? 1;
		return ground(
			w,
			14,
			"var(--snow)",
			strew(w, 96, 19, (x, i, r) => {
				const h = 26 + r * 20,
					c = ["#a8584c", "#5f7f94", "#c08a55", "#6d8a78"][i % 4]!;
				return i % 3 === 2
					? at(x + 24, 103, pine("#3f8058", true), 1.2 + r * 0.3)
					: at(
							x,
							102,
							[0, 1]
								.map(
									(k) =>
										`<g class="a-smoke" style="animation-delay:${-r * 4 - k * 2.5}s">${dot(36, -h - 28, 4, mist)}</g>`
								)
								.join("") +
								`<g transform="translate(36 ${-h - 23})"><g data-clip="-20 -40 20 0"><g class="a-pop" style="animation-delay:${((((i - Math.floor(i / 3)) * stride) % homes) * 60) / homes - 58}s">${santa()}</g></g></g>` +
								box(30, -h - 24, 12, 18, "#7a5a50") +
								box(29, -h - 25, 14, 3, "#8f6c60", 1) +
								box(0, -h, 46, h + 4, c) +
								p(
									`M-6 ${-h + 1}L23 ${-h - 23}L52 ${-h + 1}Z`,
									"var(--snow)",
									'stroke="var(--snow-edge)"'
								) +
								[8, 28]
									.map(
										(wx, k) =>
											`<g class="a-twinkle" style="animation-duration:${6 + k * 3 + r * 4}s">${box(wx, -h + 8, 10, 11, "#fbd673", 1)}</g>`
									)
									.join("") +
								line(
									`M13 ${-h + 8}V${-h + 19}M33 ${-h + 8}V${-h + 19}`,
									c,
									1.2
								)
						);
			})
		);
	},
	cards: {
		0: corner("left:8px;top:7px", at(0, 0, holly(), 0.95, -45)),
		1: corner(
			"right:18px;bottom:2px",
			at(0, 0, anim("hang", bauble("#d64b45"))) +
				at(-16, 0, anim("hang", bauble("#e0ae48"), 1), 0.75)
		),
		3: corner("right:20px;top:1px", at(0, -9, candyCane(), 0.95, 0)),
		5: corner("right:9px;top:7px", at(0, 0, holly(), 0.95, 45)),
		7: corner("left:8px;top:7px", at(0, 0, holly(), 0.95, -45)),
		8: corner("right:18px;top:-5px", anim("hang", stocking(), 1)),
		10: corner(
			"left:24px;bottom:2px",
			at(0, 0, anim("hang", bauble("#4c9f70"))) +
				at(16, 0, anim("hang", bauble("#5b93d6"), 1), 0.75)
		),
		12: corner("right:9px;bottom:8px", at(0, 0, holly(), 0.95, 135)),
		14: corner("right:20px;top:1px", at(0, -9, candyCane(), 0.95, 0)),
		16: corner("right:9px;top:7px", at(0, 0, holly(), 0.95, 45)),
		18: corner("right:18px;top:-5px", anim("hang", stocking(), 1)),
	},
	particles: (dark) => ({
		kind: "drift",
		n: 16,
		speed: 15,
		sway: 30,
		spin: 0.35,
		sprites: (dark ? ["#9cc5bb", "#d3b46f"] : ["#8fb5ac", "#c9a860"]).map(
			(c) => svg(26, 26, at(13, 13, flake(c), 1.05))
		),
	}),
} satisfies Month;
