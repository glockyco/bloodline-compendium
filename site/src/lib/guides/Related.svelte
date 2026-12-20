<script lang="ts">
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Section from '#lib/ui/Section.svelte';
	import type { EntityReference } from '#lib/site-data.js';
	let { links }: { links: { entity: EntityReference; label: string }[] } = $props();
</script>

{#if links.length}<Section title="Related guides" id="related-guides">
		{#each links as link (link.entity.key)}<p>
				<EntityLink entity={link.entity} /> · {link.label}
			</p>{/each}
	</Section>{/if}
