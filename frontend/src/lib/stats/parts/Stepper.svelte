<!-- @component Steps back through periods or months, `most` at the furthest. -->
<script lang="ts">
	interface Props {
		unit: string;
		back: number;
		most: number;
		onstep: (back: number) => void;
	}
	let { unit, back, most, onstep }: Props = $props();
</script>

<span class="stepper">
	<button
		type="button"
		class="control"
		aria-label="Previous {unit}"
		disabled={back >= most}
		onclick={() => onstep(back + 1)}
	>
		‹
	</button><button
		type="button"
		class="control"
		aria-label="Next {unit}"
		disabled={back <= 0}
		onclick={() => onstep(back - 1)}
	>
		›
	</button>
</span>
