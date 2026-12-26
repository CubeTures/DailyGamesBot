// Long golden evenings: fireflies, sunflowers, wheat on the cards and, now and then, a shooting star.
import {
	anim,
	at,
	corner,
	dot,
	ground,
	line,
	oval,
	p,
	perch,
	range,
	strew,
	svg,
	type Month,
} from "../draw.ts";
import { leaf } from "../things.ts";

const sunflower = (tall: number) =>
	(tall
		? line(`M0 1V${-tall}`, "#5f8a46", 3) +
			at(0, -tall * 0.35, leaf("#74a056"), 0.8, 60) +
			at(0, -tall * 0.5, leaf("#74a056"), 0.8, -60)
		: "") +
	at(
		0,
		-tall - (tall ? 4 : 0),
		range(14, (i) =>
			oval(
				0,
				-11,
				2.8,
				6,
				i % 2 ? "#f3b52f" : "#f8c94a",
				`transform="rotate(${i * 25.7})"`
			)
		) +
			dot(0, 0, 7.5, "#6b4426") +
			dot(0, 0, 4, "#835632")
	);
const wheat = () =>
	line("M0 1Q1 -10 5 -20", "#cf9f42", 1.6) +
	range(
		4,
		(i) =>
			oval(
				-1,
				0,
				1.8,
				3.6,
				"#e2b553",
				`transform="translate(${1.5 + i * 1.2} ${-10 - i * 3.6}) rotate(-35)"`
			) +
			oval(
				1,
				0,
				1.8,
				3.6,
				"#d8a644",
				`transform="translate(${3 + i * 1.2} ${-10 - i * 3.6}) rotate(55)"`
			)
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
	particles: () => ({ kind: "firefly", n: 20 }),
} satisfies Month;
