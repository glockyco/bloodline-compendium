<script lang="ts">
	import ListHeader from '#lib/ui/ListHeader.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import Card from '#lib/ui/Card.svelte';
	import CardGrid, { balancedColumns } from '#lib/ui/CardGrid.svelte';
	import { entityPath } from '#lib/entities.js';
	import { plainText } from '#lib/links.js';
	let { data } = $props();
</script>

<SeoHead
	title="Mechanics | The Bloodline Compendium"
	description="Discipline levels, skill and proficiency points, Blood Levels, and world map and calendar events in The Bloodline."
/>
<ListHeader title="Mechanics" picture={data.picture}>
	How disciplines level up, what points buy, what armor does, what Blood Levels change, and where to
	find events on the world map and calendar.
</ListHeader>
<CardGrid
	rows={data.pictures.some(Boolean) ? 3 : 2}
	columns={balancedColumns(data.index.mechanics.length)}
	label="Mechanics"
>
	{#each data.index.mechanics as mechanic, index (mechanic.key)}{@const picture =
			data.pictures[index]}<Card
			href={entityPath(
				{
					kind: 'mechanic',
					key: mechanic.key,
					name: mechanic.name,
					slug: mechanic.slug,
					icon: null
				},
				data.kinds
			)!}
		>
			{#if picture}<img src={picture} alt="" width="1600" height="900" loading="lazy" />{/if}
			<h2 class="card-head">{mechanic.name}</h2>
			<p class="card-text">{plainText(mechanic.intro)}</p>
		</Card>{/each}
</CardGrid>

<style>
	/* The picture fills the head of its card, so it takes back the card's inset. */
	img {
		width: calc(100% + 2 * var(--inset));
		max-width: none;
		height: auto;
		margin: calc(-1 * var(--inset)) calc(-1 * var(--inset)) 0;
		aspect-ratio: 5 / 2;
		border-radius: var(--radius-top);
		object-fit: cover;
	}
	.card-head {
		margin: 0;
		font-size: var(--type-sub);
		line-height: var(--leading-heading);
	}
	.card-text {
		margin: 0;
		color: var(--text-muted);
	}
</style>
