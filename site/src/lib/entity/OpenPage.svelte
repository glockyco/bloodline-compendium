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
	/* The page has no boxes, so rows start at its edge and lines divide them. */
	.open-page :global(:is(.relation-panel, .recipe, .surface:not(.drop), .sources)) {
		padding: 0;
		border: 0;
		border-radius: 0;
		background: none;
	}
	.open-page :global(.relation-panel :is(th, td):first-child),
	.open-page :global(.sources > li) {
		padding-left: 0;
	}
	.open-page :global(.relation-panel :is(th, td):last-child),
	.open-page :global(.sources > li) {
		padding-right: 0;
	}
	.open-page :global(:is(.more-toggle, .bug-rows li)) {
		padding-inline: 0;
	}
	.open-page :global(.projectile-hits :is(th, td):first-child) {
		padding-left: 0;
	}
	.open-page :global(.projectile-hits :is(th, td):last-child) {
		padding-right: 0;
	}
	/* Stacked rows start and end at the page's edge like the rest. */
	@container (width < 32rem) {
		.open-page :global(.relation-panel .stacked tr.group-heading > th),
		.open-page :global(.relation-panel .stacked tr > :is(th, td)) {
			padding-inline: 0;
		}
	}
	.open-page :global(.relation-panel .group-heading th) {
		background: none;
	}
</style>
