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
	perch,
	range,
	strew,
	svg,
	type Month,
} from "../draw.ts";

const pumpkin = () =>
	oval(-7.5, -8, 5, 7, "#d96f1d") +
	oval(7.5, -8, 5, 7, "#c9621a") +
	oval(-4.3, -8, 5.2, 8.3, "#ea8a32") +
	oval(4.3, -8, 5.2, 8.3, "#dd7826") +
	oval(0, -8, 4.4, 8.7, "#f29d48") +
	line("M-8.500 -11.500Q-7.800 -13.500 -6 -14.300", "#ffd9a8", 1.2) +
	p(
		"M-3.500 -15.300Q-1.500 -16.500 -1.500 -20L1.800 -21.500Q1 -17 3.500 -15.300Q0 -13.800 -3.500 -15.300Z",
		"#64803c"
	) +
	line("M2 -17.500Q6 -21 8 -18.500Q9 -16 6.700 -16.300", "#7d9a4c", 0.9);
/** Its wings beat a little, about its middle. */
const bat = (c: string, wing = c) =>
	`<g class="a-beat">${[-1, 1]
		.map(
			(s) =>
				`<g transform="scale(${s} 1)">${
					p(
						"M1 -2C4 -7.500 11 -9 17.500 -6C14 -4 13 -1.500 12.700 2C10 0 7.500 0.500 5.700 3.200C4 1.700 2 2 0 4Z",
						wing
					) +
					line(
						"M2.500 -2.500Q7 -6 12 -6M8.500 -5.500L7 0.600M12 -6L11.700 0",
						"#ffffff24",
						0.6
					)
				}</g>`
		)
		.join("")}</g>` +
	p("M-3 -6.800L-2.700 -3Q-3 3 0 6Q3 3 2.700 -3L3 -6.800L1 -5.200H-1Z", c) +
	dot(-1.1, -2.6, 0.65, "#ffe27a") +
	dot(1.1, -2.6, 0.65, "#ffe27a");
/** The same, as one shape: it's drawn too small for more. */
const farBat = (c: string) =>
	p(
		"M0 -3L-2 -6L-3 -2C-6 -7 -12 -8 -17 -5C-13 -4 -12 -1 -12 2C-9 0 -7 0 -5 3C-3 2 -1 3 0 6C1 3 3 2 5 3C7 0 9 0 12 2C12 -1 13 -4 17 -5C12 -8 6 -7 3 -2L2 -6Z",
		c
	);
const lantern = () => {
	const face =
		"M-7.200 -10.200L-4.300 -14L-1.700 -10.200Q-4.500 -9 -7.200 -10.200ZM7.200 -10.200L4.300 -14L1.700 -10.200Q4.500 -9 7.200 -10.200ZM-1 -7.500L0 -9.200L1 -7.500ZM-8 -7Q-5.500 -5.500 -4.200 -5.300L-3.500 -3.700L-2.300 -5Q0 -4.700 2.300 -5L3.500 -3.700L4.200 -5.300Q5.500 -5.500 8 -7Q6 -1.500 2 -1.300L1.300 -2.600L0.500 -1.200Q-5.500 -1 -8 -7Z";
	return (
		pumpkin() +
		p(face, "#7a3d12", 'transform="translate(0 -.5)"') +
		`<g class="a-twinkle">${p(face, "#ffe27a")}</g>`
	);
};
const ghost = () =>
	p(
		"M-15 30V-6C-15 -28 15 -28 15 -6V30Q11 24 7.500 30Q4 24 0 30Q-4 24 -7.500 30Q-11 24 -15 30Z",
		"#fbf8ff",
		'stroke="#d5cbe2"'
	) +
	p(
		"M6 -21.300C12 -19 15 -14 15 -6V30Q11 24 7.500 30Q10 10 9.500 -4Q9.500 -15 6 -21.300Z",
		"#e6ddf2"
	) +
	line("M-10.500 -7Q-10.500 -15 -5 -18.500", "#fff", 2) +
	oval(-5, -9, 2.3, 3.3, "#4a3a5e") +
	oval(5, -9, 2.3, 3.3, "#4a3a5e") +
	p(
		"M-3 -2.500Q0 -1.300 3 -2.500Q3 2.500 0 2.500Q-3 2.500 -3 -2.500Z",
		"#4a3a5e"
	) +
	oval(0, 1.3, 1.5, 1, "#e58aa8") +
	oval(-9.5, -3.7, 2.2, 1.4, "#f6bccd") +
	oval(9.5, -3.7, 2.2, 1.4, "#f0b0c4") +
	p(
		"M-14.500 4Q-20 2 -20.500 -2Q-17.500 -4 -14 0Z",
		"#fbf8ff",
		'stroke="#d5cbe2"'
	) +
	p(
		"M14.500 4Q20 2 20.500 -2Q17.500 -4 14 0Z",
		"#ebe3f5",
		'stroke="#d5cbe2"'
	);
