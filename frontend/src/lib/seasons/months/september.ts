// Back to school: a spiral-bound ruled page with doodles in its margins, taped-down cards, a paper plane and a desk full of supplies.
import {
	anim,
	at,
	box,
	corner,
	dot,
	line,
	mist,
	oval,
	p,
	perch,
	range,
	svg,
	type Month,
} from "../draw.ts";
import { leaf } from "../things.ts";

const backpack = () =>
	line("M-6 -44Q0 -52 6 -44", "#33658c", 3) +
	p("M-19 0V-28Q-19 -45 0 -45Q19 -45 19 -28V0Z", "#4a87b5") +
	p("M-13 -4V-19H13V-4Q13 -2 11 -2H-11Q-13 -2 -13 -4Z", "#3c749f") +
	line("M-13 -15H13", "#f3cf6a", 1.5) +
	line("M-14 -29Q0 -23 14 -29", "#33658c", 1.8) +
	p("M9 -43Q19 -40 19 -28V0H14Q16 -30 9 -43Z", "#0000001c") +
	line("M-15.500 -27Q-15 -37 -8 -40.500", "#fff5", 1.8) +
	box(-2, -16, 4, 5, "#f3cf6a", 1);
const globe = () =>
	box(-11, -4, 22, 4, "#8a6a50", 2) +
	box(-1.5, -9, 3, 6, "#8a6a50") +
	line("M-12 -39A17 17 0 1 0 13 -13", "#b08d6c", 2.2) +
	dot(0, -25, 14, "#7fbfdc") +
	p(
		"M-10 -33Q-3 -38 1 -34Q3 -29 -3 -27Q-4 -21 -8 -22Q-13 -26 -10 -33ZM3 -24Q9 -28 12 -23Q11 -16 6 -14Q1 -18 3 -24Z",
		"#7dba85"
	) +
	p("M8 -36.500A14 14 0 1 1 -9 -14.500A16 16 0 0 0 8 -36.500Z", "#0000001a") +
	line("M-10.500 -27Q-9.500 -33 -5 -35.500", "#fff8", 1.8);
const apple = () =>
	p(
		"M0 -20C-6 -25 -14 -20 -13 -11C-12 -3 -6 1 0 -1C6 1 12 -3 13 -11C14 -20 6 -25 0 -20Z",
		"#df4f46"
	) +
	p(
		"M7.500 -21.600C12 -20.500 13.800 -16.500 13 -11C12 -3 6 1 0 -1Q9 -5 9.500 -13Q9.500 -18.500 7.500 -21.600Z",
		"#b93731"
	) +
	oval(0, -19.7, 4, 1.3, "#a52f2a") +
	line("M0 -19Q0 -26 3 -28", "#6b4a35", 2) +
	at(2, -24, leaf("#7dab62"), 0.6, 70) +
	line("M-9.500 -11Q-9.800 -16 -6.500 -18", "#fff9", 2);
const alarm = () =>
	line("M-7 -3L-10 0M7 -3L10 0", "#8a94a8", 2.4) +
	dot(-7, -23, 4, "#d9694f") +
	dot(7, -23, 4, "#d9694f") +
	dot(0, -12, 11.5, "#d9694f") +
	p("M7 -21A11.500 11.500 0 1 1 -9 -5A13 13 0 0 0 7 -21Z", "#0000001f") +
	dot(0, -12, 8.5, "#fffaf0") +
	line("M0 -19V-18.500M7 -12H6.500M0 -5V-5.500M-7 -12H-6.500", "#8a94a8", 1) +
	line("M0 -12V-17", "#3b4256", 1.5) +
	line("M0 -12L4 -10", "#3b4256", 1.5) +
	`<g class="a-tick" style="transform-origin:0 -12px">${line("M0 -12V-19", "#d9463e", 0.9)}</g>`;
const easel = () =>
	line("M-18 0L-9 -52M18 0L9 -52", "#b08d6c", 3) +
	box(-29, -50, 58, 36, "#b08d6c", 2) +
	box(-26, -47, 52, 30, "#4d6b5c", 1) +
	line(
		"M-20 -28L-15 -40L-10 -28M-18 -32H-12M-3 -40V-28M-3 -40H1A3 3 0 0 1 1 -34H-3H2A3 3 0 0 1 2 -28H-3M20 -38A6 6 0 1 0 20 -30",
		"#f5f3ea",
		1.5
	) +
	box(-31, -14, 62, 3, "#94735a", 1);
