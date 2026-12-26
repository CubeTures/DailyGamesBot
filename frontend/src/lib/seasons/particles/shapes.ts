// What particles look like, where a picture won't do. The engine moves them; each
// of these is called every frame to draw one around 0,0.
import type {
	IShapeDrawData,
	IShapeDrawer,
	Particle,
} from "@tsparticles/engine";
import { canvasTop } from "./scroll.ts";

const TAU = Math.PI * 2;
const between = (min: number, max: number) => min + Math.random() * (max - min);

/** A drawer that keeps a State for each particle, and draws in css px. */
function drawer<State extends object>(
	begin: (particle: Particle) => State,
	draw: (
		pen: OffscreenCanvasRenderingContext2D,
		state: State & { age: number },
		data: IShapeDrawData & { seconds: number }
	) => void
): IShapeDrawer {
	const states = new WeakMap<Particle, State & { age: number }>();
	return {
		particleInit: (_, particle) => {
			states.set(particle, { ...begin(particle), age: 0 });
		},
		draw: (data) => {
			const { context: pen, opacity, pixelRatio, particle } = data;
			const state = states.get(particle)!;
			const seconds = data.delta.value / 1000;
			state.age += seconds;
			pen.save();
			pen.globalAlpha = opacity;
			pen.scale(pixelRatio, pixelRatio);
			draw(pen, state, { ...data, seconds });
			pen.restore();
			// The engine fills the last path, which is drawn already.
			pen.beginPath();
		},
	};
}

const pictures = new Map<string, OffscreenCanvas>();
/** An SVG drawn once, to be stamped every frame: drawing it anew is slow. */
function picture(svg: string): OffscreenCanvas {
	const made = pictures.get(svg);
	if (made) return made;
	const canvas = new OffscreenCanvas(1, 1);
	pictures.set(svg, canvas);
	const image = new Image();
	image.onload = () => {
		canvas.width = image.width * 3;
		canvas.height = image.height * 3;
		canvas
			.getContext("2d")!
			.drawImage(image, 0, 0, canvas.width, canvas.height);
	};
	image.src = "data:image/svg+xml," + encodeURIComponent(svg);
	return canvas;
}

function stamp(
	pen: OffscreenCanvasRenderingContext2D,
	{ particle, radius, pixelRatio }: IShapeDrawData
): void {
	const { svg } = particle.shapeData as unknown as { svg: string };
	const canvas = picture(svg);
	const width = (radius * 2) / pixelRatio;
	const height = (width * canvas.height) / canvas.width;
	pen.drawImage(canvas, -width / 2, -height / 2, width, height);
}

const sprite = drawer(
	() => ({}),
	(pen, _, data) => {
		stamp(pen, data);
	}
);

/** Crosses at its own height, flapping for a while and then gliding. */
const bat = drawer(
	(particle) => {
		const way = Math.random() < 0.5 ? 1 : -1;
		particle.velocity.x *= way;
		return {
			way,
			phase: between(0, 7),
			pace: between(0.75, 1.25),
			beat: between(7, 13),
			flap: between(0, 7),
		};
	},
	(pen, bat, data) => {
		const { age, phase, pace } = bat;
		const effort = Math.max(0, Math.sin(age * 0.8 * pace + phase) + 0.45);
		bat.flap += bat.beat * Math.min(1, effort * 2) * data.seconds;
		pen.translate(
			0,
			Math.sin(age * 0.7 * pace + phase) * 26 +
				Math.sin(age * 2.1 + phase * 3) * 5
		);
		pen.rotate(bat.way * 0.1);
		pen.scale(
			0.78 + Math.cos(bat.flap) * 0.22,
			1 + Math.sin(bat.flap) * 0.18
		);
		stamp(pen, data);
	}
);

/** Seen from above, it meanders about, and lights up now and then: at once, then
    dying away. */
