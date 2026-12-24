<script lang="ts">
	import ListHeader from '#lib/ui/ListHeader.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import Card from '#lib/ui/Card.svelte';
	import CardGrid, { balancedColumns } from '#lib/ui/CardGrid.svelte';
	import { entityPath } from '#lib/entities.js';
	import Portrait from '#lib/guides/Portrait.svelte';
	const title = 'People',
		intro =
			'Meet teachers, quest givers and merchants. See where to find them and what they offer.';
	let { data } = $props();
</script>

<SeoHead title={title + ' | The Bloodline Compendium'} description={intro} />
<ListHeader {title} picture={data.picture}>{intro}</ListHeader>
<CardGrid rows={2} columns={balancedColumns(data.entries.length, 4)} label={title}>
	{#each data.entries as entry (entry.entity.key)}
		<Card href={entityPath(entry.entity, data.kinds)!}>
			<div>
				<Portrait slug={entry.portrait} small />
				<h2 data-game>{entry.entity.name}</h2>
			</div>
			<p>{entry.role} · <span data-game>{entry.place.name}</span></p>
		</Card>{/each}
</CardGrid>

<style>
	h2,
	p {
		margin: 0;
	}
	h2 {
		font-size: var(--type-sub);
	}
	p {
		color: var(--text-soft);
	}
	div {
		display: flex;
		align-items: center;
		gap: var(--gap-block);
	}
</style>
