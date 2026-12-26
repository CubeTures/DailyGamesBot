// Which month the page is dressed for, and its art.
import { createContext } from "svelte";
import { MediaQuery } from "svelte/reactivity";
import type { Day } from "#lib/launcher/days.ts";
import type { Month } from "./draw.ts";
import { monthOf, type MonthName } from "./months.ts";

// Each month is a file of its own, loaded when it comes.
const files = import.meta.glob<Month>("./months/*.ts", { import: "default" });

export class SeasonState {
	private realToday: () => Day;
	private loaded = $state.raw<{ name: MonthName; art: Month } | null>(null);
	/** There's room for the symbol by the title: from the `md` breakpoint. */
	private roomy = new MediaQuery("min-width: 761px");
	/** The cards are in two columns, or more: see the grid in Games.svelte. */
	private twoColumns = new MediaQuery("min-width: 640px");

	/** Picked in SeasonSwitcher.svelte, in place of today and its month. */
	previewDay = $state<Day | null>(null);
	preview = $state<MonthName | null>(null);
	today = $derived.by(() => this.previewDay ?? this.realToday());
	month = $derived(this.preview ?? monthOf(this.today));
	/** null until it has loaded, or if it can't be: the page does without. */
	art = $derived(this.loaded?.name === this.month ? this.loaded.art : null);
	symbolAt = $derived(this.roomy.current ? "title" : "games");
	/** The place of the card right under the symbol (places.ts), which has no room
	    for a decoration: the last of the first row, if there. */
	crowded = $derived(
		this.roomy.current ? null : this.twoColumns.current ? 1 : 0
	);

	/** To be made as a component starts. `today` is the viewer's own date. */
	constructor(today: () => Day) {
		this.realToday = today;
		$effect(() => {
			this.load(this.month);
		});
	}

	private async load(name: MonthName): Promise<void> {
		try {
			const art = await files[`./months/${name}.ts`]!();
			// The month may have changed meanwhile.
			if (name === this.month) this.loaded = { name, art };
		} catch {
			// Such as when a new build has replaced the one this page is from.
		}
	}
}

export const [getSeason, setSeason] = createContext<SeasonState>();
