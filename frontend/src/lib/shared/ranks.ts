// The cells of a RankRow.

/** Whose row or name it is, for data-who (layout.css). */
export type Who = "me" | "primary" | undefined;

export const rankCell = "text-center text-muted tabular-nums";
export const nameCell = "truncate";
export const scoreCell = "font-semibold tabular-nums";
export const timeCell =
	"text-right text-[0.82rem] font-medium text-muted tabular-nums";
