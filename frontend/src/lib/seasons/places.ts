// Which cards are decorated: a month has its drawings by a card's place on the page.

/** How many places a month's drawings are spread over; then they start again. */
export const PLACES = 19;

/**
 * Each card's place, by its game, among those the viewer hasn't hidden, so that
 * hiding some doesn't leave the page bare. A stack of modes takes one but isn't
 * in here: its cards move about, so they go without.
 */
export function placesOf(
	stacks: string[][],
	isShown: (game: string) => boolean
): Map<string, number> {
	const places = new Map<string, number>();
	stacks
		.filter((stack) => stack.some(isShown))
		.forEach((stack, i) => {
			if (stack.length === 1) places.set(stack[0]!, i % PLACES);
		});
	return places;
}
