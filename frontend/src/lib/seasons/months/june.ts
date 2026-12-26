// School's out: dappled shade, fizzing lemonade, soap bubbles on the breeze, butterflies on the cards and ants at the picnic.
import {
	anim,
	at,
	box,
	dice,
	dot,
	line,
	oval,
	p,
	range,
	svg,
	type Month,
} from "../draw.ts";

export default {
	stripHeight: 380,
	strip: () => {
		const roll = dice(33);
		const clump = () =>
			svg(
				460,
				380,
				`<g opacity=".17">${range(16, () => {
					const x = roll() * 420,
						y = roll() * roll() * 260;
					return oval(
						x,
						y - 20,
						17,
						8,
						"var(--shade-leaf)",
						`transform="rotate(${roll() * 180} ${x} ${y})"`
					);
				})}</g>`
			);
		const side = [0, 1, 2]
			.map(
				(k) =>
					`<div class="a-rustle" style="animation-duration:${4.3 + k * 1.1}s,${3.1 + k * 0.9}s;animation-delay:${-k * 2.3}s">${clump()}</div>`
			)
			.join("");
		return `<div class="shade">${side}</div><div class="shade" style="left:auto;right:0;transform:scaleX(-1)">${side}</div>${svg(1, 1, "")}`;
	},
	symbol: () =>
		svg(
			80,
			86,
			line("M46 34L58 4L68 1", "#ef7f7a", 3.5) +
				p(
					"M18 22H62L57 82Q56.500 85 53 85H27Q23.500 85 23 82Z",
					"#eaf5f8",
					'opacity=".75" stroke="#b9d3dc"'
				) +
				p(
					"M20 36H60.500L56.500 80Q56 82 53 82H27Q24 82 23.700 80Z",
					"#f9dd6b"
				) +
				anim(
					"bob",
					box(
						28,
						40,
						12,
						12,
						"#fff",
						2,
						'opacity=".55" transform="rotate(-12 34 46)"'
					)
				) +
				anim(
					"bob",
					box(
						40,
						52,
						12,
						12,
						"#fff",
						2,
						'opacity=".5" transform="rotate(16 46 58)"'
					),
					1.5
				) +
				[30, 37, 45, 52]
					.map(
						(x, k) =>
							`<g class="a-fizz" style="animation-delay:${-k * 0.7}s">${dot(x, 76, 1.5, "#fff")}</g>`
					)
					.join("") +
				at(
					18,
					24,
					dot(0, 0, 12, "#f5cb3d") +
						dot(0, 0, 9.5, "#fff6c9") +
						range(6, (i) =>
							p(
								"M0 -1L-3 -8.500Q0 -10 3 -8.500Z",
								"#f8dc62",
								`transform="rotate(${i * 60})"`
							)
						)
				)
		),
	footer: (w) =>
		svg(
			w,
			110,
			`<defs><pattern id="gingham" width="28" height="28" patternUnits="userSpaceOnUse">${box(0, 0, 28, 28, "#fff") + box(0, 0, 14, 28, "#e4574f", 0, 'opacity=".5"') + box(0, 0, 28, 14, "#e4574f", 0, 'opacity=".5"')}</pattern></defs>` +
				box(0, 82, w, 28, "url(#gingham)") +
				anim(
					"march",
					range(Math.ceil(w / 80) + 4, (i) =>
						at(
							-250 + i * 80,
							78,
							dot(-5, 0, 2.6, "var(--ant)") +
								dot(0, -0.5, 1.9, "var(--ant)") +
								dot(4.5, -1, 2.2, "var(--ant)") +
								line(
									"M-3 1L-5 4M0 1V4M3 1L5 4M6 -2L9 -5",
									"var(--ant)",
									0.9
								) +
								(i % 3 === 1
									? at(
											0,
											-5,
											p("M-5 0L5 0L0 -8Z", "#e4574f") +
												line("M-5 0H5", "#6fa35a", 2)
										)
									: "")
						)
					)
				)
		),
} satisfies Month;
