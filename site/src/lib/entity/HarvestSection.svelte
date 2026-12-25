<script lang="ts">
	import type { Harvest } from '../site-data.js';
	import RelationTable from '../RelationTable.svelte';
	import Section from '../ui/Section.svelte';
	import EntityLink from '../ui/EntityLink.svelte';
	import LinkedText from '../ui/LinkedText.svelte';
	import Chance from '../ui/Chance.svelte';
	/**
	 * The items creatures give when they die with the debuff a skill or item applies, or by a skill that gives an item
	 * with a chance, on the page of that skill or item.
	 * Each row carries its relation, as the item's own Harvested from Kills row does.
	 */
	let { harvests, idPrefix = '' }: { harvests: Harvest[]; idPrefix?: string } = $props();
	const byChance = $derived(harvests.length > 0 && harvests.every((harvest) => harvest.odds));
</script>

{#if harvests.length}<Section
		id={idPrefix + 'harvests'}
		title="Harvested from Kills"
		count={harvests.length}
		line={byChance
			? 'A kill can give you this item.'
			: "A creature that dies while it has the debuff a row names gives you 1 of that row's item."}
	>
		<RelationTable
			items={harvests}
			label="Harvested from kills"
			headings={byChance ? ['Item', 'Chance per Kill'] : ['Item']}
			stackPairs
		>
			{#snippet row(harvest, index)}<tr
					id={`${idPrefix}harvest-${index + 1}`}
					data-relation-id={harvest.relationId}
					data-relation-direction="outgoing"
				>
					<td>
						<EntityLink entity={harvest.item} icon />
						<p class="source-places"><LinkedText text={harvest.text} /></p>
					</td>
					{#if byChance}<td class="numeric">
							{#if harvest.odds?.chance != null}<Chance
									min={harvest.odds.chance}
									max={harvest.odds.chance}
									id={`${idPrefix}harvest-${index + 1}-odds`}
								/>{/if}
						</td>{/if}
				</tr>{/snippet}
		</RelationTable>
	</Section>{/if}
