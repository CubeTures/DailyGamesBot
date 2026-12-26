<script lang="ts">
	let { text }: { text: string } = $props();
</script>

<button
	type="button"
	class="relative ml-2 size-[18px] cursor-help! rounded-full border-[1.5px] border-muted align-[2px] font-[Georgia,serif] text-[0.72rem] leading-none font-bold text-muted italic after:absolute after:-inset-[13px] hover:border-accent hover:text-accent"
	aria-label="What is this?"
	data-tip={text}
>
	i
</button>
