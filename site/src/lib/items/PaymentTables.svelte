<script lang="ts">
	import type { ItemUse } from '../site-data.js';
	import { formatNumber } from '../format.js';
	import Section from '../ui/Section.svelte';
	import EntityLink from '../ui/EntityLink.svelte';
	import RelationTable from '../RelationTable.svelte';
	import Conditions from '../Conditions.svelte';
	import { paymentTables } from './payments.js';

	let {
		payments,
		currency,
		idPrefix,
		offer
	}: {
		payments: ItemUse[];
		currency: string;
		idPrefix: string;
		offer?: string | null;
	} = $props();
	const tables = $derived(paymentTables(payments));
</script>

<Section id={idPrefix + 'buys'} title="Buys" count={payments.length}>
	<Conditions conditions={tables.shared} />
	{#each tables.shops as shop (shop.key)}
		{#snippet seller()}
			<EntityLink
				entity={{
					kind: 'merchant',
					name: shop.name,
					slug: null,
					key: shop.offers[0].use.merchantKey ?? null,
					icon: null
				}}
			/>{#each shop.places as place, i (i)}{i ? ', ' : ' · '}<EntityLink entity={place} />{/each}
		{/snippet}
		<RelationTable
			items={shop.offers}
			revealIndex={offer ? shop.offers.findIndex(({ use }) => use.relationId === offer) : -1}
			label={shop.label}
			headings={['Item', { label: 'Price', unit: currency }]}
		>
			{#snippet row(entry, i)}
				{@const use = entry.use}
				{@const active = offer === use.relationId}
				{#if i === 0}<tr class="group-heading">
						<th colspan="2" scope="rowgroup">{@render seller()}</th>
					</tr>{/if}
				<tr
					id={idPrefix + 'buys-' + (entry.index + 1)}
					data-offer={use.relationId}
					tabindex="-1"
					data-relation-id={use.relationId}
					data-relation-direction="outgoing"
				>
					<td>
						<EntityLink entity={use.item} offer={use.relationId} icon />
						<!-- A direct arrival may be several screens away from the table and section headings. -->
						{#if active}<small class="source-places">{@render seller()}</small>{/if}
						<Conditions conditions={active ? use.conditions : entry.local} />
					</td><td class="numeric">
						{formatNumber(use.quantity)}{#if active}<small>{currency}</small>{/if}
					</td>
				</tr>
			{/snippet}
		</RelationTable>
	{/each}
</Section>
