<script lang="ts">
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import Section from '#lib/ui/Section.svelte';
	import { formatNumber } from '#lib/format.js';
	import type { Good } from './goods.js';
	/** Items a player can get at a place, each as its picture with who has it. Many of them can be filtered. */
	let {
		id,
		title,
		goods,
		plurals,
		giver = $bindable('')
	}: {
		id: string;
		title: string;
		goods: Good[];
		/** A kind of item in the plural, by its slug. */
		plurals: Record<string, string>;
		/** The person whose items show, by name. */
		giver?: string;
	} = $props();
	const givers = $derived(
		[...new Set(goods.flatMap(({ givers }) => givers))].toSorted((a, b) => a.localeCompare(b, 'en'))
	);
	const kinds = $derived(
		[...new Map(goods.map(({ category }) => [category.slug, category.name]))]
			.map(([slug, name]) => ({ slug, label: plurals[slug] ?? name }))
			.toSorted((a, b) => a.label.localeCompare(b.label, 'en'))
	);
	let query = $state('');
	let kind = $state('');
	const shown = $derived.by(() => {
		const needle = query.trim().toLocaleLowerCase('en');
		return goods.filter(
			({ item, category, givers }) =>
				(!needle || item.name.toLocaleLowerCase('en').includes(needle)) &&
				(!kind || category.slug === kind) &&
				(!giver || givers.includes(giver))
		);
	});
</script>

<Section {id} {title} count={shown.length}>
	{#if goods.length > 21}<div class="use-filters filters">
			<label>
				<span class="field-label">Name</span><input
					type="search"
					bind:value={query}
					placeholder="Find an item"
				/>
			</label>
			{#if kinds.length > 1}<label>
					<span class="field-label">Kind</span><select bind:value={kind}>
						<option value="">All</option>
						{#each kinds as { slug, label } (slug)}<option value={slug}>{label}</option>{/each}
					</select>
				</label>{/if}
			{#if givers.length > 1}<label>
					<span class="field-label">From</span><select bind:value={giver}>
						<option value="">Everyone</option>
						{#each givers as name (name)}<option value={name}>{name}</option>{/each}
					</select>
				</label>{/if}
		</div>
		<p class="sr-only" role="status">
			{formatNumber(shown.length)} of {formatNumber(goods.length)} items
		</p>{/if}
	{#if shown.length}<Gallery items={shown} kind="icons" label={title}>
			{#snippet children({ item, line, relationIds }: Good)}<div
					data-relation-id={relationIds.join(' ') || undefined}
					data-relation-direction={relationIds.length ? 'outgoing' : undefined}
				>
					<Figure
						entity={item}
						picture={{ shape: 'icon', icon: item.icon ?? null }}
						line={giver || line}
					/>
				</div>{/snippet}
		</Gallery>{:else}<p class="muted">
			Nothing matches these filters. Change or clear a filter to see more.
		</p>{/if}
</Section>

<style>
	/* The controls stand further from the tiles than from each other. */
	.filters {
		margin-bottom: var(--gap-group-extra);
	}
</style>
