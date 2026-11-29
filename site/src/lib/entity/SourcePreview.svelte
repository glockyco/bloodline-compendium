<script lang="ts">
	import type { Snippet } from 'svelte';
	import MoreToggle from '#lib/MoreToggle.svelte';
	import { formatNumber } from '#lib/format.js';
	import { isHydrated } from '#lib/hydration.js';

	let {
		label,
		count,
		enabled,
		children
	}: {
		label: string;
		count: number;
		enabled: boolean;
		children: Snippet<[{ limit: number; shown: boolean } | undefined]>;
	} = $props();
	const limit = 10;
	let shown = $state(!isHydrated());
</script>

{#if enabled && count > limit}
	<div class="preview">
		{@render children({ limit, shown })}
	</div>
	<MoreToggle
		more={`Show ${formatNumber(count - limit)} More`}
		less="Show Fewer"
		{label}
		onshow={(value) => (shown = value)}
	/>
{:else}
	{@render children(undefined)}
{/if}

<style>
	.preview {
		display: grid;
		gap: var(--gap-block);
		min-width: 0;
	}
	/* In the static page, the native disclosure controls both list and table rows. */
	.preview:has(+ :global(.more-entries:not([open]))) :global(.more) {
		display: none;
	}
</style>
