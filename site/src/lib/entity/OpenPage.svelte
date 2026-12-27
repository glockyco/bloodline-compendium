<script lang="ts">
	import type { Snippet } from 'svelte';
	/**
	 * The body of a page about one thing. Sections follow each other without boxes and share one left edge with the
	 * opening above them, so that every kind of page reads as part of one site.
	 */
	let { children }: { children: Snippet } = $props();
</script>

<div class="open-page" data-pagefind-ignore="all">{@render children()}</div>

<style>
	.open-page > :global(div:not(.pair)) {
		display: grid;
		gap: var(--gap-page);
		min-width: 0;
	}
	.open-page {
		display: grid;
		min-width: 0;
		container-type: inline-size;
		gap: var(--gap-page);
		margin-top: var(--gap-section);
	}
</style>