/** Half a web, hung from the top edge. */
const cobweb = (size: number) => {
	const at = (deg: number, r: number) =>
		`${(Math.cos((deg * Math.PI) / 180) * r).toFixed(1)} ${(Math.sin((deg * Math.PI) / 180) * r).toFixed(1)}`;
	const spokes = [0, 30, 60, 90, 120, 150, 180],
		long = [1.7, 1.25, 0.95, 0.85, 0.95, 1.25, 1.7].map((s) => s * size);
	return line(
		spokes.map((a, k) => `M0 0L${at(a, long[k]!)}`).join("") +
			[0.35, 0.6, 0.85]
				.map(
					(share) =>
						`M${at(0, long[0]! * share)}` +
						range(6, (k) => {
							const r =
								((long[k]! + long[k + 1]!) / 2) * share * 0.82;
							return `Q${at(spokes[k]! + 15, r)} ${at(spokes[k + 1]!, long[k + 1]! * share)}`;
						})
				)
				.join(""),
		mist,
		0.9
	);
};

/** The two neighbors of `spots` furthest apart, `width` px being taken at each. */
const widestGap = (spots: number[], width = 0): [number, number] => {
	let gap: [number, number] = [0, 0];
	for (const [i, spot] of spots.slice(0, -1).entries()) {
		const next = spots[i + 1]!;
		if (next - spot - width > gap[1] - gap[0]) gap = [spot + width, next];
	}
	return gap;
};

