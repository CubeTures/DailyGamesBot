// Christmas: twinkling lights, a wriggling present, paper snowflakes, stockings and candy canes, and Santa popping out of the village chimneys.
import {
	anim,
	at,
	box,
	dot,
	ground,
	line,
	mist,
	p,
	strew,
	svg,
	swags,
	type Month,
} from "../draw.ts";
import { pine } from "../things.ts";

const santa = () =>
	p("M-7 6V-3Q-7 -8 0 -8Q7 -8 7 -3V6Z", "#d64b45") +
	dot(0, -11, 5, "#f0c9a8") +
	p(
		"M-5.500 -11Q-6 -3 0 -2.500Q6 -3 5.500 -11Q3 -8.500 0 -8.500Q-3 -8.500 -5.500 -11Z",
		"#fff"
	) +
	dot(-1.8, -12, 0.8, "#333") +
	dot(1.8, -12, 0.8, "#333") +
	dot(0, -10, 1, "#e08a7a") +
	p("M-5 -14Q-3 -22 5 -21Q9 -20 9 -16L5 -14Z", "#d64b45") +
	line("M-5 -14H5", "#fff", 2.6) +
	dot(9, -15.5, 1.9, "#fff") +
	`<g class="a-greet" style="transform-origin:-6px -3px">${line("M-6 -3L-10 -9", "#d64b45", 3) + dot(-10.5, -10, 1.9, "#fff")}</g>`;

export default {
	strip: (w) =>
		swags(w, 250, 10, 6, "#5d7a6d", (i) => {
			const c = ["#e2554c", "#f3b83f", "#4c9f70", "#5b93d6"][i % 4]!;
			return (
				box(-2.5, 0, 5, 5, "#4d6459", 1) +
				`<g class="a-twinkle" style="animation-delay:${-(i % 4) * 0.75}s">${dot(0, 11, 12, c, 'opacity=".2"') + p("M-4 5Q-6 13 0 18Q6 13 4 5Z", c)}</g>`
			);
		}),
	symbol: () =>
		svg(
			86,
			84,
			box(14, 36, 58, 46, "#3f8058", 3) +
				box(37, 36, 12, 46, "#e2554c") +
				`<g class="a-lid" style="transform-origin:12px 40px">${box(9, 26, 68, 14, "#4d9468", 3) + box(37, 26, 12, 14, "#e2554c") + p("M43 26C30 27 18 20 23 12C28 5 40 14 43 26C46 14 58 5 63 12C68 20 56 27 43 26Z", "#e2554c") + p("M43 26C36 23 28 19 30 15C33 12 40 18 43 26C46 18 53 12 56 15C58 19 50 23 43 26Z", "#b8423a") + box(38, 21, 10, 8, "#ef7268", 3)}</g>` +
				[
					[4, 18, 0] as const,
					[80, 30, 1.2] as const,
					[72, 4, 2.2] as const,
				]
					.map(([x, y, d]) =>
						at(
							x,
							y,
							anim(
								"twinkle",
								p(
									"M0 -6L1.500 -1.500L6 0L1.500 1.500L0 6L-1.500 1.500L-6 0L-1.500 -1.500Z",
									"#e5ae45"
								),
								d
							)
						)
					)
					.join("")
		),
	footer: (w) => {
		// Santa is in one chimney at a time, going round them in strides.
		const homes = Math.ceil((Math.ceil(w / 96) * 2) / 3),
			stride = [7, 5, 3].find((s) => homes % s) ?? 1;
		return ground(
			w,
			14,
			"var(--snow)",
			strew(w, 96, 19, (x, i, r) => {
				const h = 26 + r * 20,
					c = ["#a8584c", "#5f7f94", "#c08a55", "#6d8a78"][i % 4]!;
				return i % 3 === 2
					? at(x + 24, 103, pine("#3f8058", true), 1.2 + r * 0.3)
					: at(
							x,
							102,
							[0, 1]
								.map(
									(k) =>
										`<g class="a-smoke" style="animation-delay:${-r * 4 - k * 2.5}s">${dot(36, -h - 28, 4, mist)}</g>`
								)
								.join("") +
								`<g transform="translate(36 ${-h - 23})"><g data-clip="-20 -40 20 0"><g class="a-pop" style="animation-delay:${((((i - Math.floor(i / 3)) * stride) % homes) * 60) / homes - 58}s">${santa()}</g></g></g>` +
								box(30, -h - 24, 12, 18, "#7a5a50") +
								box(29, -h - 25, 14, 3, "#8f6c60", 1) +
								box(0, -h, 46, h + 4, c) +
								p(
									`M-6 ${-h + 1}L23 ${-h - 23}L52 ${-h + 1}Z`,
									"var(--snow)",
									'stroke="var(--snow-edge)"'
								) +
								[8, 28]
									.map(
										(wx, k) =>
											`<g class="a-twinkle" style="animation-duration:${6 + k * 3 + r * 4}s">${box(wx, -h + 8, 10, 11, "#fbd673", 1)}</g>`
									)
									.join("") +
								line(
									`M13 ${-h + 8}V${-h + 19}M33 ${-h + 8}V${-h + 19}`,
									c,
									1.2
								)
						);
			})
		);
	},
} satisfies Month;
