<script lang="ts">
	import GuideRole from './GuideRole.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Section from '#lib/ui/Section.svelte';
	import type { EntityReference } from '#lib/site-data.js';
	let {
		links,
		idPrefix = ''
	}: { links: { entity: EntityReference; label: string }[]; idPrefix?: string } = $props();
</script>

{#if links.length}<Section title="Related guides" id={idPrefix + 'related-guides'}>
		{#each links as link (link.entity.key)}<p>
				<EntityLink entity={link.entity} /> · <GuideRole role={link.label} />
			</p>{/each}
	</Section>{/if}
