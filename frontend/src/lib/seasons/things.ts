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
	) + dot(0, 0, 2.6, mid);
export const leaf = (c: string) =>
	p("M0 0C-6 -4 -5 -12 0 -17C5 -12 6 -4 0 0Z", c) +
	line("M0 3V-12", "#0003", 1);
export const pine = (c: string, snow = false) =>
	box(-2, -6, 4, 6, "#7a5a45") +
	range(3, (i) =>
		p(
			`M${-15 + i * 3} ${-5 - i * 10}L0 ${-24 - i * 10}L${15 - i * 3} ${-5 - i * 10}Z`,
			c
		)
	) +
	(snow ? p("M-5 -36L0 -44L5 -36Q2 -34 0 -36Q-2 -34 -5 -36Z", "#fff") : "");
export const grass = (c: string, n = 3) =>
	range(n, (i) =>
		line(
			`M${(i - (n - 1) / 2) * 2.5} 1Q${(i - (n - 1) / 2) * 3} -6 ${(i - (n - 1) / 2) * 6} ${-9 - (i % 2) * 5}`,
			c,
			2
		)
	);
