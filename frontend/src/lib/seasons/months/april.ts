// Light showers under a bank of cloud, with frogs, ducklings, paper boats and rainbows on the cards and puddles below.
import {
	anim,
	at,
	box,
	dot,
	line,
	oval,
	p,
	strew,
	svg,
	type Month,
} from "../draw.ts";

const cloud = (c: string) =>
	p(
		"M-34 10A11 11 0 0 1 -28 -10A17 17 0 0 1 4 -16A14 14 0 0 1 27 -8A9.500 9.500 0 0 1 32 10Z",
		c
	);

export default {
	strip: (w) => {
		const row = (c: string, seed: number, y: number, size: number) =>
			strew(w + 60, 128, seed, (x, i, r) =>
				at(
					x,
					y,
					anim(
						"float",
						`<g transform="scale(1 -1)">${cloud(c)}</g>`,
						r * 14
					),
					size + r * 0.6
				)
			);
		return svg(
			w,
			60,
			row("var(--cloud-far)", 9, 9, 1.3) + row("var(--cloud)", 27, 0, 1.2)
		);
	},
	symbol: () =>
		svg(
			96,
			88,
			anim(
				"sway",
				line("M48 12V74Q48 82 41 82Q35 82 35 76", "#8a6a50", 3.2) +
					p(
						"M10 46A38 36 0 0 1 86 46Q80 39 73.500 46Q67 39 60.500 46Q54 39 48 46Q42 39 35.500 46Q29 39 22.500 46Q16 39 10 46Z",
						"#f0b93f"
					) +
					p(
						"M35.500 46Q34 22 48 10Q62 22 60.500 46Q54 39 48 46Q42 39 35.500 46Z",
						"#f8d067"
					) +
					dot(48, 9, 2.3, "#8a6a50")
			)
		),
	footer: (w) =>
		svg(
			w,
			110,
			strew(w, 260, 4, (x, i, r) =>
				at(
					x + 60,
					92,
					oval(0, 0, 62 + r * 40, 9, "#8fb8d8", 'opacity=".55"') +
						[0, 1]
							.map(
								(k) =>
									`<ellipse class="a-ripple" style="animation-delay:${-r * 3 - k * 1.6}s" cx="${k * 28 - 14}" rx="22" ry="4.500" fill="none" stroke="#fff" stroke-width="1.300"/>`
							)
							.join("")
				)
			) +
				[0, 24]
					.map((dx) =>
						at(
							w / 2 + dx - 12,
							92,
							p("M-8 -32H6V-12Q16 -11 17 -3V0H-8Z", "#e2574c") +
								box(-9, -34, 16, 5, "#ee7a6d", 2) +
								box(-8, -2, 25, 3, "#b8423a", 1)
						)
					)
					.join("")
		),
} satisfies Month;