/** A web filling a card's corner, clipped to its curve. `turn` is 0 for the top left, then on round. */
const webbed = (turn: number, spider = "") => {
	const angles = [0, 17, 34, 56, 73, 90].map((a) => (a * Math.PI) / 180),
		long = [66, 57, 49, 49, 57, 66],
		c = "var(--web)";
	const on = (k: number, r: number) =>
		[Math.cos(angles[k]!) * r, Math.sin(angles[k]!) * r].map((v) =>
			v.toFixed(1)
		);
	const rings = [0.24, 0.42, 0.62, 0.84].map(
		(share) =>
			"M" +
			on(0, long[0]! * share) +
			range(5, (k) => {
				const mid = (angles[k]! + angles[k + 1]!) / 2,
					r = ((long[k]! + long[k + 1]!) / 2) * share * 0.86;
				return `Q${(Math.cos(mid) * r).toFixed(1)},${(Math.sin(mid) * r).toFixed(1)} ${on(k + 1, long[k + 1]! * share)}`;
			})
	);
	return {
		where: `${["left:-1px;top", "right:-1px;top", "right:-1px;bottom", "left:-1px;bottom"][turn]}:-1px;z-index:0`,
		art: `<div style="width:68px;height:68px;overflow:hidden;border-radius:16px 0 0 0;transform:rotate(${turn * 90}deg)">${svg(
			68,
			68,
			p(
				`M0 0H${long[0]! * 0.84}Q36 14 ${on(2, 41)}L${on(3, 41)}Q14 36 0 ${long[0]! * 0.84}Z`,
				c,
				'opacity=".13"'
			) +
				line(
					range(6, (k) => `M0 0L${on(k, long[k]!)}`),
					c,
					1
				) +
				line(rings.join(""), c, 0.9)
		)}</div>${spider}`,
	};
};
const candyCorn = () =>
	p(
		"M-8 0Q-9.500 -3 -7.600 -6.500Q0 -5 7.600 -6.500Q9.500 -3 8 0Q0 2.500 -8 0Z",
		"#f5c84b"
	) +
	p(
		"M-7.600 -6.500L-4 -13.300Q0 -12.300 4 -13.300L7.600 -6.500Q0 -5 -7.600 -6.500Z",
		"#f0903c"
	) +
	p(
		"M-4 -13.300Q-1.800 -19.300 0 -19.300Q1.800 -19.300 4 -13.300Q0 -12.300 -4 -13.300Z",
		"#fff8ec",
		'stroke="#e6d6c2" stroke-width=".6"'
	) +
	p(
		"M1 -19Q2.500 -17.500 4 -13.300L7.600 -6.500Q9.500 -3 8 0Q5.500 1 3 1.100Q6 -7 1 -19Z",
		"#0000001a"
	) +
	line("M-5.700 -5L-3 -11", "#fff9", 1.3);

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
						? cobweb(24 + r * 9)
						: `<g class="a-hang" style="animation-duration:${5 + ((i * 7) % 5)}s;animation-delay:${-r * 9}s">` +
								(p(
									"M-7 0H7L9 13Q6 22 0 23Q-6 22 -9 13Z",
									"#5d4a75"
								) +
									p(
										"M0 3Q-7 9 -9 13Q-6 22 -1 21ZM0 3Q7 9 9 13Q6 22 1 21Z",
										"#4a3a5e"
									) +
									line(
										"M-1.500 1.500V-1M1.500 1.500V-1",
										"#4a3a5e",
										1.3
									) +
									dot(0, 22, 5.5, "#6b5785") +
									// Its face is upside down too, chin up.
									oval(0, 19.3, 2.7, 1.8, "#8773a3") +
									line(
										"M-1.200 18.900Q0 17.900 1.200 18.900",
										"#3a2c4a",
										0.6
									) +
									dot(0, 20.3, 0.8, "#3a2c4a") +
									p(
										"M-5 24L-5 31L-1 27ZM5 24L5 31L1 27Z",
										"#6b5785"
									) +
									`<g class="a-blink" style="animation-delay:${-r * 6}s">${dot(-2.2, 23, 1.4, "#ffe27a") + dot(2.2, 23, 1.4, "#ffe27a")}</g>`) +
								"</g>",
					0.9 + r * 0.25
				)
			)
		),
	symbol: () =>
		svg(
			110,
			88,
			dot(64, 42, 33, "#f8e3ad") +
				p(
					"M80 13A33 33 0 1 1 39 63.500A38 38 0 0 0 80 13Z",
					"#eed08a"
				) +
				(
					[
						[52, 32, 6],
						[72, 55, 8],
						[75, 27, 3.5],
						[56, 64, 3],
						[86, 41, 2.6],
						[45, 45, 2.4],
					] as const
				)
					.map(
						([x, y, r]) =>
							dot(x, y, r, "#e6c67c") +
							dot(x + r * 0.14, y + r * 0.16, r * 0.82, "#efd595")
					)
					.join("") +
				at(
					40,
					56,
					`<g class="a-bob" style="animation-duration:4.300s">${bat("#4a3a5e", "#58476f")}</g>`,
					1.35,
					-8
				) +
				at(
					86,
					24,
					`<g class="a-bob" style="animation-duration:3.100s;animation-delay:-2s">${bat("#5d4a75", "#6e5a88")}</g>`,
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
				at(x + 40, 99, lantern(), 1.5 + r * 0.9) +
				at(x + 77, 101, pumpkin(), 0.9 + r * 0.3)
			);
		});
		const fence = strew(w, 26, 8, (x, i, r) => {
			posts.push(x);
			return at(
				x,
				104,
				p("M-5 0V-34L0 -41L5 -34V0Z", i % 2 ? "#8a7480" : "#7d6974") +
					p("M2 0V-38.200L5 -34V0Z", "#0000001c") +
					line("M-2 -30V-22M-1.500 -14V-9", "#0002", 0.8),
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
				box(0, 83.5, w, 1.5, "#0002") +
				pumpkins
		);
	},
	cards: {
		0: webbed(1),
		3: perch(80, pumpkin()),
		5: webbed(
			1,
			`<div style="position:absolute;right:10px;top:38px">${svg(1, 1, `<g class="a-dangle">${line("M0 -10V28", "var(--web)", 0.9) + at(0, 32, line("M-3 0L-8 -4M-3 1L-9 2M-3 2L-7 7M3 0L8 -4M3 1L9 2M3 2L7 7", "#5d4a75", 1.2) + dot(0, 0, 4.3, "#5d4a75") + line("M-2.300 -2.300Q-1.300 -3.300 0 -3.200", "#fff6", 0.9) + dot(-1.5, 0.8, 1.2, "#fff") + dot(1.5, 0.8, 1.2, "#fff") + dot(-1.4, 1.1, 0.6, "#2f2620") + dot(1.6, 1.1, 0.6, "#2f2620"), 0.85)}</g>`)}</div>`
		),
		7: perch(24, at(0, 0, pumpkin(), 0.9) + at(19, 0, pumpkin(), 0.6)),
		9: webbed(3),
		14: perch(70, at(0, 0, pumpkin(), 0.95)),
		16: webbed(1),
		2: perch(28, at(0, -13, ghost(), 0.45)),
		11: perch(74, at(0, 0, candyCorn()) + at(16, 0, candyCorn(), 0.8, 10)),
		12: perch(66, at(0, 0, candyCorn(), 1, -6)),
	},
	particles: (dark) => ({
		kind: "bat",
		n: 11,
		sprite: svg(40, 20, at(20, 10, farBat(dark ? "#8d77ad" : "#5f4b7a"))),
	}),
} satisfies Month;
