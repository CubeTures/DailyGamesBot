// The look of what's pressed or picked from in a page's or panel's head:
// Button.svelte, Dropdown.svelte and plain fields.

/** Big enough for a thumb on a phone. */
const control =
	"inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-line bg-surface whitespace-nowrap text-ink transition duration-150 hover:not-disabled:border-line-strong hover:not-disabled:bg-surface-2 disabled:cursor-default disabled:opacity-40 max-sm:h-10 max-sm:min-w-10";

export const button = `${control} px-2.5 text-[0.85rem] not-disabled:active:scale-92`;

/** 16px on a phone, so iOS doesn't zoom in on it. */
export const field = `${control} px-2 text-[0.85rem] max-sm:text-[16px]`;
