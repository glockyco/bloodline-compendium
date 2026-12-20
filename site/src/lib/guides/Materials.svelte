<script lang="ts">
	import type { GuideMaterial } from '#lib/site-data.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	let { materials, product }: { materials: GuideMaterial[]; product?: GuideMaterial | null } =
		$props();
</script>

<table aria-label="Materials">
	<tbody>
		{#each materials as m (m.item.key)}<tr>
				<th scope="row">
					{#if product}Provided ·
					{/if}<EntityLink entity={m.item} icon />
				</th><td>
					{#if m.preparation && !product}{m.preparation + ' · '}{/if}{m.count}
				</td>
			</tr>{/each}
		{#if product}<tr>
				<th scope="row">Craft · <EntityLink entity={product.item} icon /></th><td>
					{product.count}
				</td>
			</tr>{/if}
	</tbody>
</table>
