<script lang="ts">
	import SeoHead from '#lib/SeoHead.svelte';
	import CreatureBust from '#lib/creatures/CreatureBust.svelte';
	import CreatureGalleryCard from '#lib/creatures/CreatureGalleryCard.svelte';
	import { kindPath } from '#lib/entities.js';
	import { formatNumber, plural } from '#lib/format.js';
	import EntityList from '#lib/list/EntityList.svelte';
	import type { FixedDisplay, ListModel, ListRow } from '#lib/list/state.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';

	let { data } = $props();
	let gallery = $state(false);

	type Row = (typeof data.creatures)[number] & ListRow & { base: number | null };
	const rows = $derived(
		data.creatures.map((creature): Row => ({
			...creature,
			base: creature.vitals?.level.level ?? null,
			status: creature.unconfirmed ? 'unplaced' : 'placed',
			category: 'creature',
			cells: {},
			placeSources: [],
			facets: { place: creature.placeNames, level: creature.levels.map(String) }
		}))
	);
	const level = (row: Row) => (row.base === null ? 'Unknown' : `${formatNumber(row.base)}+`);
	const columns: FixedDisplay<Row>[] = [
		{ id: 'base', label: 'Level', numeric: true, position: 'start', text: level },
		{
			id: 'places',
			label: 'Places',
			numeric: true,
			position: 'start',
			text: (row) => formatNumber(row.places)
		},
		{
			id: 'drops',
			label: 'Drops',
			numeric: true,
			position: 'start',
			text: (row) => formatNumber(row.drops)
		}
	];
	const model = $derived<ListModel<Row>>({
		columns: [],
		fixed: columns,
		facets: [
			{
				id: 'place',
				label: 'Place',
				categories: [],
				labels: {},
				values: [...new Set(rows.flatMap(({ placeNames }) => placeNames))].sort((a, b) =>
					a.localeCompare(b, 'en')
				)
			},
			{ id: 'level', label: 'Creature Level', categories: [], labels: {}, values: [] }
		]
	});
	const levelSummary = $derived.by(() => {
		let lowest = Infinity;
		let highest = -Infinity;
		for (const { levels } of data.creatures) {
			for (const level of levels) {
				lowest = Math.min(lowest, level);
				highest = Math.max(highest, level);
			}
		}
		return lowest === Infinity
			? ''
			: lowest === highest
				? `, at level ${formatNumber(lowest)}`
				: `, from level ${formatNumber(lowest)} to level ${formatNumber(highest)}`;
	});
	const endGroup = { title: 'Not Placed Anywhere', contains: (row: Row) => row.unconfirmed };
	const phoneFacts = (row: Row) =>
		`${row.base === null ? 'Level unknown' : `Level ${level(row)}`} · ${plural(row.places, 'place', 'places')} · ${plural(row.drops, 'drop', 'drops')}`;
	const reveal = {
		show: (count: string) => `Show ${count} Unplaced Creatures`,
		hide: 'Hide Unplaced Creatures'
	};
</script>

<SeoHead
	title="Creatures | The Bloodline Compendium"
	description="Every creature in The Bloodline, with what it drops and where it lives."
/>

<header class="creature-index-header">
	<h1>Creatures</h1>
	<div class="view-switch" role="group" aria-label="Creature view">
		<button type="button" aria-pressed={!gallery} onclick={() => (gallery = false)}>Table</button>
		<button type="button" aria-pressed={gallery} onclick={() => (gallery = true)}>Gallery</button>
	</div>
	<p class="muted">
		{plural(data.creatures.length, 'creature', 'creatures')}{levelSummary}{#if !gallery}, in {plural(
				data.placeCount,
				'place',
				'places'
			)}{/if}.
	</p>
</header>

<div class="bestiary-results">
	<EntityList
		{rows}
		{model}
		noun={{ one: 'creature', many: 'creatures', column: 'Creature' }}
		fixed={() => columns}
		alternate={gallery ? galleryRows : undefined}
		rangeFacet="level"
		statusNotes={{ unplaced: 'Not placed anywhere' }}
		{reveal}
		valueLabel={(facet, value) => facet.labels[value] ?? value}
		{endGroup}
		path={(query) => kindPath('creature', data.kinds, query)!}
	>
		{#snippet name(row, meta, note)}
			<div class="entry">
				<CreatureBust image={row.image} />
				<div class="identity">
					<EntityLink
						entity={{ kind: 'creature', key: row.key, name: row.name, slug: row.slug, icon: null }}
					/>
					{#if meta}<span class="facts">{phoneFacts(row)}</span>{/if}
					{#if note}<small>{note}</small>{/if}
				</div>
			</div>
		{/snippet}
	</EntityList>
</div>

{#snippet galleryRows(shown: Row[])}
	<ul class="gallery">
		{#each shown as creature (creature.key)}<li><CreatureGalleryCard {creature} /></li>{/each}
	</ul>
{/snippet}

<style>
	.creature-index-header {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--gap-inline);
		padding-block-end: var(--gap-block);
		margin-block-end: var(--gap-section);
		border-bottom: var(--border-width) solid var(--border);
	}
	.creature-index-header p {
		grid-column: 1 / -1;
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.view-switch {
		display: inline-flex;
		gap: var(--gap-line);
		padding: var(--inset-line);
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-1);
		background: var(--surface-panel);
	}
	.view-switch button {
		min-height: var(--size-control-compact);
		padding-inline: var(--inset-cell);
		border-color: transparent;
		background: transparent;
	}
	.view-switch button[aria-pressed='true'] {
		border-color: var(--border-control);
		background: var(--surface-hover);
		color: var(--accent);
	}
	.gallery {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(var(--size-tile), 46%), 1fr));
		gap: var(--gap-block);
		padding: 0;
		margin: 0;
		list-style: none;
	}
	.gallery li {
		min-width: 0;
	}
	.entry {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
	}
	.identity {
		display: grid;
		justify-items: start;
		min-width: 0;
	}
	.identity small {
		margin: 0;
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
		.bestiary-results :global(.list:not(:has(.empty))) {
			border: 0;
			background: transparent;
		}
		.bestiary-results :global(tbody tr) {
			border: var(--border-width) solid var(--border);
			border-radius: var(--radius-1);
			background: var(--surface-panel);
		}
		.bestiary-results :global(tbody tr + tr) {
			margin-block-start: var(--gap-inline);
		}
		.facts {
			display: block;
		}
	}
</style>
