// The look of what's pressed or picked from: Button.svelte, Dropdown.svelte and
// plain fields, links, and rows that open something.

/** Big enough for a thumb on a phone. */
const control =
	"inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg border border-line bg-surface whitespace-nowrap text-ink transition duration-150 hover:not-disabled:border-line-strong hover:not-disabled:bg-surface-2 disabled:cursor-default disabled:opacity-40 max-sm:h-10 max-sm:min-w-10";

export const button = `${control} px-2.5 text-base not-disabled:active:scale-92 [&_svg]:size-4 [&_svg]:flex-none`;

/** 16px on a phone, so iOS doesn't zoom in on it. */
export const field = `${control} px-2 text-base max-sm:text-[16px]`;

/** A link that isn't a name or a title. */
export const link = "py-1 font-semibold text-accent hover:underline";

/** Lifts like a slip of the board's paper, in its tint, when pointed at. */
export const lift =
	"transition duration-150 hover:bg-[color-mix(in_oklab,var(--tint,var(--color-muted))_13%,var(--color-surface))] not-data-who:hover:[background-image:var(--sheen),var(--grain)] hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--tint,var(--color-muted))_28%,transparent),var(--card-shadow)] active:scale-98 data-who:hover:bg-[color-mix(in_oklab,var(--who)_16%,var(--color-surface))] data-who:hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--who)_35%,transparent),var(--card-shadow)]";