const lunchbox = () =>
	line("M-8 -26Q0 -36 8 -26", "#a94c3d", 3) +
	box(-20, -26, 40, 26, "#ef7f5a", 5) +
	p("M13 -26H15Q20 -26 20 -21V-5Q20 0 15 0H10Q14 -2 14 -8Z", "#0000001a") +
	line("M-16.500 -18V-21Q-16 -23 -13 -23", "#fff7", 1.6) +
	box(-20, -16, 40, 3, "#d9694f") +
	box(-3, -18, 6, 7, "#f3cf6a", 1.5);
const ruler = () =>
	box(-32, -7, 64, 7, "#f0cf7a", 1) +
	range(15, (i) =>
		line(`M${-28 + i * 4} -7V${i % 2 ? -5 : -3.5}`, "#a98a3c", 0.8)
	);

const clip = () =>
	line("M-4 -8V8A4 4 0 0 0 4 8V-10A3 3 0 0 0 -2 -10V6", "#7d879c", 2) +
	line("M-4.300 -8V8M-2.300 -10V5.500M3.700 -9.500V8", "#c3cad6", 0.7);
const tape = (c: string) =>
	p(
		"M-19 -6L-17 -3L-19 0L-17 3L-19 6H19L17 3L19 0L17 -3L19 -6Z",
		c,
		'opacity=".8"'
	) + range(5, (i) => box(-14 + i * 6.5, -6, 2.5, 12, "#fff6"));
const crayon = (c: string, d: string) =>
	p("M8 -3L14 -1.300Q15.300 0 14 1.300L8 3Z", d) +
	p("M8 -3L14 -1.300Q14.700 -0.700 14.600 0L8 -0.500Z", "#fff4") +
	box(-14, -4, 23, 8, c, 1.5) +
	box(-14, 1.4, 23, 2.6, "#0000001f", 1.3) +
	box(-10.5, -4, 1.6, 8, d) +
	box(4, -4, 1.6, 8, d) +
	line("M-5.500 0Q-4 -2 -2.500 0T0.500 0", d, 1) +
	line("M-12 -2.500H-6", "#fff6", 1);

/** Sketched on the page, in a 24px square each. */
const DOODLES = [
	"M4 16L12 2L20 16M7.500 11H16.500",
	"M12 20C-4 8 6 -1 12 6C18 -1 28 8 12 20Z",
	"M8 2V22M16 2V22M1 8.500H23M1 15.500H23",
	"M12 1L15 9H23L16.500 14L19 22L12 17L5 22L7.500 14L1 9H9Z",
	"M2 12Q2 3 11 3Q20 3 20 12Q20 19 13 19Q7 19 7 13Q7 8 12 8Q16 8 15 13",
	"M4 12H20M12 4V20",
	"M5.500 5.500L18.500 18.500M18.500 5.500L5.500 18.500",
	"M4 12H20M12 5V5.500M12 18.500V19",
	// A pencil: its outline, where it's sharpened, its lead and its eraser.
	"M3 21L5.300 14.100L17 2.500C18.600 0.900 23.100 5.400 21.500 7L9.900 18.700ZM5.300 14.100L9.900 18.700M3.800 18.600L5.400 20.200M13.800 5.700L18.300 10.200",
	"M2 12A10 10 0 1 0 22 12A10 10 0 1 0 2 12M8 9V10M16 9V10M7 15Q12 20 17 15",
];

