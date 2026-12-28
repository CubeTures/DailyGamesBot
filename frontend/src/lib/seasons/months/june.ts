// School's out: dappled shade, fizzing lemonade, soap bubbles on the breeze, butterflies on the cards and ants at the picnic.
import {
	anim,
	at,
	box,
	corner,
	dice,
	dot,
	line,
	oval,
	p,
	perch,
	range,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { flower, grass, leaf } from "../things.ts";

/** Seen from above. Its wings fold up toward its body, which is at 0. */
const butterfly = (c: string, d: string, edge: string, delay: number) =>
	anim(
		"flap",
		[-1, 1]
			.map(
				(s) =>
					`<g transform="scale(${s} 1)">${
						p(
							"M0.500 0C3 -1 9 0 10.500 3.500C11.500 7 9 11.500 6 11C3 10.500 1 5 0.500 0Z",
							edge
						) +
						p(
							"M1.500 1.500C4 0.500 8 1.500 9 4C9.700 6.500 8 9.700 6 9.400C4 9 2.200 5 1.500 1.500Z",
							d
						) +
						dot(6.6, 5.4, 1.4, "#fffa") +
						p(
							"M0.500 1C1 -6 7 -13.500 12.500 -12.500C16.500 -11 15 -2.500 10 0.300C6.500 2 3 2 0.500 1Z",
							edge
						) +
						p(
							"M1.500 0C2.500 -5.500 7.500 -11.700 12 -11C14.700 -9.500 13 -3 9 -0.800C6.500 0.500 3.500 0.600 1.500 0Z",
							c
						) +
						p(
							"M2 -0.800C4 -4 7 -7.500 10 -8.500C10 -5 6 -1.500 2 -0.800Z",
							d
						) +
						dot(12, -8.3, 1, "#fffc") +
						dot(11.6, -5.3, 0.8, "#fffc")
					}</g>`
			)
			.join(""),
		delay
	) +
	line(
		"M-0.300 -6.500Q-1 -10.500 -3.700 -12M0.300 -6.500Q1 -10.500 3.700 -12",
		"#6b5748",
		0.9
	) +
	dot(-3.8, -12.1, 0.9, "#6b5748") +
	dot(3.8, -12.1, 0.9, "#6b5748") +
	p(
		"M0 -5.500C1.900 -4 1.600 3 0 8.500C-1.600 3 -1.900 -4 0 -5.500Z",
		"#6b5748"
	) +
	dot(0, -6, 1.7, "#6b5748");
const ORANGE = ["#f3a43f", "#f9cd72", "#c86f22"] as const;
const BLUE = ["#6fa8df", "#a9cff0", "#3f75b0"] as const;
const PINK = ["#e98fae", "#f8c2d2", "#bd5a7e"] as const;
const ladybird = () =>
	line(
		"M-5 -1.500L-6 0.800M0 -1.500V0.800M5 -1.500L6 0.800",
		"var(--bug)",
		1.2
	) +
	line(
		"M10 -7Q10.500 -10 12.500 -10.700M11.500 -6.500Q13 -8.500 15 -8.500",
		"var(--bug)",
		0.9
	) +
	dot(12.7, -10.8, 0.8, "var(--bug)") +
	dot(15.2, -8.5, 0.8, "var(--bug)") +
	p(
		"M5 -1C4 -6.500 8 -8.500 11 -7.500C14.500 -6 14 -1 11.500 -1Z",
		"var(--bug)"
	) +
	oval(8.6, -6.2, 1.6, 1, "#fff", 'transform="rotate(-24 8.600 -6.200)"') +
	dot(11.6, -4.4, 1.5, "#fff") +
	dot(11.9, -4.3, 0.9, "var(--bug)") +
	p(
		"M-10 -1C-11 -8 -6 -12.500 -1 -12.500C5 -12.500 8.500 -7 8.500 -1Z",
		"#e0503f"
	) +
	p(
		"M-10 -1Q-10.300 -3 -9.800 -4.500Q-1 -1 8.200 -4.500Q8.600 -3 8.500 -1Z",
		"#b83a2e"
	) +
	line("M-1 -12.300Q2.500 -7 2 -1", "#33302e", 0.9) +
	oval(-5.7, -7.7, 1.9, 1.7, "#33302e") +
	oval(-1.7, -5, 1.6, 1.6, "#33302e") +
	oval(-6.6, -3, 1.4, 1.2, "#33302e") +
	oval(4.6, -7.8, 1.2, 1.7, "#33302e") +
	oval(5.2, -3.2, 1.3, 1.4, "#33302e") +
	line("M-5.500 -10.800Q-4 -11.800 -2 -11.700", "#fff9", 1.1);
/** An ant without its legs, over 0,0 on their hips. */
const ant = () =>
	p(
		"M-2.500 -1C-3 -4 -8 -5 -9.500 -2.500C-10.500 0 -7 1.800 -4.500 0.800Q-3 0.300 -2.500 -1Z",
		"var(--ant)"
	) +
	line("M-8.300 -2.600Q-7.300 -3.700 -6 -3.500", "#fff6", 0.8) +
	oval(-0.8, -0.8, 2.5, 1.6, "var(--ant)") +
	line(
		"M4.500 -4Q5 -6.500 7.500 -7M5.500 -3.500Q7.500 -5.500 9 -5",
		"var(--ant)",
		0.8
	) +
	oval(4, -2, 2.9, 2.5, "var(--ant)") +
	dot(5, -2.6, 0.8, "#fff") +
	dot(5.2, -2.6, 0.45, "#2f2620");
/** Of its six legs, the three that step together. */
const legs = (first: boolean) =>
	line(
		first
			? "M-2.200 0L-4.500 1.300L-6 4.600M-0.500 0L0.300 1.800L-0.200 4.600M0.800 0L3.300 1.200L4.300 4.600"
			: "M-1.800 0L-3.300 1.600L-4 4.600M-0.300 0L1.300 1.600L1.500 4.600M1 0L4 0.800L6 4.600",
		first ? "var(--ant)" : "color-mix(in oklab, var(--ant) 78%, #000)",
		0.9
	);
/** A bite of melon, to carry off. */
const bite = () =>
	p("M-6.500 0Q0 2.800 6.500 0L6 -1.800H-6Z", "#5f9450") +
	p("M-6.200 -1.400Q0 1.300 6.200 -1.400L5.700 -2.600H-5.700Z", "#f4f0d0") +
	p(
		"M-5.700 -2.400Q0 0 5.700 -2.400L0.700 -10.500Q0 -11.300 -0.700 -10.500Z",
		"#ee6a5f"
	) +
	oval(-1.5, -3.6, 0.5, 0.8, "#4a3a33") +
	oval(1.7, -4, 0.5, 0.8, "#4a3a33") +
	oval(0, -6.7, 0.5, 0.8, "#4a3a33");
const melon = () =>
	p("M-16 -12A16 13.500 0 0 0 16 -12Z", "#5f9450") +
	line(
		"M-12.500 -5.500Q-11.500 -4 -10 -3.300M-5 -0.700Q-2.500 0.200 0 0.200M6.500 -1.300Q9 -2.500 10.500 -4",
		"#86b86e",
		1.7
	) +
	p("M-14 -12A14 11.300 0 0 0 14 -12Z", "#f4f0d0") +
	p("M-12.300 -12A12.300 9.700 0 0 0 12.300 -12Z", "#ee6a5f") +
	p("M4 -12Q5 -6 0 -2.300A12.300 9.700 0 0 0 12.300 -12Z", "#0000001a") +
	line("M-9.500 -10.700H-3", "#fff5", 1.1) +
	(
		[
			[-6.5, -7.8, 14],
			[-2, -5.5, 6],
			[2, -8.8, 0],
			[6, -7, -16],
		] as const
	)
		.map(([x, y, a]) =>
			oval(
				x,
				y,
				0.9,
				1.5,
				"#4a3a33",
				`transform="rotate(${a} ${x} ${y})"`
			)
		)
		.join("");

/** A slice, face on. */
const lemon = () =>
	dot(0, 0, 12, "#f5cb3d") +
	dot(0, 0, 9.5, "#fff6c9") +
	range(6, (i) =>
		p(
			"M0 -1L-3 -8.500Q0 -10 3 -8.500Z",
			"#f8dc62",
			`transform="rotate(${i * 60})"`
		)
	);
const basket = () =>
	line("M-24 -27C-22 -58 22 -58 24 -27", "#a8743f", 4) +
	line("M-23 -31C-19 -56 19 -56 23 -31", "#cf9a5c", 1.2) +
	at(
		13,
		-24,
		p("M-5 0V-22Q-5 -28 0 -28Q5 -28 5 -22V0Z", "#dfa659") +
			p("M1.500 -27.600Q5 -27 5 -22V0H1.500Z", "#0000001a") +
			line(
				"M-2.500 -21L2 -23M-2.500 -15L2 -17M-2.500 -9L2 -11",
				"#f7dcab",
				1.6
			),
		1,
		16
	) +
	at(
		-8,
		-24,
		p(
			"M-4.500 0V-14Q-4.500 -17 -2 -19V-25H2V-19Q4.500 -17 4.500 -14V0Z",
			"#6da36f"
		) +
			box(-2.5, -27.5, 5, 3.5, "#e4574f", 1) +
			line("M-2.300 -4V-13", "#fff7", 1.2),
		1,
		-7
	) +
	p("M-29 -27H29L25 0H-25Z", "#d9a866") +
	(
		[
			[-19.5, 26],
			[-14, 25],
			[-8.5, 24],
			[-3, 23],
		] as const
	)
		.map(([y, half], i) =>
			line(
				`M${-half} ${y}H${half}`,
				"#b98546",
				1.6,
				`stroke-dasharray="5 5" stroke-dashoffset="${i % 2 ? 5 : 0}"`
			)
		)
		.join("") +
	p("M19 -27H29L25 0H16Z", "#0000001a") +
	box(-31, -30, 62, 6, "#c48f50", 3) +
	line("M-27.500 -28.300H14", "#e6bd84", 1.1) +
	p("M-22 -30.500H3L-1 -13L-8 -19L-15 -11Z", "#8fc0dc") +
	p("M-8 -30.500H3L-1 -13L-8 -19Z", "#0000001a") +
	dot(-16, -25, 1.3, "#fff") +
	dot(-10.5, -23, 1.3, "#fff") +
	dot(-14.5, -18, 1.3, "#fff") +
	dot(-4, -25.5, 1.3, "#fff") +
	dot(-3.5, -19, 1.3, "#fff");
const GLASS = 'opacity=".75" stroke="#b9d3dc"';
const pitcher = () =>
	line("M12 -31C23 -32 22 -11 11.500 -11", "#b9d3dc", 3) +
	p(
		"M-17 -38L13 -36L11 -2Q11 0 9 0H-9Q-11 0 -11 -2L-12.700 -31Z",
		"#eaf5f8",
		GLASS
	) +
	p(
		"M-11.300 -27H11.300L10 -2.500Q10 -1 8.500 -1H-8.500Q-10 -1 -10 -2.500Z",
		"#f9dd6b"
	) +
	p("M-11.300 -27H11.300L11.170 -24.800H-11.170Z", "#fdf0ae") +
	at(-3.5, -16, lemon(), 0.45, 12) +
	at(4, -8, lemon(), 0.4, 40) +
	at(3, -26, leaf("#7dba6a"), 0.5, -30) +
	at(3, -26, leaf("#93cb7a"), 0.5, 24) +
	line("M8.300 -22L7.400 -6", "#fffb", 1.6);
const glass = () =>
	line("M0 -4L4 -26L9 -28", "#ef7f7a", 1.9) +
	p("M-7.500 -19H7.500L6 0H-6Z", "#eaf5f8", GLASS) +
	p("M-6.200 -14H6.200L5.200 -1H-5.200Z", "#f9dd6b") +
	p("M-6.200 -14H6.200L6.060 -12.200H-6.060Z", "#fdf0ae") +
	at(-7, -19, lemon(), 0.42, 20) +
	line("M3.600 -10L3.100 -4", "#fffb", 1.2);
const sandwich = () =>
	p("M-25 -4H25Q23 0 14 0H-14Q-23 0 -25 -4Z", "#fff", 'stroke="#cfdbe2"') +
	box(-17, -10, 34, 6.5, "#e2ac62", 2.5) +
	box(-15.5, -10, 31, 2.5, "#f6dfb4", 1) +
	p(
		"M-19 -11.500Q-16 -8 -12.500 -11Q-9 -7.500 -5.500 -11Q-2 -7.500 1.500 -11Q5 -7.500 8.500 -11Q12 -8 15 -11Q17.500 -9 19 -11.500L17 -14H-17Z",
		"#86bd66"
	) +
	box(-16.5, -16, 33, 3.2, "#e8604f", 1.4) +
	p("M-17.500 -18.500H17.500V-16H10L6 -12.500L2 -16H-17.500Z", "#f8cb52") +
	p("M-17 -18.500Q-17 -28 0 -28Q17 -28 17 -18.500Z", "#dca053") +
	p("M8 -27Q17 -25 17 -18.500H10.500Q11.500 -23.500 8 -27Z", "#0000001a") +
	oval(-8, -23, 1.5, 0.8, "#f9e5bd") +
	oval(-2, -25.3, 1.5, 0.8, "#f9e5bd") +
	oval(4, -22.3, 1.5, 0.8, "#f9e5bd") +
	line("M0 -27V-36", "#b98d5c", 1.2) +
	oval(0, -35, 3.3, 2.7, "#8a9a48") +
	dot(1.4, -35.2, 1, "#d8433c");
/** Of cherries, in a dish. */
const pie = () =>
	p("M-21 -11C-17 -25 17 -25 21 -11Z", "#eebd74") +
	p("M9 -20Q19 -18 21 -11H13Q13 -16 9 -20Z", "#0000001a") +
	[-10, 0, 10]
		.map((x) =>
			oval(
				x,
				x ? -15.3 : -17,
				1.7,
				3.4,
				"#c23b3f",
				`transform="rotate(${x * 2.6} ${x} ${x ? -15.3 : -17})"`
			)
		)
		.join("") +
	line("M-15 -15.500Q-12 -19 -7 -20.300", "#fff8", 1.4) +
	p("M-23 -10H23L18.500 0H-18.500Z", "#7fa9d0") +
	p("M14 -10H23L18.500 0H12Z", "#0000001c") +
	range(9, (i) => dot(-22 + i * 5.5, -10.3, 3.1, "#dfa255")) +
	range(9, (i) => dot(-22.3 + i * 5.5, -11, 1.9, "#f0c583"));
const strawberry = () =>
	p(
		"M0 0C-5 -2 -8 -8 -6 -11Q-3 -13.500 0 -12Q3 -13.500 6 -11C8 -8 5 -2 0 0Z",
		"#e4504a"
	) +
	p("M4 -12.500Q5.300 -12 6 -11C8 -8 5 -2 0 0Q5 -6 4 -12.500Z", "#0000001f") +
	p(
		"M0 -10.500L-5.500 -11.500L-2 -13L0 -16L2 -13L5.500 -11.500Z",
		"#6da35c"
	) +
	[
		[-3.3, -7.5],
		[0.3, -6.5],
		[-1.5, -3.7],
		[3, -8.3],
	]
		.map(([x, y]) => oval(x!, y!, 0.5, 0.8, "#ffe2a0"))
		.join("");
const berries = () =>
	at(-10, -11, strawberry(), 0.95, -24) +
	at(10, -11, strawberry(), 0.95, 20) +
	at(0, -11, strawberry(), 1.1, 4) +
	p("M-19 -14H19Q17 0 7 0H-7Q-17 0 -19 -14Z", "#f4f1e6", 'stroke="#d8d2bd"') +
	p("M12 -14H19Q17 0 7 0H3Q12 -4 12 -14Z", "#00000012") +
	p("M-18.300 -10.500H18.300L17.500 -8H-17.500Z", "#6fa8df") +
	at(27, 0, strawberry(), 0.85, 62);
/** Daisies in a jam jar. */
const jar = (delay: number) =>
	anim(
		"sway",
		line(
			"M-1 -10Q-3 -24 -9 -33M0 -10V-40M1 -10Q3 -22 10 -31",
			"#6da35c",
			1.7
		) +
			at(-5, -25, leaf("#7fb56c"), 0.55, -58) +
			at(4.5, -23, leaf("#7fb56c"), 0.55, 62) +
			at(-9, -34, flower("#fff", "#f6c343", 7), 0.95, 8) +
			at(10, -32, flower("#f8c2d2", "#f6c343", 7), 0.9) +
			at(0, -42, flower("#fff", "#f6c343", 7), 1.1, 20),
		delay
	) +
	p(
		"M-8 -20H8V-17Q10 -16 10 -13V-2Q10 0 8 0H-8Q-10 0 -10 -2V-13Q-10 -16 -8 -17Z",
		"#dcedf2",
		GLASS
	) +
	p(
		"M-9 -11H9V-2.500Q9 -1 7.500 -1H-7.500Q-9 -1 -9 -2.500Z",
		"#a9d5e6",
		'opacity=".7"'
	) +
	box(-8.5, -18.5, 17, 2.8, "#ef7f7a", 1.2) +
	p("M0 -17L-5 -20.500V-13.500ZM0 -17L5 -20.500V-13.500Z", "#e2635e") +
	line("M-6.500 -12V-5", "#fffb", 1.4);
const sunhat = () =>
	p("M-16 -4C-17 -25 17 -25 16 -4Z", "#f1d391") +
	p("M7 -18.300C13 -16 16.300 -11 16 -4H10Q11 -13 7 -18.300Z", "#0000001a") +
	p("M-15.500 -9Q0 -6 15.500 -9L16 -3Q0 -1 -16 -3Z", "#5f9fc4") +
	p(
		"M-31 -2Q-28 -5.500 -16 -4.500Q0 -2.500 16 -4.500Q28 -5.500 31 -2Q26 0 0 0Q-26 0 -31 -2Z",
		"#e3bd74"
	) +
	line("M-9 -15Q-6 -18.500 -1 -18.700", "#fff8", 1.4);

/** What's on the cloth, by how far it is from the middle of the page. It's laid
    out again every SPREAD px. */
const SPREAD = 1120;
const PICNIC: [number, (delay: number) => string, number][] = [
	[-22, basket, 1.1],
	[48, pitcher, 1.05],
	[87, glass, 1],
	[-104, melon, 1.5],
	[147, sandwich, 1],
	[-196, jar, 1.05],
	[232, pie, 1.15],
	[-278, berries, 1.05],
	[318, jar, 1],
	[-372, sunhat, 1.1],
	[398, melon, 1.4],
	[-462, sandwich, 1],
	[478, berries, 1],
	[-536, glass, 1],
];

export default {
	stripHeight: 380,
	strip: (width) => {
		const roll = dice(33);
		// The two sides mirror each other, so neither goes past the middle, by
		// a leaf's reach. On a phone the leaves also keep off one another.
		const end = width / 2 - 28;
		const apart = width < 840 ? 42 : 0;
		const placed: [number, number][] = [];
		const clump = () =>
			svg(
				460,
				380,
				`<g opacity=".17">${range(16, () => {
					const x = roll() * 420,
						y = roll() * roll() * 260,
						turn = roll() * 180;
					// Its middle, as it's turned around a point below it.
					const angle = (turn * Math.PI) / 180,
						mx = x + 20 * Math.sin(angle),
						my = y - 20 * Math.cos(angle);
					if (
						mx > end ||
						placed.some(
							([px, py]) => Math.hypot(mx - px, my - py) < apart
						)
					)
						return "";
					placed.push([mx, my]);
					return oval(
						x,
						y - 20,
						17,
						8,
						"var(--shade-leaf)",
						`transform="rotate(${turn} ${x} ${y})"`
					);
				})}</g>`
			);
		const side = [0, 1, 2]
			.map(
				(k) =>
					`<div class="a-rustle" style="animation-duration:${4.3 + k * 1.1}s,${3.1 + k * 0.9}s;animation-delay:${-k * 2.3}s">${clump()}</div>`
			)
			.join("");
		return `<div class="shade">${side}</div><div class="shade" style="left:auto;right:0;transform:scaleX(-1)">${side}</div>${svg(1, 1, "")}`;
	},
	symbol: () =>
		svg(
			80,
			86,
			line("M46 34L58 4L68 1", "#ef7f7a", 3.8) +
				line(
					"M48.500 27.500L50.500 28.300M52 19L54 19.800M55.200 10.700L57.200 11.500M62.300 1.200L63 3",
					"#fff",
					2,
					'style="stroke-linecap:butt"'
				) +
				p(
					"M18 22H62L57 82Q56.500 85 53 85H27Q23.500 85 23 82Z",
					"#eaf5f8",
					'opacity=".75" stroke="#b9d3dc"'
				) +
				p(
					"M20 36H60.500L56.500 80Q56 82 53 82H27Q24 82 23.700 80Z",
					"#f9dd6b"
				) +
				p(
					"M50 36H60.500L56.500 80Q56 82 53 82H46Q50 80 50 70Z",
					"#eec23f",
					'opacity=".55"'
				) +
				p("M20 36H60.500L60.200 39H20.300Z", "#fdf0ae") +
				anim(
					"bob",
					box(
						28,
						40,
						12,
						12,
						"#fff",
						2,
						'opacity=".55" transform="rotate(-12 34 46)"'
					)
				) +
				anim(
					"bob",
					box(
						40,
						52,
						12,
						12,
						"#fff",
						2,
						'opacity=".5" transform="rotate(16 46 58)"'
					),
					1.5
				) +
				[30, 37, 45, 52]
					.map(
						(x, k) =>
							`<g class="a-fizz" style="animation-delay:${-k * 0.7}s">${dot(x, 76, 1.5, "#fff")}</g>`
					)
					.join("") +
				at(18, 24, lemon()) +
				line("M58 27L54.800 66", "#fffb", 2) +
				at(26, 23, leaf("#7dba6a"), 0.75, 62) +
				at(26, 23, leaf("#93cb7a"), 0.7, 18)
		),
	footer: (w) => {
		/** One of `thing` to each ant in the row. */
		const march = (thing: (i: number) => string) =>
			at(
				0,
				76,
				range(Math.ceil(w / 80) + 4, (i) =>
					at(-250 + i * 80, 0, thing(i), 1.3)
				)
			);
		// Two scallops to a check of the cloth.
		const scallops = Math.ceil(w / 10);
		const cloth = (drop: number, fill: string) =>
			p(
				`M0 82H${scallops * 10}V${99 + drop}${range(scallops, () => "q-5 6 -10 0")}Z`,
				fill
			);
		return svg(
			w,
			110,
			`<defs><pattern id="gingham" y="82" width="20" height="20" patternUnits="userSpaceOnUse">${box(0, 0, 20, 20, "#fff") + box(0, 0, 10, 20, "#e4574f", 0, 'opacity=".5"') + box(0, 0, 20, 10, "#e4574f", 0, 'opacity=".5"')}</pattern></defs>` +
				strew(w, 52, 19, (x, i, r) =>
					at(
						x,
						84,
						grass(i % 2 ? "#8fc07a" : "#a5cc8d", 3 + (i % 3)),
						1 + r * 0.5
					)
				) +
				box(0, 96, w, 34, "#8fc07a") +
				range(Math.ceil(w / SPREAD) + 1, (lap) => {
					const middle =
						w / 2 + SPREAD * (lap % 2 ? (lap + 1) / 2 : -lap / 2);
					return PICNIC.map(([x, thing, size]) => {
						const there = middle + x;
						return there < 20 || there > w - 20
							? ""
							: at(there, 82.5, thing(there / 90), size);
					}).join("");
				}) +
				cloth(4, "#0000001f") +
				cloth(2, "#fff") +
				cloth(0, "url(#gingham)") +
				box(0, 82, w, 1.6, "#ffffffb0") +
				strew(w, 64, 27, (x, i, r) =>
					at(
						x,
						110,
						grass(i % 2 ? "#6da35c" : "#7fb56c", 4) +
							(i % 3 === 1
								? at(9, -4, flower("#fff"), 0.55)
								: ""),
						0.65 + r * 0.25
					)
				) +
				anim(
					"march",
					// All legs that step together are one part, as they stand on one line.
					anim(
						"step",
						march(() => legs(false)),
						0.66
					) +
						march(
							(i) =>
								ant() +
								(i % 3 === 1 ? at(-1, -3.4, bite()) : "")
						) +
						anim(
							"step",
							march(() => legs(true))
						)
				)
		);
	},
	cards: {
		7: corner(
			"left:4px;top:4px",
			at(0, 0, butterfly(...BLUE, 1.2), 1, -24)
		),
		0: corner(
			"right:14px;top:0",
			at(0, 0, butterfly(...ORANGE, 0), 1.05, 18)
		),
		4: perch(30, ladybird()),
		6: corner(
			"left:4px;top:4px",
			at(0, 0, butterfly(...BLUE, 1.2), 1, -24)
		),
		11: perch(76, `<g transform="scale(-1 1)">${ladybird()}</g>`),
		13: corner(
			"right:6px;bottom:10px",
			at(0, 0, butterfly(...ORANGE, 3.4), 1, 30)
		),
		17: perch(40, ladybird()),
		2: perch(72, melon()),
		9: perch(26, at(0, 0, melon(), 0.95)),
		10: corner(
			"right:12px;top:4px",
			at(0, 0, butterfly(...PINK, 2.2), 1, 20)
		),
		15: corner("left:5px;top:5px", at(0, 0, butterfly(...BLUE, 5), 1, -20)),
	},
	particles: () => ({ kind: "bubble", n: 16 }),
} satisfies Month;
