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
	// Mittens on the chimney's rim.
	line("M-6.300 -4.500L-7 -2M6.300 -4.500L7 -2", "#b83a35", 3) +
	dot(-7.2, -1.6, 2, "#fff") +
	dot(7.2, -1.6, 2, "#fff");

const holly = () =>
	[-65, 65, 0]
		.map((a) =>
			at(
				0,
				0,
				p(
					"M0 0Q-2 -2.500 -6.500 -3.500Q-4.300 -6.500 -7 -9.500Q-3.800 -11.500 -4.500 -15Q-1.500 -16.500 0 -22Q1.500 -16.500 4.500 -15Q3.800 -11.500 7 -9.500Q4.300 -6.500 6.500 -3.500Q2 -2.500 0 0Z",
					a ? "#3f8058" : "#4f9a6c"
				) +
					p(
						"M0 0V-22Q1.500 -16.500 4.500 -15Q3.800 -11.500 7 -9.500Q4.300 -6.500 6.500 -3.500Q2 -2.500 0 0Z",
						"#0000001c"
					) +
					line(
						"M0 0V-17M0 -5L-3.300 -7M0 -5L3.300 -7M0 -10L-2.500 -12M0 -10L2.500 -12",
						"#ffffff30",
						0.8
					),
				0.9,
				a
			)
		)
		.join("") +
	(
		[
			[-3.2, 1, "#cf3f3a"],
			[3.4, 1.3, "#c23530"],
			[0, 5.2, "#e2554c"],
		] as const
	)
		.map(([x, y, c]) => dot(x, y, 3.4, c) + dot(x - 1, y - 1.2, 1, "#fffa"))
		.join("");
const candyCane = () => {
	const crook = "M0 14V-6A6 6 0 0 1 12 -6V-4";
	return (
		line(crook, "#d9b3b0", 6.6) +
		line(crook, "#fff", 5.4) +
		// Aslant, as they're wound round it, and following the bend.
		(
			[
				[0, 11.5, 0],
				[0, 5, 0],
				[0, -1.5, 0],
				[0.7, -8.8, 28],
				[5, -11.9, 80],
				[10.3, -10, 130],
				[12, -5, 180],
			] as const
		)
			.map(([x, y, a]) =>
				p(
					"M-2.700 0.200L2.700 -2.600V0.400L-2.700 3.200Z",
					"#dc4f49",
					`transform="translate(${x} ${y}) rotate(${a})"`
				)
			)
			.join("") +
		line("M-1.200 13V-6A7.200 7.200 0 0 1 4 -12.700", "#fff9", 0.9)
	);
};
const stocking = () =>
	p(
		"M-6 0H6.500V13Q14.500 14 14 20Q13 25.500 5 25.500H-1Q-6.500 25.500 -6.500 19Z",
		"#dc4f49"
	) +
	p(
		"M3 0H6.500V13Q14.500 14 14 20Q13 25.500 5 25.500Q10 22 7.500 17Q3 14 3 10Z",
		"#0000001c"
	) +
	p(
		"M8.500 13.500Q14.500 14.500 14 20Q13 25.500 7.500 25.500Q5.500 19 8.500 13.500Z",
		"#4c9f70"
	) +
	p("M-6.400 17Q-1.500 18 -1 25.500Q-6.500 25.500 -6.500 19Z", "#4c9f70") +
	line("M-6 8.500L-3 6.500L0 8.500L3 6.500L6 8.500", "#fff", 1.2) +
	box(-8.5, -4, 17.5, 8, "#fff", 3.5, 'stroke="#d3deda" stroke-width=".8"') +
	line(
		"M-5 -1.500V1.500M-1.500 -1V2M2 -1.500V1.500M5.500 -1V1.500",
		"#d3deda",
		1
	);
