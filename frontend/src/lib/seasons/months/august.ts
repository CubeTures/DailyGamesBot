// Long golden evenings: fireflies, sunflowers, wheat on the cards and, now and then, a shooting star.
import {
	anim,
	at,
	corner,
	dot,
	ground,
	line,
	p,
	perch,
	range,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { blade, leaf } from "../things.ts";

const petals = (n: number, c: string, d: string, turn: number, size = 1) =>
	range(n, (i) => {
		return `<g transform="rotate(${turn + (i * 360) / n}) scale(${size})">${
			p("M0 -5C-4 -9 -3.300 -14.500 0 -18C3.300 -14.500 4 -9 0 -5Z", c) +
			line("M0 -8V-13.500", d, 0.8)
		}</g>`;
	});
const sunflower = (tall: number) =>
	(tall
		? line(`M0 1V${-tall}`, "#5f8a46", 3) +
			at(0, -tall * 0.35, leaf("#74a056"), 0.8, 60) +
			at(0, -tall * 0.5, leaf("#7fae5f"), 0.8, -60)
		: "") +
	at(
		0,
		-tall - (tall ? 4 : 0),
		petals(11, "#eda628", "#cf8515", 16) +
			petals(11, "#fbcb48", "#eba92c", 0, 0.94) +
			dot(0, 0, 7.6, "#5e3a20") +
			range(12, (i) =>
				dot(0, -6, 0.75, "#9a6637", `transform="rotate(${i * 30})"`)
			) +
			dot(0, 0, 4.4, "#7d4f2d") +
			range(7, (i) =>
				dot(0, -2.8, 0.65, "#b07a45", `transform="rotate(${i * 51.4})"`)
			) +
			dot(0, 0, 0.7, "#b07a45")
	);
/** Its grains sit in pairs up a stalk that leans over, each with a long hair. */
const wheat = () =>
	line("M0 1Q0 -9 3.500 -19", "#c8973a", 1.5) +
	blade(0, -6, -11, "#d9b45c", 0.9) +
	at(
		2.6,
		-12,
		line("M0 0V-19", "#c8973a", 0.9) +
			range(4, (i) =>
				[-1, 1]
					.map(
						(s) =>
							`<g transform="translate(0 ${-i * 3.7}) scale(${s} 1) rotate(24)">${
								line(
									"M1.500 -5L2.200 -11.500",
									"#dcb65e",
									0.6
								) +
								p(
									"M0 0.500C-0.600 -3 0.500 -5.500 2 -6.800C3.700 -5 3.600 -1.500 0 0.500Z",
									s < 0 ? "#edc466" : "#d9a642"
								)
							}</g>`
					)
					.join("")
			) +
			at(
				0,
				-14,
				line("M0 -5V-11", "#dcb65e", 0.6) +
					p(
						"M0 0.500C-2 -2 -1.600 -5 0 -7C1.600 -5 2 -2 0 0.500Z",
						"#edc466"
					)
			),
		1,
		16
	);

export default {
	strip: (w) =>
		svg(
			w,
			60,
			strew(w, 70, 17, (x, i, r) =>
				at(
					x,
					6 + r * 46,
					anim(
						"twinkle",
						p("M0 -4L1 -1L4 0L1 1L0 4L-1 1L-4 0L-1 -1Z", "#e5ae45"),
						r * 3
					),
					0.7 + r * 0.7
				)
			) +
				`<g class="a-shoot">${line(`M${w * 0.66} 8L${w * 0.66 + 70} -21`, "#e8b04a", 2)}</g>`
		),
	symbol: () =>
		svg(
			80,
			88,
			at(30, 88, anim("sway", sunflower(56), 1), 1) +
				at(58, 88, anim("sway", sunflower(34)), 0.9)
		),
	footer: (w) =>
		ground(
			w,
			14,
			"#c9b463",
			strew(w, 62, 13, (x, i, r) =>
				at(
					x,
					102,
					anim(
						"sway",
						i % 3 ? wheat() : sunflower(34 + r * 14),
						r * 4
					),
					i % 3 ? 1.5 + r * 0.6 : 1
				)
			)
		),
	cards: {
		0: perch(80, at(0, 0, wheat()) + at(7, 0, wheat(), 0.8, 10)),
		5: perch(16, at(0, 0, wheat(), 1, -14) + at(6, 0, wheat(), 0.9)),
		7: perch(66, at(0, 0, wheat(), 0.9)),
		9: perch(28, at(0, 0, wheat()) + at(8, 0, wheat(), 0.8, 14)),
		14: perch(84, at(0, 0, wheat(), 1, -8) + at(6, 0, wheat(), 0.8, 8)),
		16: perch(38, at(0, 0, wheat(), 0.9)),
		2: perch(74, at(0, 0, sunflower(16), 0.72)),
		3: corner("left:8px;top:7px", at(0, 0, sunflower(0), 0.8)),
		11: corner(
			"left:9px;bottom:8px",
			at(0, 0, sunflower(0), 0.85) + at(19, 7, sunflower(0), 0.5)
		),
		12: perch(
			30,
			at(0, 0, sunflower(16), 0.72) + at(14, 0, sunflower(8), 0.6)
		),
	},
	particles: (dark) => ({
		kind: "firefly",
		n: 15,
		glow: dark ? "#ffdf6b" : "#ffb81f",
		body: dark ? "#94714e" : "#80552f",
	}),
} satisfies Month;
