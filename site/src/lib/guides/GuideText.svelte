<script lang="ts">
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import type { EntityReference } from '#lib/site-data.js';
	import { guideParts } from './guide-parts.js';
	let { text, refs }: { text: string; refs: EntityReference[] } = $props();
</script>

{#each guideParts(text, refs) as part, index (index)}{#if part.entity}<EntityLink
			entity={part.entity}
		>
			{part.text}
		</EntityLink>{:else}{part.text}{/if}{/each}
