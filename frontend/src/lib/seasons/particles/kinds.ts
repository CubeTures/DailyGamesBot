// Each kind of particle in tsParticles' terms: how many, how they move, and which
// drawing of shapes.ts they have. Those that appear in place come from clearings.ts.
import type { ISourceOptions } from "@tsparticles/engine";
import { dot, line, svg } from "../draw.ts";
import type { Appearing } from "./clearings.ts";
import type { Particles } from "./spec.ts";

type Options = NonNullable<ISourceOptions["particles"]>;

export interface Kind {
	particles: Options;
	appearing?: Appearing;
}

const between = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T>(from: T[]) => from[Math.floor(Math.random() * from.length)]!;

// The engine moves things by half their speed 60 times a second.
const speed = (perSecond: number) => perSecond / 30;
/** Things further off are smaller, fainter and slower. */
const depth = {
	zIndex: {
		value: { min: 0, max: 60 },
		sizeRate: 0.6,
		opacityRate: 0.7,
		velocityRate: 1,
	},
};
/** Swings about `px` to either side, a little faster or slower than others. */
const sway = (px: number) => ({
	wobble: {
		enable: true,
		distance: px / 7.2,
		speed: { angle: { min: 2.2, max: 3.8 }, move: 10 },
	},
});
const sprites = (drawings: string[], more: object = {}): Options => {
	// They're all as big within a month.
	const [, width] = /width="([\d.]+)"/.exec(drawings[0]!)!;
	return {
		shape: {
			type: "sprite",
			options: { sprite: drawings.map((drawing) => ({ svg: drawing })) },
		},
		size: { value: (Number(width) / 2) * 1.15 },
		...more,
	};
};
/** Stays where it's put until its drawing says it's over. */
const placed = { outModes: "none" as const, straight: true };

export function kindOf(spec: Particles): Kind {
	switch (spec.kind) {
		case "drift": {
			const { spin, flutter } = spec;
			return {
				particles: {
					...sprites(spec.sprites),
					...depth,
					...sway(spec.sway),
					opacity: { value: 0.95 },
					move: {
						enable: true,
						straight: true,
						direction: spec.speed < 0 ? "top" : "bottom",
						speed: speed(Math.abs(spec.speed) * 1.35),
						outModes: "out",
					},
					rotate: {
						value: { min: 0, max: 360 },
						direction: "random",
						animation: {
							enable: !!spin,
							sync: true,
							speed: { min: 0, max: (spin ?? 0) * 6 },
						},
					},
					roll: {
						enable: !!flutter,
						mode: "horizontal",
						speed: { min: 6, max: 10.5 },
					},
				},
			};
		}
		case "rain": {
			const drop = svg(
				24,
				24,
				line("M13.300 2L10.700 22", "#6f9cc0", 1.5)
			);
			return {
				particles: {
					...sprites([drop]),
					...depth,
					opacity: { value: 0.6 },
					move: {
						enable: true,
						straight: true,
						direction: 97.4,
						speed: speed(620),
						outModes: "out",
					},
				},
			};
		}
		case "firefly": {
			const glow = svg(
				22,
				22,
				`<defs><radialGradient id="g"><stop stop-color="#f0ad1e"/><stop offset=".2" stop-color="#f4c545" stop-opacity=".69"/><stop offset="1" stop-color="#f4c545" stop-opacity="0"/></radialGradient></defs>` +
					dot(11, 11, 11, "url(#g)")
			);
			return {
				particles: {
					...sprites([glow]),
					...sway(16),
					opacity: {
						value: { min: 0, max: 1 },
						animation: {
							enable: true,
							sync: true,
							startValue: "random",
							speed: { min: 0.5, max: 0.9 },
						},
					},
					move: {
						enable: true,
						direction: "none",
						speed: { min: speed(6), max: speed(13) },
						outModes: "out",
					},
				},
			};
		}
		case "bubble":
			return {
				particles: {
					shape: { type: "bubble" },
					size: { value: { min: 5, max: 18 } },
					...sway(30),
					move: {
						enable: true,
						straight: true,
						direction: "top",
						speed: { min: speed(30), max: speed(46) },
						outModes: "out",
					},
				},
			};
		case "bat":
			return {
				particles: {
					...sprites([spec.sprite]),
					...depth,
					shape: {
						type: "bat",
						options: { bat: { svg: spec.sprite } },
					},
					opacity: { value: 0.75 },
					move: {
						enable: true,
						straight: true,
						direction: "right",
						speed: { min: speed(45), max: speed(75) },
						outModes: "out",
					},
				},
			};
		case "gust":
			return {
				particles: {
					shape: { type: "gust" },
					move: { enable: true, ...placed, direction: "right" },
				},
				appearing: {
					room: 14,
					first: (i) => i * 1.3,
					lasts: 5,
					again: () => between(0.5, 4),
					// Most set off from open page, to be seen before they pass
					// behind a card.
					anywhere: (i) => i % 4 === 0,
					add: (put) => {
						put({
							move: { speed: speed(between(157, 262)) },
						});
					},
				},
			};
		case "firework":
			return {
				particles: { shape: { type: "spark" } },
				appearing: {
					room: 26,
					first: (i) => i * 2.2,
					lasts: 2.4,
					again: () => between(2.5, 7),
					add: (put) => {
						const colors = pick(spec.colors);
						const reach = between(60, 105);
						const sparks = 26;
						for (let i = 0; i < sparks; i++) {
							const far =
								i % 2 ? between(0.9, 1.05) : between(0.5, 0.65);
							put({
								paint: {
									fill: {
										enable: true,
										color: { value: colors[i % 2]! },
									},
								},
								// Thrown out, slowing down, then sagging.
								move: {
									enable: true,
									...placed,
									direction:
										(i / sparks) * 360 + between(-4, 4),
									speed: speed(3.2 * reach * far),
									decay: 0.052,
									gravity: {
										enable: true,
										acceleration: 0.7,
									},
								},
							});
						}
					},
				},
			};
		case "doodle": {
			let next = Math.floor(Math.random() * spec.shapes.length);
			return {
				particles: {
					shape: { type: "doodle" },
					rotate: { value: { min: -14, max: 14 } },
				},
				appearing: {
					room: 22,
					first: (i) => i * 1.4,
					lasts: 11,
					again: () => between(1, 5),
					add: (put, i) => {
						const path = spec.shapes[next++ % spec.shapes.length]!;
						const color = spec.colors[i % spec.colors.length]!;
						put({
							shape: { options: { doodle: { path } } },
							paint: {
								fill: { enable: true, color: { value: color } },
							},
						});
					},
				},
			};
		}
	}
}
