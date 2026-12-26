// What more than one month has, each drawn around or standing on 0,0.
import { box, dot, line, oval, p, range } from "./draw.ts";

export const heart = (c: string, d: string) =>
	p(
		"M0 6C-9 -1 -8 -8 -4 -8C-1.500 -8 0 -6 0 -4.500C0 -6 1.500 -8 4 -8C8 -8 9 -1 0 6Z",
		c
	) + p("M0 6C9 -1 8 -8 4 -8C1.500 -8 0 -6 0 -4.500Z", d);
export const flower = (c: string, mid = "#f6c343", n = 5) =>
	range(n, (i) =>
		oval(0, -4.6, 3.1, 4.4, c, `transform="rotate(${(i * 360) / n})"`)
	) +
	range(n, (i) =>
		line(
			"M0 -2V-5",
			"#0000001f",
			0.8,
			`transform="rotate(${(i * 360) / n})"`
		)
	) +
	dot(0, 0, 2.6, mid) +
	dot(-0.6, -0.7, 1.1, "#fff6");
export const leaf = (c: string) =>
	p("M0 0C-6 -4 -5 -12 0 -17C5 -12 6 -4 0 0Z", c) +
	p("M0 0C6 -4 5 -12 0 -17Z", "#0000001a") +
	line("M0 2V-12", "#0003", 0.9);
export const pine = (c: string, snow = false) =>
	box(-2, -6, 4, 6, "#7a5a45") +
	range(3, (i) => {
		const [half, y] = [15 - i * 3, -5 - i * 10];
		return (
			p(
				`M${-half} ${y}L0 ${y - 19}L${half} ${y}Q${half * 0.75} ${y + 2.5} ${half * 0.5} ${y}Q${half * 0.25} ${y + 2.5} 0 ${y}Q${-half * 0.25} ${y + 2.5} ${-half * 0.5} ${y}Q${-half * 0.75} ${y + 2.5} ${-half} ${y}Z`,
				c
			) +
			p(
				`M0 ${y - 19}L${half} ${y}Q${half * 0.75} ${y + 2.5} ${half * 0.5} ${y}Q${half * 0.4} ${y + 1.5} ${half * 0.25} ${y + 1}Z`,
				"#0000001c"
			) +
			(snow && i < 2
				? line(
						`M${-half + 2.8} ${y - 1.2}L${-half * 0.56} ${y - 6}`,
						"#fff",
						1.8
					)
				: "")
		);
	}) +
	(snow
		? p(
				"M-5.5 -35L0 -44L5.5 -35Q3.5 -32.5 2 -35Q0 -32 -2 -35Q-3.5 -32.5 -5.5 -35Z",
				"#fff"
			)
		: "");
/** A blade of grass, or a long leaf, from `x` on the ground to its tip. */
export const blade = (
	x: number,
	tipX: number,
	tipY: number,
	c: string,
	wide = 1.5
) =>
	p(
		`M${x - wide} 1Q${x * 1.15 - wide} ${tipY * 0.6} ${tipX} ${tipY}Q${x * 1.15 + wide * 1.5} ${tipY * 0.45} ${x + wide} 1Z`,
		c
	);
export const grass = (c: string, n = 3) =>
	range(n, (i) => {
		const x = i - (n - 1) / 2;
		return blade(x * 2.3, x * 5.5, -10 - (i % 2) * 5 + Math.abs(x), c);
	});
export const eye = (x: number, y: number, r = 1.4) => dot(x, y, r, "#2f2620");
export const blush = (x: number, y: number, r = 1.7) =>
	oval(x, y, r, r * 0.65, "#ef7f7a80");
