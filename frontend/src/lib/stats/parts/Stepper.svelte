<!-- @component Steps back through periods or months, `most` at the furthest. -->
<script lang="ts">
	import ChevronLeft from "@lucide/svelte/icons/chevron-left";
	import ChevronRight from "@lucide/svelte/icons/chevron-right";
	import Button from "#lib/shared/Button.svelte";

	interface Props {
		unit: string;
		back: number;
		most: number;
		onstep: (back: number) => void;
	}
	let { unit, back, most, onstep }: Props = $props();
</script>

<span class="inline-flex gap-1.5">
	<Button
		aria-label="Previous {unit}"
		disabled={back >= most}
		onclick={() => onstep(back + 1)}
	>
		<ChevronLeft />
	</Button><Button
		aria-label="Next {unit}"
		disabled={back <= 0}
		onclick={() => onstep(back - 1)}
	>
		<ChevronRight />
	</Button>
</span>
