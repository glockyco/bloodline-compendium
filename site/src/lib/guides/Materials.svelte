<script lang="ts">
	import type { GuideMaterial } from '#lib/site-data.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Table from '#lib/ui/Table.svelte';
	let {
		materials,
		product,
		choice = false
	}: { choice?: boolean; materials: GuideMaterial[]; product?: GuideMaterial | null } = $props();
</script>

<Table label={choice ? 'Choose one material' : 'Materials'}>
	<tbody>
		{#each materials as m, i (m.item.key)}<tr>
				<th scope="row">
					{#if choice && i > 0}<span class="part">Or</span>{/if}{#if product}<span class="part">
							Provided
						</span>{/if}<EntityLink entity={m.item} icon />
				</th><td class="numeric">
					{#if m.preparation && !product}{m.preparation + ' · '}{/if}{m.count}
				</td>
			</tr>{/each}
		{#if product}<tr>
				<th scope="row">
					<span class="part">Craft</span><EntityLink entity={product.item} icon />
				</th><td class="numeric">
					{product.count}
				</td>
			</tr>{/if}
	</tbody>
</Table>

<style>
	.part {
		margin-right: var(--gap-inline);
		color: var(--text-muted);
		vertical-align: middle;
	}
</style>
