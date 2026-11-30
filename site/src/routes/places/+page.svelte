<script lang="ts">
	import SeoHead from '#lib/SeoHead.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import EntityList from '#lib/list/EntityList.svelte';
	import ViewSwitch from '#lib/list/ViewSwitch.svelte';
	import type { FixedDisplay, ListModel, ListRow } from '#lib/list/state.js';
	import DestinationCard from '#lib/places/DestinationCard.svelte';
	import SceneImage from '#lib/places/SceneImage.svelte';
	import { kindPath } from '#lib/entities.js';
	import { formatNumber, plural } from '#lib/format.js';
	import { placeSections } from '#lib/labels.js';
	let { data } = $props();
	let gallery = $state(false);

	type Place = (typeof data.places)[number];
	type Row = Place & ListRow & Record<string, unknown>;
	const rows = $derived(
		data.places.map(
			(place): Row => ({
				...place,
				...place.counts,
				status: 'placed',
				category: 'place',
				cells: {},
				placeSources: [],
				facets: {
					has: [
						...placeSections.filter(({ id }) => place.counts[id]).map(({ title }) => title),
						...(place.lessons ? ['Skills to Learn'] : []),
						...(place.events ? ['Events'] : [])
					]
				}
			})
		)
	);
	// A column for each of the four sections the most places have, in the place page's order. The rest stay in the
	// filter, since a column for each would not fit beside it.
	const shown = placeSections.filter(({ id }) =>
		['people', 'creatures', 'resources', 'containers'].includes(id)
	);
	const columns: FixedDisplay<Row>[] = shown.map(({ id, title }) => ({
		id,
		label: title,
		numeric: true,
		position: 'start',
		text: (row) => (row[id] ? formatNumber(Number(row[id])) : '')
	}));
	const model: ListModel<Row> = {
		columns: [],
		fixed: columns,
		facets: [
			{
				id: 'has',
				label: 'What Is There',
				categories: [],
				labels: {},
				values: [...placeSections.map(({ title }) => title), 'Skills to Learn', 'Events']
			}
		]
	};
	// What a phone shows under the name, and a gallery card under its scene: the counts the table shows.
	const facts = (row: Row) =>
		shown.filter(({ id }) => row[id]).map(({ id, noun }) => plural(Number(row[id]), ...noun));
</script>

<SeoHead
	title="Places | The Bloodline Compendium"
	description="Every place in The Bloodline, with its merchants, creatures, containers and the items each gives."
/>
<header class="place-index-header">
	<h1>Places</h1>
	<ViewSwitch bind:gallery label="Place view" />
	<p class="muted">
		{plural(data.places.length, 'place', 'places')}, with who and what is there.
	</p>
</header>
<div class="place-results" data-list-results>
	<EntityList
		{rows}
		{model}
		noun={{ one: 'place', many: 'places', column: 'Place' }}
		fixed={() => columns}
		alternate={gallery ? galleryRows : undefined}
		statusNotes={{}}
		reveal={{ show: (count) => `Show ${count} Places`, hide: 'Hide Places' }}
		valueLabel={(facet, value) => facet.labels[value] ?? value}
		path={(query) => kindPath('place', data.kinds, query)!}
	>
		{#snippet name(row, meta, note)}
			<div class="entry">
				<span class="thumb"><SceneImage kind="places" slug={row.slug} /></span>
				<div class="identity">
					<EntityLink
						entity={{ kind: 'place', key: row.key, name: row.name, slug: row.slug, icon: null }}
					/>
					{#if meta}<span class="facts">{facts(row).join(' · ')}</span>{/if}
					{#if note}<small>{note}</small>{/if}
				</div>
			</div>
		{/snippet}
	</EntityList>
</div>

{#snippet galleryRows(results: Row[])}
	<ul class="gallery">
		{#each results as place (place.key)}<li>
				<DestinationCard
					entity={{ kind: 'place', key: place.key, name: place.name, slug: place.slug, icon: null }}
					facts={facts(place)}
				/>
			</li>{/each}
	</ul>
{/snippet}

<style>
	.place-index-header {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--gap-inline);
		padding-block-end: var(--gap-block);
		margin-block-end: var(--gap-section);
		border-bottom: var(--border-width) solid var(--border);
	}
	.place-index-header p {
		grid-column: 1 / -1;
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.gallery {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(var(--size-card-narrow), 46%), 1fr));
		gap: var(--gap-block);
		padding: 0;
		margin: 0;
		list-style: none;
	}
	.gallery li {
		display: grid;
		min-width: 0;
	}
	/* Each row shows a small cut of the place's scene, as creature rows show a bust and item rows an icon. */
	.entry {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
	}
	.thumb {
		flex: none;
		overflow: hidden;
		block-size: var(--size-emblem);
		aspect-ratio: 16 / 9;
		border-radius: var(--radius-1);
		background: var(--surface-raised);
	}
	.thumb :global(img) {
		block-size: 100%;
	}
	.identity {
		display: grid;
		justify-items: start;
		min-width: 0;
	}
	small,
	.facts {
		color: var(--text-muted);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.facts {
		display: none;
	}
	@media (width < 40rem) {
		.place-results :global(.list:not(:has(.empty))) {
			border: 0;
			background: transparent;
		}
		.place-results :global(tbody tr) {
			border: var(--border-width) solid var(--border);
			border-radius: var(--radius-1);
			background: var(--surface-panel);
		}
		.place-results :global(tbody tr + tr) {
			margin-block-start: var(--gap-inline);
		}
		.facts {
			display: block;
		}
	}
</style>
