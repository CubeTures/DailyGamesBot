import type { Asked } from "../stats.svelte.ts";

export interface RankMeasure {
	title: string;
	unit: string;
	/** The chart's middle line. */
	even: number;
	/** Between the chart's lines. */
	step: number;
	/** What the standings' arrows count. */
	moved: string;
	info: string;
}

/** What the group's standings can rank by. */
export const MEASURES: Record<Asked["by"], RankMeasure> = {
	share: {
		title: "Rivals beaten",
		unit: "%",
		even: 50,
		step: 20,
		moved: "Places",
		info:
			"How often you beat someone who finished the same puzzle. 50% is even." +
			" Each point covers the four weeks before it.",
	},
	elo: {
		title: "Elo",
		unit: "",
		even: 1000,
		step: 50,
		moved: "Points",
		info:
			"A running score that starts at 1000. Beating someone rated above you earns more" +
			" than beating someone below.",
	},
};
