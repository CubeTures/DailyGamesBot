// What the server fills into a page as it sends it (src/launcher/pages.py).

export interface Reset {
	minutes: number;
	/** null for the player's own. */
	timezone: string | null;
}

export interface Game {
	name: string;
	/** "Costcodle", for its modes too. */
	title: string;
	/** "Costcodle Checkout" for a mode, otherwise the same as `title`. */
	fullTitle: string;
	mode: string | null;
	description: string;
	/** A data: URL. */
	icon: string | null;
	url: string;
	coop: boolean;
	higherWins: boolean;
	reset: Reset;
	/** null if the stats pages leave the game out. */
	stats: { scoreSuffix: string; scoreIsPar: boolean } | null;
}

interface Boot {
	games: Record<string, Game>;
	/** Every game's modes by name, in order: one, for most. */
	stacks: string[][];
	/** Whether games have Discord roles and co-op games invites. */
	rolesEnabled: boolean;
}

export const boot: Boot = JSON.parse(
	document.getElementById("dgb-boot")!.textContent!
);

// The server only sends a page for a working token. It stands for the
// player's Discord ID until an admin resets it (say, after a leak).
export const token = document.querySelector<HTMLMetaElement>(
	'meta[name="dgb-token"]'
)!.content;