export default {
	strip: (w) =>
		svg(
			w,
			60,
			range(Math.ceil(w / 30), (i) =>
				at(
					15 + i * 30,
					0,
					dot(
						0,
						15,
						4.5,
						"color-mix(in oklab, var(--color-ink) 22%, var(--color-page))"
					) +
						line(
							"M-1 15C-9 11 -8 -3 -2 -8M2 15C-5 11 -4 -3 2 -8",
							"#8a94a8",
							1.9
						)
				)
			)
		),
	symbol: () =>
		svg(
			130,
			76,
			line(
				"M2 68Q34 76 46 54T34 38Q24 54 66 44",
				"#8a94a8",
				1.5,
				'stroke-dasharray="4 5"'
			) +
				at(
					94,
					34,
					anim(
						"bob",
						p("M-26 8L30 -22L-10 14Z", "#fff", 'stroke="#aab4c6"') +
							p(
								"M-10 14L30 -22L4 22Z",
								"#edf1f8",
								'stroke="#aab4c6"'
							) +
							p(
								"M-10 14L-8 26L-2 18Z",
								"#cdd6e4",
								'stroke="#aab4c6"'
							)
					)
				)
		),
	footer: (w) =>
		svg(
			w,
			110,
			at(
				w / 2,
				106,
				box(-90, -14, 104, 14, "#4a7fb5", 2) +
					box(-82, -10, 92, 6, "#f5f0e2") +
					box(-80, -28, 92, 14, "#d9694f", 2) +
					box(-80, -24, 84, 6, "#f5f0e2") +
					box(-86, -40, 88, 12, "#5f9a72", 2) +
					box(-78, -37, 80, 6, "#f5f0e2") +
					at(-42, -40, apple()) +
					(
						[
							["#f0b93f", -8, 46],
							["#58a6a0", 4, 38],
							["#ef7f5a", 15, 6],
						] as const
					)
						.map(([c, a], i) =>
							at(
								52 + i * 7,
								-22,
								`<g class="a-fidget" style="animation-delay:${-i * 2.3}s">` +
									box(-3, -38, 6, 38, c) +
									p("M-3 -38L0 -47L3 -38Z", "#f2d9b3") +
									p("M-1 -44L0 -47L1 -44Z", "#444") +
									"</g>",
								1,
								a
							)
						)
						.join("") +
					box(42, -32, 34, 32, "#8a94a8", 3) +
					box(42, -26, 34, 4, "#fff5")
			) +
				(
					[
						[-138, backpack, 1.1],
						[128, globe, 1.15],
						[-222, easel, 1.15],
						[215, lunchbox, 1],
						[
							300,
							() =>
								box(-28, -9, 56, 9, "#e0a63a", 2) +
								box(-24, -7, 50, 4, "#f5f0e2") +
								box(-24, -18, 50, 9, "#7d6bb0", 2) +
								box(-22, -16, 44, 4, "#f5f0e2") +
								at(0, -18, alarm()),
							1.05,
						],
						[-322, ruler, 1],
						[-312, () => at(0, -7, apple(), 0.9), 1],
						[392, ruler, 0.9],
						[-420, globe, 0.95],
						[474, backpack, 0.95],
						[-505, lunchbox, 0.95],
						[560, easel, 1],
						[-590, alarm, 1.15],
					] as const
				)
					.filter(([x]) => Math.abs(x) < w / 2 - 18)
					.map(([x, thing, size]) =>
						at(w / 2 + x, 106, thing(), size)
					)
					.join("") +
				line(`M0 107H${w}`, mist, 2)
		),
	cards: {
		0: corner("left:50%;top:0", at(0, 0, tape("#f3cf6a"), 1, -3)),
		2: corner("right:34px;top:2px", clip()),
		4: corner("left:50%;top:0", at(0, 0, tape("#9cc7e4"), 1, 3)),
		7: corner("left:30px;top:2px", clip()),
		9: corner("left:52%;top:0", at(0, 0, tape("#f0a8a0"), 1, -2)),
		11: corner("left:50%;top:0", at(0, 0, tape("#a9d3a4"), 1, 2)),
		14: corner("right:34px;top:2px", clip()),
		16: corner("left:48%;top:0", at(0, 0, tape("#f3cf6a"), 1, 3)),
		5: perch(72, at(0, 0, apple(), 0.75)),
		12: corner(
			"right:20px;bottom:0",
			at(0, 0, crayon("#5f9a72", "#4c855f"), 1, -14) +
				at(-22, 3, crayon("#ef7f5a", "#d9694f"), 0.9, 8)
		),
	},
	particles: () => ({
		kind: "doodle",
		n: 7,
		shapes: DOODLES,
		colors: ["#5b7fc0", "#6a7284", "#c0687c"],
	}),
} satisfies Month;
