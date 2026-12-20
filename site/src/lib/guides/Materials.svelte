<script lang="ts">
	import type { GuideMaterial } from '#lib/site-data.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	let { materials }: { materials: GuideMaterial[] } = $props();
</script>

<table aria-label="Materials">
	<tbody>
		{#each materials as m (m.item.key)}<tr>
				<th scope="row"><EntityLink entity={m.item} icon /></th><td>
					{#if m.preparation}{m.preparation + ' · '}{/if}{m.count}
				</td>
			</tr>{/each}
	</tbody>
</table>
