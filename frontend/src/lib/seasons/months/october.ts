// Halloween: bats roosting along the top, cobwebs and pumpkins on the cards, flickering jack-o'-lanterns and a shy ghost.
import {
	anim,
	at,
	box,
	dot,
	ground,
	line,
	mist,
	oval,
	p,
	strew,
	svg,
	type Month,
} from "../draw.ts";

const pumpkin = () =>
	oval(0, -8, 12, 8.5, "#e07a24") +
	oval(-5, -8, 5.5, 8.2, "#eb8d36") +
	oval(5, -8, 5.5, 8.2, "#eb8d36") +
	oval(0, -8, 4.5, 8.5, "#f29d48") +
	line("M0 -16Q0 -20 3 -21", "#5f7a3a", 2.5);
const bat = (c: string) =>
	p(
		"M0 -3L-2 -6L-3 -2C-6 -7 -12 -8 -17 -5C-13 -4 -12 -1 -12 2C-9 0 -7 0 -5 3C-3 2 -1 3 0 6C1 3 3 2 5 3C7 0 9 0 12 2C12 -1 13 -4 17 -5C12 -8 6 -7 3 -2L2 -6Z",
		c
	);
const lantern = () =>
	pumpkin() +
	`<g class="a-twinkle">${p("M-7 -10L-4 -14L-2 -10ZM7 -10L4 -14L2 -10ZM-7 -6Q0 -3 7 -6Q4 0 0 -1Q-4 0 -7 -6Z", "#ffe27a")}</g>`;
const ghost = () =>
	p(
		"M-15 30V-6C-15 -28 15 -28 15 -6V30Q11 24 7.500 30Q4 24 0 30Q-4 24 -7.500 30Q-11 24 -15 30Z",
		"#fbf8ff",
		'stroke="#d5cbe2"'
	) +
	oval(-5, -9, 2.2, 3.2, "#4a3a5e") +
	oval(5, -9, 2.2, 3.2, "#4a3a5e") +
	oval(0, -1, 2.2, 2.8, "#4a3a5e") +
	dot(-9, -4, 2, "#f6cdd9") +
	dot(9, -4, 2, "#f6cdd9");

/** The two neighbors of `spots` furthest apart, `width` px being taken at each. */
const widestGap = (spots: number[], width = 0): [number, number] => {
	let gap: [number, number] = [0, 0];
	for (const [i, spot] of spots.slice(0, -1).entries()) {
		const next = spots[i + 1]!;
		if (next - spot - width > gap[1] - gap[0]) gap = [spot + width, next];
	}
	return gap;
};

export default {
	strip: (w) =>
		svg(
			w,
			60,
			strew(w, 74, 23, (x, i, r) =>
				at(
					x + 12,
					-1,
					i % 3 === 1
						? line(
								`M-40 0Q0 ${18 + r * 12} 40 0M-20 0Q4 ${10 + r * 8} 30 0M0 ${9 + r * 6}V${20 + r * 14}`,
								mist,
								1
							)
						: `<g class="a-hang" style="animation-duration:${5 + ((i * 7) % 5)}s;animation-delay:${-r * 9}s">` +
								(p(
									"M-7 0H7L9 13Q6 22 0 23Q-6 22 -9 13Z",
									"#5d4a75"
								) +
									p(
										"M0 3Q-7 9 -9 13Q-6 22 -1 21ZM0 3Q7 9 9 13Q6 22 1 21Z",
										"#4a3a5e"
									) +
									dot(0, 22, 5.5, "#6b5785") +
									p(
										"M-5 24L-5 31L-1 27ZM5 24L5 31L1 27Z",
										"#6b5785"
									) +
									`<g class="a-blink" style="animation-delay:${-r * 6}s">${dot(-2, 22, 1.3, "#ffe27a") + dot(2, 22, 1.3, "#ffe27a")}</g>`) +
								"</g>",
					0.9 + r * 0.25
				)
			)
		),
	symbol: () =>
		svg(
			110,
			88,
			dot(64, 42, 33, "#f6dfa4") +
				dot(52, 34, 6, "#ecd08c") +
				dot(74, 54, 8, "#ecd08c") +
				dot(76, 28, 3.5, "#ecd08c") +
				at(
					40,
					56,
					`<g class="a-bob" style="animation-duration:4.300s">${bat("#4a3a5e")}</g>`,
					1.35,
					-8
				) +
				at(
					86,
					24,
					`<g class="a-bob" style="animation-duration:3.100s;animation-delay:-2s">${bat("#5d4a75")}</g>`,
					0.8,
					12
				)
		),
	footer: (w) => {
		const lit: number[] = [],
			posts: number[] = [];
		const pumpkins = strew(w, 190, 6, (x, _, r) => {
			// From the lantern's left to the right of the pumpkin beside it.
			lit.push(x + 10);
			return (
				at(x + 40, 103, lantern(), 1.5 + r * 0.9) +
				at(x + 76, 104, pumpkin(), 0.9 + r * 0.3)
			);
		});
		const fence = strew(w, 26, 8, (x, i, r) => {
			posts.push(x);
			return at(
				x,
				104,
				p("M-5 0V-34L0 -41L5 -34V0Z", i % 2 ? "#8a7480" : "#7d6974"),
				1,
				r * 9 - 4.5
			);
		});
		// The ghost comes up where neither a pumpkin nor a post hides its face.
		const [from, to] = widestGap(lit, 82);
		const [left, right] = widestGap(
			posts.filter((x) => x > from && x < to)
		);
		return ground(
			w,
			14,
			"#6a5a63",
			at((left + right) / 2, 84, anim("peek", ghost())) +
				fence +
				box(0, 80, w, 5, "#75626d") +
				pumpkins
		);
	},
} satisfies Month;
