// What a month says of its particles; kinds.ts turns it into the engine's terms.

export type Particles =
	/** Falls, swaying by `sway` px; or rises, with a negative `speed` (px/s).
	    `spin` is in radians a second, and `flutter` turns it over. */
	| {
			kind: "drift";
			n: number;
			sprites: string[];
			speed: number;
			sway: number;
			spin?: number;
			flutter?: boolean;
	  }
	| { kind: "rain" | "gust" | "bubble"; n: number }
	/** `glow` is a six-digit hex color, as it's faded out. */
	| { kind: "firefly"; n: number; glow: string; body: string }
	| { kind: "bat"; n: number; sprite: string }
	/** Each color is a pair, for every other spark. */
	| { kind: "firework"; n: number; colors: [string, string][] }
	/** `shapes` are paths in a 24px square. */
	| { kind: "doodle"; n: number; shapes: string[]; colors: string[] };
