// Quiet snow: caps, drifts and icicles on a few cards, with hats, mittens and cardinals on others, and a fox asleep under the pines.
import {
	anim,
	at,
	box,
	corner,
	dice,
	dot,
	ground,
	line,
	oval,
	p,
	perch,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { pine } from "../things.ts";

const bobbleHat = (c: string, d: string) =>
	p("M-13 0Q-14 -17 0 -18Q14 -17 13 0Z", c) +
	line("M-11 -7L-6 -11L-1 -7L4 -11L9 -7", "#fff", 1.6) +
	box(-15, -4, 30, 7, d, 3) +
	line("M-10 -3V2M-5 -3V2M0 -3V2M5 -3V2M10 -3V2", "#0002", 1) +
	dot(0, -20, 4.5, "#fff", 'stroke="#d5e0ea" stroke-width=".8"');
const cardinal = () =>
	line("M-3 -1V1M2 -1V1", "#7a5a45", 1.3) +
	p("M-8 -5L-19 -1L-18 -6L-8 -9Z", "#b8362f") +
	oval(-1, -8, 9, 7, "#d64b45") +
	p("M2 -12Q3 -20 5 -24Q12 -20 12 -14Q11 -9 5 -8Z", "#d64b45") +
	p("M6 -16L12 -17L13 -12L8 -11Z", "#33302e") +
	p("M12 -16L17 -13.500L12 -11.500Z", "#f0a23c") +
	dot(8.5, -16.5, 1.1, "#fff") +
	oval(-4, -8, 6, 4, "#b8362f", 'transform="rotate(-14 -4 -8)"');
const mittens = () =>
	line("M-14 0Q0 9 14 0", "#b9524a", 1.3) +
	(
		[
			[-14, -8],
			[14, 10],
		] as const
	)
		.map(([x, a]) =>
			at(
				x,
				0,
				box(
					-5,
					0,
					10,
					5,
					"#fff",
					2,
					'stroke="#d5e0ea" stroke-width=".7"'
				) +
					p("M-5 5H5V14Q5 19 0 19Q-5 19 -5 14Z", "#d9694f") +
					p("M4 8Q9 7 9 11Q9 14 4 14Z", "#d9694f") +
					line("M-3 10L0 8L3 10", "#fff", 1.2),
				0.95,
				a
			)
		)
		.join("");
const icicles = () =>
	(
		[
			[0, 13],
			[9, 21],
			[17, 10],
			[27, 16],
		] as const
	)
		.map(([x, h]) =>
			p(
				`M${x - 4} 0H${x + 4}Q${x + 1.5} ${h * 0.5} ${x} ${h}Q${x - 1.5} ${h * 0.5} ${x - 4} 0Z`,
				"#b5d8f0",
				'stroke="#94bfde" stroke-width=".7"'
			)
		)
		.join("");
/** Snow blown into a card's top left corner. */
const bank = () =>
	p(
		"M-2 30C-3 8 4 -4 20 -5Q44 -7 70 -2Q52 0 40 6Q26 7 20 15Q8 17 -2 30Z",
		"var(--snow)",
		'stroke="var(--snow-edge)" stroke-width="1"'
	);

/** Snow lying along a card's top edge. */
const snowCap = (w: number, place: number) => {
	const roll = dice((place + 1) * 971 + 3);
	let d = `M-1.500 13C-3 2 5 -5 18 -5Q${w * 0.3} ${-8 - roll() * 2} ${w * 0.5} -5T${w - 18} -5C${w - 5} -5 ${w + 3} 2 ${w + 1.5} 13`;
	let x = w + 1.5;
	while (x > 14) {
		const step = Math.min(x + 1.5, 16 + roll() * 26);
		const next = x - step < 12 ? -1.5 : x - step;
		d += `Q${(x + next) / 2} ${7 + roll() * 9} ${next} ${next < 0 ? 13 : 3 + roll() * 3}`;
		x = next;
	}
	return svg(
		w,
		20,
		p(d + "Z", "var(--snow)", 'stroke="var(--snow-edge)" stroke-width="1"')
	);
};

export default {
	strip: (w) => {
		const roll = dice(41);
		let lip = "M0 -2V7",
			ice = "";
		for (let x = 0; x < w;) {
			const step = 46 + roll() * 60;
			lip += `Q${x + step / 2} ${11 + roll() * 7} ${x + step} 7`;
			if (roll() < 0.55)
				for (let k = 0; k < 3; k++) {
					const h = [9, 17, 7][k]! * (0.75 + roll() * 0.5),
						cx = x + step / 2 + (k - 1) * 7;
					ice += p(
						`M${cx - 3} 8Q${cx - 1.5} ${10 + h * 0.6} ${cx} ${11 + h}Q${cx + 1.5} ${10 + h * 0.6} ${cx + 3} 8Z`,
						"url(#ice)"
					);
				}
			x += step;
		}
		return svg(
			w,
			60,
			`<defs><linearGradient id="ice" x2="0" y2="1"><stop stop-color="#a9cdea"/><stop offset="1" stop-color="#d9ecfa" stop-opacity=".55"/></linearGradient></defs>` +
				ice +
				p(
					lip + "V-2Z",
					"var(--snow)",
					'stroke="var(--snow-edge)" stroke-width=".8"'
				)
		);
	},
	symbol: () =>
		svg(
			84,
			84,
			dot(42, 62, 20, "#fff", 'stroke="#c4d6e8"') +
				dot(42, 60, 1.7, "#333") +
				dot(42, 68, 1.7, "#333") +
				line(
					"M23 58L9 47M13 50L10 54M61 58L74 47M70 50L74 53",
					"#7a5a45",
					2.2
				) +
				`<g class="a-tilt" style="transform-origin:42px 45px">${dot(42, 32, 14, "#fff", 'stroke="#c4d6e8"') + `<g class="a-blink">${dot(37, 29, 1.7, "#333") + dot(46, 29, 1.7, "#333")}</g>` + p("M41 33L55 36L41 37Z", "#ec8b3a") + box(31, 6, 22, 14, "#3b4256", 2) + box(26, 18, 32, 3.5, "#3b4256", 1.7) + box(31, 14, 22, 3.5, "#4b7fc4")}</g>` +
				p("M29 41Q42 49 55 41L56 46Q42 54 28 46Z", "#4b7fc4") +
				p("M49 46L56 60L50 62L45 48Z", "#3f70b3")
		),
	footer: (w) =>
		ground(
			w,
			16,
			"var(--snow)",
			strew(w, 74, 5, (x, i, r) =>
				i % 4 === 2
					? at(
							x,
							98,
							line(
								"M0 2V-34M0 -12L-11 -24M0 -17L10 -29M0 -26L-6 -35M-7 -20L-13 -20M6 -25L12 -24",
								"#8d7a70",
								2.2
							) +
								line(
									"M-10 -25L-4 -18M9 -30L3 -23",
									"var(--snow)",
									1.5
								),
							0.9 + r * 0.5
						)
					: at(
							x,
							99,
							pine(i % 2 ? "#5f8f86" : "#79a69b", true),
							0.75 + r * 0.7
						)
			) +
				at(
					w * 0.5,
					91,
					oval(
						0,
						1,
						36,
						4.5,
						"var(--snow)",
						'stroke="var(--snow-edge)" stroke-width=".8"'
					) +
						`<g class="a-breathe">${p("M-17 0C-20 -15 -4 -20 7 -16C19 -12 22 -4 17 0Z", "#dc7f43")}</g>` +
						p(
							"M18 0C27 -2 26 -12 16 -11C8 -10 2 -5 -7 -4C-11 -3 -12 0 -9 0Z",
							"#c4672f"
						) +
						p(
							"M-1 -4.800C-5 -4 -8 -4 -9 -3C-12 -2 -11 0 -9 0H1Z",
							"#fff4e8"
						) +
						p(
							"M-13 -10L-12 -18L-6 -12ZM-21 -9L-23 -17L-16 -12Z",
							"#a9552a"
						) +
						p(
							"M-28 -1C-26 -9 -20 -13 -14 -12C-7 -11 -5 -4 -9 0H-24Z",
							"#e8915a"
						) +
						p(
							"M-28 -1C-24 -5 -20 -5 -17 -2L-18 0H-25Z",
							"#fff4e8"
						) +
						dot(-28, -1.5, 1.6, "#3a2c25") +
						line("M-20 -6.500Q-18 -5 -16 -6.500", "#3a2c25", 1.3),
					1.2
				)
		),
	cards: {
		5: perch(70, anim("peep", cardinal())),
		7: corner(
			"left:9px;top:3px",
			at(0, 0, bobbleHat("#4b7fc4", "#3f70b3"), 1, -24)
		),
		9: corner("right:44px;top:-1px", mittens()),
		13: corner("left:-1px;top:-1px", bank()),
		17: corner("right:52px;bottom:0", icicles()),
		3: perch(
			28,
			`<g transform="scale(-1 1)">${anim("peep", cardinal(), 3)}</g>`
		),
		10: corner("right:52px;bottom:0", icicles()),
		18: corner(
			"left:9px;top:3px",
			at(0, 0, bobbleHat("#d9694f", "#b9524a"), 1, -20)
		),
	},
	caps: { places: [1, 15], draw: snowCap },
	particles: (dark) => ({
		kind: "drift",
		n: 46,
		speed: 26,
		sway: 26,
		sprites: [1.6, 2.3, 3].map((r) =>
			svg(8, 8, dot(4, 4, r, dark ? "#a9bfd8" : "#a3c0de"))
		),
	}),
} satisfies Month;
