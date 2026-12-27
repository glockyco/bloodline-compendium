<script lang="ts">
	import ListHeader from '#lib/ui/ListHeader.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import CreatureBust from '#lib/creatures/CreatureBust.svelte';
	import { kindPath } from '#lib/entities.js';
	import { formatNumber, plural } from '#lib/format.js';
	import EntityList from '#lib/list/EntityList.svelte';
	import type { FixedDisplay, ListModel, ListRow } from '#lib/list/state.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import { PawPrint } from '@lucide/svelte';
	import ViewSwitch from '#lib/list/ViewSwitch.svelte';

	let { data } = $props();
	let gallery = $state(true);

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
	description="All creatures in The Bloodline: levels, places and drops."
/>

<ListHeader title="Creatures">
	{#snippet actions()}<ViewSwitch bind:gallery label="Creature view" />{/snippet}
</ListHeader>

<div class="bestiary-results" data-list-results>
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

{#snippet galleryRows(shown: Row[])}<Gallery items={shown} kind="figures" label="Creatures" whole>
		{#snippet children({ key, name, slug, image, vitals }: Row)}<Figure
				entity={{ kind: 'creature', key, name, slug, icon: null }}
				picture={image
					? { shape: 'creature', portrait: image }
					: { shape: 'symbol', symbol: PawPrint }}
				line={vitals
					? `Level ${formatNumber(vitals.level.level)}+, ${formatNumber(vitals.level.health)} health`
					: 'Level unknown'}
			/>{/snippet}
	</Gallery>{/snippet}

<style>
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
