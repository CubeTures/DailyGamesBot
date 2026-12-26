// A leaf garland overhead, leaves coming down and settling on the cards, with pie and acorns, and a turkey and a hedgehog in the pile.
import {
	anim,
	at,
	dice,
	dot,
	ground,
	line,
	mist,
	oval,
	p,
	perch,
	range,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { leaf } from "../things.ts";

const maple = (c: string) =>
	p(
		"M0 2L-1 -3L-7 -1L-6 -4L-11 -8L-8 -9L-8 -13L-4 -10L-3 -17L0 -14L3 -17L4 -10L8 -13L8 -9L11 -8L6 -4L7 -1L1 -3Z",
		c
	) + line("M0 6V-9", "#0003", 1);
const oak = (c: string) =>
	p(
		"M0 0C-3 0 -5 -2 -4 -4C-7 -4 -8 -8 -5 -9C-7 -12 -4 -15 -2 -14C-2 -18 2 -18 2 -14C4 -15 7 -12 5 -9C8 -8 7 -4 4 -4C5 -2 3 0 0 0Z",
		c
	) + line("M0 5V-11", "#0003", 1);
const LEAVES = ["#d9792b", "#b8482a", "#e0a63a", "#8f5a2c"];
const leafy = (i: number) => [maple, oak, leaf][i % 3]!(LEAVES[i % 4]!);
const turkey = () =>
	`<g class="a-fan" style="transform-origin:-4px -14px">${range(9, (i) => `<g transform="translate(-4 -18) rotate(${-104 + i * 23})">${oval(0, -20, 5.5, 14, ["#b8482a", "#e0a63a", "#d9792b"][i % 3]!) + oval(0, -29, 3, 4, "#f6e3bd")}</g>`)}</g>` +
	line("M-4 -4L-6 3H-10M3 -4L3 3H7", "#e0953a", 2) +
	`<g class="a-peck" style="transform-origin:7px -16px">${p("M5 -18Q8 -30 10 -34L17 -30Q15 -20 12 -10L4 -10Z", "#8a5736") + dot(13, -34, 5.8, "#9c6642") + p("M18 -36L25 -33L18 -31Z", "#efb03c") + p("M18 -31Q21 -28 18 -24Q15 -26 17 -31Z", "#d8453a") + `<g class="a-blink">${dot(14.5, -36, 1.3, "#2f241d")}</g>`}</g>` +
	oval(0, -14, 14, 12, "#8a5736") +
	oval(-3, -13, 7.5, 6.5, "#724529");

const pie = () =>
	p("M-14 0L14 0L10 -8H-10Z", "#c98d4e") +
	p("M-13 -8Q0 -14 13 -8Z", "#d9792b") +
	range(6, (i) => dot(-12.5 + i * 5, -7.5, 2.6, "#e0ab6b")) +
	p("M-4 -11Q-5 -15 0 -15Q1 -18 2 -15Q6 -14 4 -11Z", "#fffaf0");
const acorn = () =>
	p("M-5 -9Q-5 -2 0 0Q5 -2 5 -9Z", "#c08a4a") +
	p("M-6.500 -9Q-6 -14 0 -14Q6 -14 6.500 -9Z", "#7a5333") +
	line("M0 -14V-17", "#7a5333", 1.8);

export default {
	strip: (w) => {
		const roll = dice(12);
		let cord = "M0 1",
			leaves = "",
			berries = "";
		for (let x = 0; x < w; x += 300) {
			cord += `Q${x + 150} 25 ${x + 300} 1`;
			for (let k = 0; k < 24; k++) {
				const s = (k + 0.5) / 24,
					y = 1 + 48 * s * (1 - s),
					slope = (0.5 - s) * 18;
				leaves += at(
					x + 300 * s,
					y,
					leafy(Math.floor(roll() * 12)),
					0.62 + roll() * 0.22,
					slope + (k % 2 ? 62 : 118) + roll() * 34
				);
				if (k % 4 === 1)
					berries += at(
						x + 300 * s,
						y,
						dot(-2, 1, 2.3, "#b23b3b") +
							dot(2.5, 2.5, 2.3, "#c44a45") +
							dot(0, 4.5, 2.1, "#a83434")
					);
			}
		}
		return svg(w, 60, line(cord, "#8a6a4e", 1.8) + leaves + berries);
	},
	symbol: () =>
		svg(
			92,
			88,
			[30, 42, 54]
				.map(
					(x, i) =>
						`<g class="a-steam" style="animation-delay:${-i * 1.1}s">${line(`M${x} 28Q${x - 5} 21 ${x} 15T${x} 3`, mist, 2.5)}</g>`
				)
				.join("") +
				line("M64 46Q82 42 80 56T62 68", "#b8583a", 6) +
				p("M16 36H68V66Q68 82 52 82H32Q16 82 16 66Z", "#cc6b48") +
				oval(42, 36, 26, 5, "#5a3522") +
				p("M16 52H68V60H16Z", "#f3dcc0") +
				range(6, (i) =>
					p(
						`M${18 + i * 8.5} 58L${22 + i * 8.5} 53L${26 + i * 8.5} 58Z`,
						"#cc6b48"
					)
				)
		),
	footer: (w) => {
		const small = w < 600,
			lying = (gap: number, seed: number, y: number, size: number) =>
				strew(w, gap, seed, (x, i, r) =>
					at(
						x,
						y - r * 5,
						leafy(i + Math.floor(r * 5)),
						size + r * 0.3,
						60 + r * 240
					)
				);
		// A few leaves drifted together.
		const heap = (x: number, n: number, seed: number) => {
			const roll = dice(seed);
			return at(
				x,
				99,
				range(n, (i) => {
					const a = (i + 0.5) / n - 0.5;
					return at(
						a * n * 7,
						-Math.cos(a * 3) * 9 * roll(),
						leafy(i + seed),
						0.95 + roll() * 0.3,
						roll() * 360
					);
				})
			);
		};
		return ground(
			w,
			13,
			"#dcb283",
			heap(w * 0.26, small ? 9 : 13, 3) +
				at(w * 0.26, 97, turkey()) +
				heap(w * 0.62 - 12, small ? 6 : 10, 8) +
				at(
					w * 0.62,
					98,
					anim(
						"snuffle",
						range(11, (i) =>
							p(
								"M-4 0L0 -26L4 0Z",
								i % 2 ? "#7a5a45" : "#8f6b52",
								`transform="rotate(${-70 + i * 12})"`
							)
						) +
							p("M-22 2A22 19 0 0 1 18 2Z", "#7a5a45") +
							p("M12 -13Q22 -12 33 1Q24 6 10 4Z", "#e6c7a0") +
							dot(33, 0, 2.4, "#3a2c25") +
							dot(21, -5, 1.6, "#3a2c25") +
							dot(12, -11, 3.5, "#d3ae85")
					),
					1.15
				) +
				(small
					? ""
					: heap(w * 0.86, 9, 5) +
						heap(w * 0.05, 7, 4) +
						heap(w * 0.44, 5, 6))
		).replace("</svg>", lying(small ? 58 : 44, 29, 109, 0.8) + "</svg>");
	},
	cards: {
		...Object.fromEntries(
			(
				[
					[0, 78],
					[4, 60],
					[7, 34],
					[10, 18],
					[14, 80],
					[18, 64],
				] as const
			).map(([i, share]) => [
				i,
				perch(
					share,
					range(2 + (i % 3), (k) =>
						at(
							k * 11 - 8,
							1 - (k % 2) * 3,
							leafy(i + k),
							0.85,
							62 + k * 47 + i * 13
						)
					)
				),
			])
		),
		3: perch(72, at(0, 0, pie(), 1.1)),
		8: perch(24, at(0, 0, acorn()) + at(12, 0, acorn(), 0.85, 14)),
		11: perch(70, at(0, 0, pie(), 1.1)),
		15: perch(40, at(0, 0, acorn()) + at(-11, 0, acorn(), 0.8, -12)),
	},
	particles: () => ({
		kind: "drift",
		n: 15,
		speed: 26,
		sway: 52,
		spin: 0.9,
		flutter: true,
		sprites: Array.from({ length: 12 }, (_, i) =>
			svg(26, 26, at(13, 20, leafy(i), 0.9))
		),
	}),
} satisfies Month;
