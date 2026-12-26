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
	svg,
	type Month,
} from "../draw.ts";
import { leaf } from "../things.ts";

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
				at(
					18,
					24,
					dot(0, 0, 12, "#f5cb3d") +
						dot(0, 0, 9.5, "#fff6c9") +
						range(6, (i) =>
							p(
								"M0 -1L-3 -8.500Q0 -10 3 -8.500Z",
								"#f8dc62",
								`transform="rotate(${i * 60})"`
							)
						)
				) +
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
		return svg(
			w,
			110,
			`<defs><pattern id="gingham" width="28" height="28" patternUnits="userSpaceOnUse">${box(0, 0, 28, 28, "#fff") + box(0, 0, 14, 28, "#e4574f", 0, 'opacity=".5"') + box(0, 0, 28, 14, "#e4574f", 0, 'opacity=".5"')}</pattern></defs>` +
				box(0, 82, w, 28, "url(#gingham)") +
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
