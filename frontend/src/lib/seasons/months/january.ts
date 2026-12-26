// Quiet snow: caps, drifts and icicles on a few cards, with hats, mittens and cardinals on others, and a fox asleep under the pines.
import {
	at,
	box,
	dice,
	dot,
	ground,
	line,
	oval,
	p,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { pine } from "../things.ts";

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
} satisfies Month;