const firefly = drawer(
	(particle) => ({
		heading: particle.velocity.angle,
		phase: between(0, 7),
		pace: between(0.75, 1.25),
		size: between(0.65, 1),
		/** From one flash to the next, in seconds. */
		every: between(3.2, 5.5),
	}),
	(pen, fly, { particle }) => {
		const { age, phase, pace, size, every } = fly;
		const { glow, body } = particle.shapeData as unknown as {
			glow: string;
			body: string;
		};
		const turn =
			fly.heading +
			Math.sin(age * 0.45 * pace + phase) * 1.2 +
			Math.sin(age * 1.1 * pace + phase * 2) * 0.35;
		particle.velocity.angle = turn;
		const since = (age + phase * every) % every;
		const flash =
			since < 0.35
				? Math.sin((since / 0.35) * (Math.PI / 2))
				: Math.max(0, 1 - (since - 0.35) / 2.1) ** 1.6;
		pen.rotate(turn);
		pen.scale(size, size);
		// Its light, about its tail.
		const r = 13 + flash * 12;
		const light = pen.createRadialGradient(-3.6, 0, 0, -3.6, 0, r);
		const strength = (share: number) =>
			Math.round((0.36 + flash * 0.64) * share * 255)
				.toString(16)
				.padStart(2, "0");
		light.addColorStop(0, glow + strength(0.95));
		light.addColorStop(0.3, glow + strength(0.55));
		light.addColorStop(0.65, glow + strength(0.17));
		light.addColorStop(1, glow + "00");
		pen.fillStyle = light;
		pen.beginPath();
		pen.arc(-3.6, 0, r, 0, TAU);
		pen.fill();
		const blob = (
			x: number,
			y: number,
			rx: number,
			ry: number,
			color: string,
			angle = 0
		) => {
			pen.fillStyle = color;
			pen.beginPath();
			pen.ellipse(x, y, rx, ry, angle, 0, TAU);
			pen.fill();
		};
		// Wings, beating too fast to see but as a shimmer.
		const beat = 0.5 + Math.sin(age * 34) * 0.16;
		for (const side of [-1, 1])
			blob(-1, side * 2.4, 3.2, 1.3, "#fff3c4b3", -side * beat);
		blob(-3.6, 0, 3, 2.1, glow);
		if (flash > 0.05) {
			pen.save();
			pen.globalAlpha *= flash;
			blob(-3.7, 0, 2, 1.3, "#fffbe0");
			pen.restore();
		}
		blob(0, 0, 2.2, 1.4, body);
		blob(2.4, 0, 1.1, 1.1, body);
	}
);

/** Has a sheen that turns, and pops somewhere on the way up. */
const bubble = drawer(
	() => ({
		phase: between(0, 7),
		pace: between(0.75, 1.25),
		/** At what age. */
		pops: between(3, 28),
		popped: 0,
		/** At what age it was blown. */
		blown: -1,
	}),
	(pen, bubble, { particle, radius, pixelRatio, seconds }) => {
		const { phase, pace, age } = bubble;
		const r =
			(radius / pixelRatio) * Math.min(1, (age - bubble.blown) / 0.8);
		const hue = phase * 50 + age * 14;
		if (age > bubble.pops) bubble.popped += seconds * 4;
		if (bubble.popped >= 1) {
			// Another, anywhere: from below, few would get to the top.
			particle.position.x = Math.random() * pen.canvas.width;
			particle.position.y = Math.random() * pen.canvas.height;
			bubble.blown = age;
			bubble.popped = 0;
			bubble.pops = age + between(10, 28);
			return;
		}
		if (bubble.popped) {
			pen.globalAlpha *= 1 - bubble.popped;
			pen.strokeStyle = `hsl(${hue} 55% 62%)`;
			pen.lineWidth = 1.3;
			pen.beginPath();
			for (let a = 0; a < TAU; a += TAU / 8) {
				const from = r * (0.9 + bubble.popped * 0.3),
					to = r * (1.1 + bubble.popped * 0.5);
				pen.moveTo(Math.cos(a) * from, Math.sin(a) * from);
				pen.lineTo(Math.cos(a) * to, Math.sin(a) * to);
			}
			pen.stroke();
			return;
		}
		const wobble = Math.sin(age * 2.6 * pace + phase) * 0.045;
		pen.scale(1 + wobble, 1 - wobble);
		// Clear in the middle, with color gathered at the rim.
		const film = pen.createRadialGradient(0, 0, r * 0.45, 0, 0, r);
		film.addColorStop(0, "#ffffff00");
		film.addColorStop(0.75, `hsl(${hue} 75% 75% / .16)`);
		film.addColorStop(1, `hsl(${hue + 70} 75% 68% / .5)`);
		pen.fillStyle = film;
		pen.beginPath();
		pen.arc(0, 0, r, 0, TAU);
		pen.fill();
		const rim = pen.createLinearGradient(-r, -r, r, r);
		for (const [i, at] of [0, 0.35, 0.7, 1].entries())
			rim.addColorStop(at, `hsl(${hue + i * 75} 60% 63% / .8)`);
		pen.strokeStyle = rim;
		pen.lineWidth = 1;
		pen.stroke();
		// The window's reflection, and its echo opposite.
		pen.strokeStyle = "#ffffffe6";
		pen.lineCap = "round";
		pen.lineWidth = Math.max(1.2, r * 0.13);
		pen.beginPath();
		pen.arc(0, 0, r * 0.7, 3.5, 4.35);
		pen.stroke();
		pen.lineWidth *= 0.6;
		pen.beginPath();
		pen.arc(0, 0, r * 0.72, 0.6, 1.05);
		pen.stroke();
	}
);

