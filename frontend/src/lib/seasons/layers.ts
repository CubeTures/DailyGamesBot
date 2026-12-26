/* Makes each animated part of a drawing a layer of its own, that glides.

   Browsers line upright things up with the pixel grid. Something moving a few
   pixels a second then stands still and jumps, however many frames there are.
   They don't for what's turned, so every moving part is, by too little to see
   (TILT). It's also an HTML element, so that it's drawn once and then moved. */

/** In degrees. It looks like a mistake, but without it slow movement stutters. */
const TILT = 0.03;
const NS = "http://www.w3.org/2000/svg";
const MOVING = '[class^="a-"]';

const moves = (el: Element) => el.matches(MOVING);
export const hasMoves = (el: Element) =>
	moves(el) || el.querySelector(MOVING) !== null;
const css = (m: DOMMatrix) =>
	`matrix(${m.a},${m.b},${m.c},${m.d},${m.e},${m.f})`;

/**
 * Takes an SVG apart in the order it's painted: what's still stays in SVGs,
 * and each a-* group becomes a <div> with the same class, and so the same
 * animation, around the same point. The SVG has to be on the page and showing:
 * this goes by its computed style and measures.
 */
export function layered(svg: SVGSVGElement): HTMLElement {
	const root = document.createElement("div");
	root.className = "layers";
	root.style.width = `${svg.getAttribute("width")}px`;
	root.style.height = `${svg.getAttribute("height")}px`;
	lay(svg.children, root, new DOMMatrix());
	for (const part of root.querySelectorAll<HTMLElement>(".a-waves"))
		bake(part, parseFloat(root.style.width));
	return root;
}

/** Puts `nodes` in `into`, under the transforms passed on the way down to them. */
function lay(
	nodes: Iterable<Element>,
	into: HTMLElement,
	matrix: DOMMatrix
): void {
	let still: SVGGElement | null = null;
	for (const node of nodes as Iterable<SVGGraphicsElement>) {
		if (!hasMoves(node)) {
			// Joins what's still just before it.
			if (!still) {
				const sheet = document.createElementNS(NS, "svg");
				sheet.setAttribute("width", "1");
				sheet.setAttribute("height", "1");
				still = document.createElementNS(NS, "g");
				still.setAttribute("transform", css(matrix));
				sheet.append(still);
				into.append(sheet);
			}
			still.append(node.cloneNode(true));
			continue;
		}
		still = null;
		const own = node.transform.baseVal.consolidate()?.matrix;
		const here = own ? matrix.multiply(own) : matrix;
		if (moves(node)) into.append(movingPart(node, here));
		else if (node.dataset.clip) {
			// left top right bottom, in its own units.
			const [l, t, r, b] = node.dataset.clip
				.split(" ")
				.map((v) => `${v}px`);
			const opening = document.createElement("div");
			opening.style.transform = css(here);
			opening.style.clipPath = `polygon(${l} ${t}, ${r} ${t}, ${r} ${b}, ${l} ${b})`;
			lay(node.children, opening, new DOMMatrix());
			into.append(opening);
		} else lay(node.children, into, here);
	}
}

function movingPart(node: SVGGraphicsElement, matrix: DOMMatrix): HTMLElement {
	const place = document.createElement("div");
	place.style.transform = `${css(matrix)} rotate(${TILT}deg)`;
	const part = document.createElement("div");
	part.className = node.getAttribute("class")!;
	part.style.cssText = node.style.cssText;
	const style = getComputedStyle(node);
	let [x = 0, y = 0] = style.transformOrigin.split(" ").map(parseFloat);
	if (style.transformBox === "fill-box") {
		const box = node.getBBox();
		x += box.x;
		y += box.y;
	}
	part.style.transformOrigin = `${x}px ${y}px`;
	if (node.localName === "g") lay(node.children, part, new DOMMatrix());
	else {
		// A lone shape that moves by itself.
		const shape = node.cloneNode() as SVGGraphicsElement;
		shape.removeAttribute("class");
		shape.removeAttribute("style");
		lay([shape], part, new DOMMatrix());
	}
	place.append(part);
	return place;
}

/** Turns a moving part's one wide shape into a bitmap, whose edges are blended as it slides. */
function bake(part: HTMLElement, width: number): void {
	const path = part.querySelector("path");
	const canvas = document.createElement("canvas");
	const pen = canvas.getContext("2d");
	if (!path || !pen) return;
	const sharp = Math.max(2, devicePixelRatio);
	const [w, h] = [width + 400, 140];
	canvas.width = w * sharp;
	canvas.height = h * sharp;
	canvas.style.cssText = `position:absolute;left:-10px;top:0;max-width:none;width:${w}px;height:${h}px`;
	pen.scale(sharp, sharp);
	pen.translate(10, 0);
	pen.fillStyle = path.getAttribute("fill")!;
	pen.fill(new Path2D(path.getAttribute("d")!));
	part.replaceChildren(canvas);
}
