<script lang="ts">
	import ListHeader from '#lib/ui/ListHeader.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import Card from '#lib/ui/Card.svelte';
	import CardGrid, { balancedColumns } from '#lib/ui/CardGrid.svelte';
	import { entityPath } from '#lib/entities.js';
	const title = 'Quests',
		intro = 'Find out where to start each quest, what to bring and how to collect the rewards.';
	let { data } = $props();
</script>

<SeoHead title={title + ' | The Bloodline Compendium'} description={intro} />
<ListHeader {title} picture={data.picture}>{intro}</ListHeader>
<CardGrid rows={2} columns={balancedColumns(data.entries.length)} label={title}>
	{#each data.entries as entry (entry.entity.key)}
		<Card href={entityPath(entry.entity, data.kinds)!}>
			<div>
				{#if entry.scene}<img
						src="/renders/places/{entry.scene}.webp"
						width="160"
						height="90"
						alt=""
					/>{/if}
				<h2 data-game>{entry.entity.name}</h2>
			</div>
			<p data-game>{entry.detail}</p>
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
	img {
		width: 35%;
		height: auto;
		border-radius: var(--radius-1);
	}
</style>