/** For a trail, which stays put as the canvas is moved (scroll.ts moves the rest). */
const onPage = (y: number, pixelRatio: number) => y + canvasTop() * pixelRatio;

/** How long ago, in seconds, the end of a gust's ribbon was its head. */
const RIBBON = 1.4;

/** A ribbon of wind: it runs across, dips, and may curl over itself once. */
const gust = drawer(
	() => ({
		phase: between(0, 7),
		run: between(2.6, 3.6),
		curl: Math.random() < 0.6 ? between(0.5, 1.5) : Infinity,
		size: between(13, 22),
		curled: 0,
		trail: [] as { x: number; y: number; age: number }[],
	}),
	(pen, gust, { particle, pixelRatio, seconds }) => {
		const { age, trail } = gust;
		const { x } = particle.position;
		const y = onPage(particle.position.y, pixelRatio);
		if (age < gust.run) {
			trail.push({ x, y, age });
			const speed = (particle.retina.moveSpeed * 30) / pixelRatio;
			if (age > gust.curl && gust.curled < TAU) {
				gust.curled += (speed / gust.size) * seconds * 0.8;
				particle.velocity.angle = -gust.curled;
			} else
				particle.velocity.angle =
					Math.sin(age * 1.7 + gust.phase) * 0.22;
		}
		while (trail[0] && trail[0].age < age - RIBBON) trail.shift();
		const n = trail.length;
		if (!n) {
			particle.destroy();
			return;
		}
		// Butt ends: round ones overlap, and show as beads.
		pen.lineCap = "butt";
		const alpha = pen.globalAlpha;
		// The ribbon, and a thinner one trailing under it.
		for (const { dy, from, width, strength } of [
			{ dy: 0, from: 0, width: 2.4, strength: 0.75 },
			{ dy: 9, from: 0.3, width: 1.5, strength: 0.4 },
		]) {
			if (dy && gust.curled) continue;
			const start = n * from;
			for (let i = Math.max(1, Math.floor(start)); i < n; i++) {
				const swell = Math.max(
					0,
					Math.sin((Math.PI * (i - start)) / (n - start))
				);
				const a = trail[i - 1]!,
					b = trail[i]!;
				pen.globalAlpha = alpha * strength * swell;
				pen.lineWidth = 0.4 + width * swell;
				pen.beginPath();
				pen.moveTo((a.x - x) / pixelRatio, (a.y - y) / pixelRatio + dy);
				pen.lineTo((b.x - x) / pixelRatio, (b.y - y) / pixelRatio + dy);
				pen.stroke();
			}
		}
	}
);

/** One of a firework's: a streak that shortens as it slows, and goes out. */
const spark = drawer(
	() => ({ trail: [] as { x: number; y: number; age: number }[] }),
	(pen, spark, { particle, pixelRatio }) => {
		const { age, trail } = spark;
		const life = 2.4;
		if (age > life) {
			particle.destroy();
			return;
		}
		const { x } = particle.position;
		const y = onPage(particle.position.y, pixelRatio);
		trail.push({ x, y, age });
		while (trail[0]!.age < age - 0.42) trail.shift();
		const fade = 1 - Math.max(0, age - 0.7) / (life - 0.7);
		pen.globalAlpha *= fade;
		pen.strokeStyle = pen.fillStyle;
		pen.lineCap = pen.lineJoin = "round";
		pen.lineWidth = 1.8 * fade + 0.4;
		pen.beginPath();
		for (const point of trail)
			pen.lineTo((point.x - x) / pixelRatio, (point.y - y) / pixelRatio);
		pen.stroke();
	}
);

/** Sketched on the page, stroke by stroke, then rubbed out. */
const doodle = drawer(
	(particle) => {
		const { path } = particle.shapeData as unknown as { path: string };
		const probe = document.createElementNS(
			"http://www.w3.org/2000/svg",
			"path"
		);
		probe.setAttribute("d", path);
		return {
			path: new Path2D(path),
			long: probe.getTotalLength(),
		};
	},
	(pen, { path, long, age }, { particle }) => {
		const life = 11;
		if (age > life) {
			particle.destroy();
			return;
		}
		pen.globalAlpha *= 0.75 * Math.min(1, (life - age) / 1.5);
		pen.scale(1.15, 1.15);
		pen.translate(-12, -12);
		pen.strokeStyle = pen.fillStyle;
		pen.lineWidth = 1.5;
		pen.lineCap = pen.lineJoin = "round";
		// One stroke at a time, as Path2D dashes each part alone.
		pen.setLineDash([Math.min(1, age / 2.5) * long, long * 2]);
		pen.stroke(path);
	}
);

export const shapes = { sprite, bat, bubble, firefly, gust, spark, doodle };