const bauble = (c: string) =>
	line("M0 0V7", "#b9a15a", 1) +
	dot(0, 7, 1.5, "none", 'stroke="#b9912f"') +
	box(-2, 8, 4, 2.7, "#dfbd5f", 0.8) +
	dot(0, 16, 6.8, c) +
	p(
		"M-6.500 14.200Q0 17.200 6.500 14.200L6.700 17.300Q0 20.500 -6.700 17.300Z",
		"#fffc"
	) +
	range(4, (i) => dot(-4.2 + i * 2.8, 17 + (i % 3 ? 0.7 : 0), 0.65, c)) +
	p(
		"M3 9.900A6.800 6.800 0 1 1 -4.500 21.100A8 8 0 0 0 3 9.900Z",
		"#0000001f"
	) +
	line("M-4.300 12.800Q-3.300 11.200 -1.700 10.900", "#fffc", 1.3);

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
				`<g class="a-twinkle" style="animation-delay:${-(i % 4) * 0.75}s">${dot(0, 11, 12, c, 'opacity=".2"') + p("M-4 5Q-6 13 0 18Q6 13 4 5Z", c) + line("M-2.500 7.500Q-3 10.500 -1.700 12.700", "#fffb", 1.2)}</g>`
			);
		}),
	symbol: () =>
		svg(
			86,
			84,
			box(14, 36, 58, 46, "#3f8058", 3) +
				[
					[21, 48],
					[30, 60],
					[21, 72],
					[56, 60],
					[65, 48],
					[65, 72],
				]
					.map(([x, y]) => dot(x!, y!, 1.7, "#6fb28a"))
					.join("") +
				box(37, 36, 12, 46, "#e2554c") +
				line("M39.500 42V80", "#f28a80", 1.4) +
				p("M64 40H72V79Q72 82 69 82H60Q64 80 64 74Z", "#0000001f") +
				box(14, 40, 58, 3, "#0000001f") +
				`<g class="a-lid" style="transform-origin:12px 40px">${box(9, 26, 68, 14, "#4f9a6c", 3) + box(9, 35.5, 68, 4.5, "#0000001a", 2.2) + line("M13 29H32", "#fff5", 1.6) + box(37, 26, 12, 14, "#ea6158") + p("M43 26C30 27 18 20 23 12C28 5 40 14 43 26C46 14 58 5 63 12C68 20 56 27 43 26Z", "#e2554c") + p("M43 26C36 23 28 19 30 15C33 12 40 18 43 26C46 18 53 12 56 15C58 19 50 23 43 26Z", "#b8423a") + line("M24.500 13Q27 9.500 32 12M54 12Q59 9.500 61.500 13", "#f59a91", 1.4) + box(38, 21, 10, 8, "#ef7268", 3) + line("M41 23V26.500M45 23V26.500", "#c94a41", 0.9)}</g>` +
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
								p(
									`M28.500 ${-h - 24}Q29 ${-h - 27.5} 32 ${-h - 27}Q36 ${-h - 28.5} 40 ${-h - 27}Q43.500 ${-h - 27} 43.500 ${-h - 24}Z`,
									"var(--snow)"
								) +
								box(0, -h, 46, h + 4, c) +
								box(38, -h, 8, h + 4, "#0000001a") +
								box(0, -h, 46, 4, "#0000001f") +
								p(
									"M18.500 4V-16A4.500 4.500 0 0 1 27.500 -16V4Z",
									"#fff"
								) +
								p(
									"M19.700 4V-16A3.300 3.300 0 0 1 26.300 -16V4Z",
									"#6b4436"
								) +
								dot(
									23,
									-15,
									2,
									"none",
									'stroke="#5f9a6c" stroke-width="1.300"'
								) +
								dot(23, -13.2, 0.7, "#e2554c") +
								p(
									`M-6 ${-h + 1}L23 ${-h - 23}L52 ${-h + 1}Z`,
									"var(--snow)",
									'stroke="var(--snow-edge)"'
								) +
								[5, 31]
									.map(
										(wx, k) =>
											`<g class="a-twinkle" style="animation-duration:${6 + k * 3 + r * 4}s">${box(wx, -h + 8, 10, 11, "#fbd673", 1)}</g>`
									)
									.join("") +
								line(
									`M10 ${-h + 8}V${-h + 19}M5 ${-h + 13}H15M36 ${-h + 8}V${-h + 19}M31 ${-h + 13}H41`,
									c,
									1.1
								) +
								line(
									`M4.500 ${-h + 19.5}H15.500M30.500 ${-h + 19.5}H41.500`,
									"var(--snow)",
									1.8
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
