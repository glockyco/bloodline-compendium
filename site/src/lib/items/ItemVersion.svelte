<script lang="ts">
	import Related from '#lib/guides/Related.svelte';
	import type { ComponentProps } from 'svelte';
	import { alignSide } from '#lib/ui/align-side.js';
	import SourceSections from '#lib/entity/SourceSections.svelte';
	import UnconfirmedSources from '#lib/entity/UnconfirmedSources.svelte';
	import RelationTable from '#lib/RelationTable.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Conditions from '#lib/Conditions.svelte';
	import BugsSection from '#lib/entity/BugsSection.svelte';
	import HarvestSection from '#lib/entity/HarvestSection.svelte';
	import Section from '#lib/ui/Section.svelte';
	import ItemTooltip from '#lib/items/ItemTooltip.svelte';
	import ItemDetails from '#lib/items/ItemDetails.svelte';
	import PaymentTables from './PaymentTables.svelte';
	import ConsoleCommand from '#lib/items/ConsoleCommand.svelte';
	import ItemModel from '#lib/items/ItemModel.svelte';
	import OnHitEffects from '#lib/items/OnHitEffects.svelte';
	import { detailRows } from '#lib/items/game-card.js';
	import { sourceHeadings } from '#lib/labels.js';
	import {
		recipeKinds,
		sortSources,
		useHeadings,
		type ItemUseRow
	} from '#lib/items/acquisition.js';
	import RecipeLine from '#lib/items/RecipeLine.svelte';
	import { formatNumber } from '#lib/format.js';
	import type { ItemPage, SourceKind } from '#lib/site-data.js';
	import { statusSentence } from '#lib/items/describe.js';
	import { isOpenLayout } from '#lib/items/layout.js';
	import PartWeapons from '#lib/items/PartWeapons.svelte';
	import PartComparison from '#lib/items/PartComparison.svelte';
	import type { PageData } from '../../routes/items/[slug]/$types.js';
	let {
		related,
		item,
		offer,
		part,
		idPrefix = ''
	}: {
		related: ComponentProps<typeof Related>['links'];
		item: { uses: ItemUseRow[] } & ItemPage;
		offer?: string | null;
		/** The weapons the item goes into and how it compares, when it is a weapon part. */
		part?: PageData['parts'][string];
		idPrefix?: string;
	} = $props();
	// Details keep mixed projectile hits together beside the game card.
	const details = $derived(detailRows(item.facts, item.projectileGroups));
	const confirmedSources = $derived(item.sources.filter((source) => !source.unconfirmed));
	// Recipes show as recipe lines of their own, smithing first as the source sections order their kinds.
	const recipes = $derived(
		(Object.keys(sourceHeadings) as SourceKind[])
			.filter((kind) => recipeKinds.has(kind))
			.flatMap((kind) => sortSources(confirmedSources.filter((source) => source.kind === kind)))
	);
	const sortedUses = $derived(
		[...item.uses].sort(
			(a, b) => a.item.name.localeCompare(b.item.name, 'en') || a.name.localeCompare(b.name, 'en')
		)
	);
	// A merchant that takes the item as payment sells something for it, which is not a recipe, so payments get their
	// own table with the merchant and the price. Uses run from the lowest level they need, as a crafter unlocks them,
	// and uses without a level follow.
	const uses = $derived(
		sortedUses
			.filter((use) => use.kind !== 'currencyShop')
			.sort((a, b) => (a.level ?? Infinity) - (b.level ?? Infinity))
	);
	const payments = $derived(sortedUses.filter((use) => use.kind === 'currencyShop'));
	// A long list of uses filters by product name, profession, product type and the level a player has.
	const useFilters = $derived(
		uses.length > 10
			? {
					professions: [
						...new Set(uses.map((use) => use.profession?.name ?? useLabel(use.kind)))
					].sort(),
					types: [
						...new Set(uses.map((use) => use.outputType).filter((value) => value != null))
					].sort(),
					leveled: uses.some((use) => use.level != null)
				}
			: null
	);
	let useName = $state('');
	let useProfession = $state('');
	let useType = $state('');
	let useLevel = $state<number | null>(null);
	const shownUses = $derived.by(() => {
		const needle = useName.trim().toLocaleLowerCase('en');
		return uses.filter(
			(use) =>
				(!needle || use.item.name.toLocaleLowerCase('en').includes(needle)) &&
				(!useProfession || (use.profession?.name ?? useLabel(use.kind)) === useProfession) &&
				(!useType || use.outputType === useType) &&
				(useLevel == null || (use.level ?? 0) <= useLevel)
		);
	});
	// An item without a confirmed way to get it says so, which every source section would otherwise answer.
	const unsourced = $derived(!confirmedSources.length);
	// Effects are worded, so they keep a section of their own below the figures at the top of an open page.
	const effects = $derived(details.filter((row) => row.prose));
	const sourcesTitle = $derived(recipes.length ? 'Other Ways to Get It' : 'How to Get It');
	// Getting and using a material stand side by side when both are long. A short use comes first instead.
	const sideBySide = $derived(uses.length > 10 && confirmedSources.length > 0);
	function useLabel(kind: SourceKind): string {
		return useHeadings[kind] ?? sourceHeadings[kind];
	}
</script>

{#snippet recipeSection()}{#if recipes.length}<div class="recipes">
			<Section
				id={idPrefix + 'recipes'}
				title={recipes.length === 1 ? 'Recipe' : 'Recipes'}
				count={recipes.length > 1 ? recipes.length : undefined}
			>
				{#each recipes as source, index (source.relationId)}<RecipeLine
						{source}
						id={`${idPrefix}recipe-${index + 1}`}
					/>{/each}
			</Section>
		</div>{/if}{/snippet}
{#snippet usedFor()}{#if uses.length}<Section
			id={idPrefix + 'used-for'}
			title="Used For"
			count={shownUses.length}
			line={shownUses.length < uses.length
				? `${formatNumber(shownUses.length)} of ${formatNumber(uses.length)} uses ${shownUses.length === 1 ? 'matches' : 'match'} the filters.`
				: undefined}
		>
			{#if useFilters}<div class="use-filters">
					<label>
						<span class="field-label">Name</span><input
							type="search"
							bind:value={useName}
							placeholder="Find what it makes"
						/>
					</label>
					{#if useFilters.professions.length > 1}<label>
							<span class="field-label">Profession</span><select bind:value={useProfession}>
								<option value="">
									All
								</option>{#each useFilters.professions as profession (profession)}<option
										value={profession}
									>
										{profession}
									</option>{/each}
							</select>
						</label>{/if}
					{#if useFilters.types.length > 1}<label>
							<span class="field-label">Type</span><select bind:value={useType}>
								<option value="">All</option>{#each useFilters.types as type (type)}<option
										value={type}
									>
										{type}
									</option>{/each}
							</select>
						</label>{/if}
					{#if useFilters.leveled}<label>
							<span class="field-label">Up to level</span><input
								type="number"
								inputmode="numeric"
								min="0"
								placeholder="Any level"
								bind:value={useLevel}
							/>
						</label>{/if}
				</div>{/if}
			{#if !shownUses.length}<p class="surface muted">
					No use matches these filters. Change or clear a filter to see more.
				</p>{:else}<RelationTable
					items={shownUses}
					label="Used for"
					previewRows={isOpenLayout(item) && sideBySide ? 14 : undefined}
					headings={['Item', 'Made or Earned By', 'Quantity']}
					numeric={[false, true]}
				>
					{#snippet row(use, index)}<tr
							id={`${idPrefix}use-${index + 1}`}
							data-relation-id={use.relationId}
							data-relation-direction="outgoing"
						>
							<td>
								<EntityLink entity={use.item} icon /><Conditions conditions={use.conditions} />
							</td><td>
								<span>
									{#if use.profession}<EntityLink entity={use.profession} />{:else}{useLabel(
											use.kind
										)}{/if}{#if use.level != null}{`, level ${formatNumber(use.level)}`}{/if}
								</span>
							</td><td class="numeric">{formatNumber(use.quantity)}</td>
						</tr>{/snippet}
				</RelationTable>{/if}
		</Section>{/if}{/snippet}
{#snippet rest()}<HarvestSection harvests={item.harvests ?? []} {idPrefix} />
	{#if payments.length}<PaymentTables {payments} currency={item.name} {idPrefix} {offer} />{/if}
	<Related links={related} {idPrefix} />
	<ConsoleCommand command={item.consoleCommand ?? null} id={idPrefix + 'console'} />
	<UnconfirmedSources sources={item.sources} {idPrefix} itemPage />
	<BugsSection notes={item.notes} facts={item.facts} name={item.name} {idPrefix} />{/snippet}

{#if isOpenLayout(item)}
	<div class="open-page" data-pagefind-ignore="all">
		{#if part}
			{#if unsourced}<Section id={idPrefix + 'how-to-get-it'} title="How to Get It">
					<p>{statusSentence[item.status]}</p>
				</Section>{/if}
			<div class:pair={part.weapons.length === 1 && recipes.length}>
				{@render recipeSection()}
				<PartWeapons weapons={part.weapons} id={idPrefix + 'used-in'} />
			</div>
			{#if part.own && part.comparison && part.profession && part.level != null}{#key part.own.key}<PartComparison
						own={part.own}
						kind={part.kind}
						profession={part.profession}
						start={part.level}
						first={part.comparison}
						id={idPrefix + 'comparison'}
					/>{/key}{/if}
			<SourceSections {offer} sources={item.sources} {idPrefix} itemPage grouped={sourcesTitle} />
			{@render usedFor()}
		{:else}
			{#if effects.length}<Section id={idPrefix + 'details'} title="Details">
					<ItemDetails rows={effects} wide />
				</Section>{/if}
			{#if !sideBySide}{@render usedFor()}{/if}
			{#if unsourced}<Section id={idPrefix + 'how-to-get-it'} title="How to Get It">
					<p>{statusSentence[item.status]}</p>
				</Section>{:else}<div class:pair={sideBySide} class:long={sideBySide}>
					<div class="column">
						{@render recipeSection()}
						<SourceSections
							{offer}
							sources={item.sources}
							{idPrefix}
							itemPage
							grouped={sourcesTitle}
						/>
					</div>
					{#if sideBySide}<div class="column">{@render usedFor()}</div>{/if}
				</div>{/if}
		{/if}

		{@render rest()}
	</div>
{:else}
	<div class="detail-layout" use:alignSide>
		<div class="answer" data-main data-pagefind-ignore="all">
			<ItemModel name={item.name} renders={item.renders} />
			{#if details.length || item.projectileGroups?.length}<Section
					id={idPrefix + 'details'}
					title="Details"
				>
					<div class="surface detail-surface">
						<ItemDetails
							rows={details}
							projectileGroups={item.projectileGroups}
							charged={item.facts.find((fact) => fact.stat === 'chargedBodyHitDamage')}
							wide
						/>
					</div>
				</Section>{/if}
			<OnHitEffects effects={item.onHitEffects} id={idPrefix + 'on-hit-effects'} />
			<!-- The ways to get an item follow as their own sections, and only an item without one says so here. -->
			{#if unsourced}<Section id={idPrefix + 'how-to-get-it'} title="How to Get It">
					<p class="surface">{statusSentence[item.status]}</p>
				</Section>{/if}
		</div>
		<aside class="item-side" data-side aria-label="Game card">
			<ItemTooltip {item} details={false} />
		</aside>
		<div class="item-relations" data-main data-pagefind-ignore="all">
			{@render recipeSection()}
			<SourceSections {offer} sources={item.sources} {idPrefix} itemPage />
			{@render usedFor()}
			{@render rest()}
		</div>
	</div>
{/if}

<style>
	.open-page,
	.column {
		display: grid;
		gap: var(--gap-section);
		min-width: 0;
	}
	.open-page > div:not(.pair) {
		display: grid;
		gap: var(--gap-page);
		min-width: 0;
	}
	.open-page {
		container-type: inline-size;
		gap: var(--gap-page);
		margin-top: var(--gap-section);
	}
	.pair {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		gap: var(--gap-section) var(--gap-page);
	}
	@container (width < 40rem) {
		.pair {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	/* Two tables need more room side by side than a recipe and a sentence. */
	@container (width < 64rem) {
		.long {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	/* The page has no boxes, so rows start at its edge and lines divide them. */
	.open-page :global(:is(.relation-panel, .recipe, .surface, .sources)) {
		padding: 0;
		border: 0;
		border-radius: 0;
		background: none;
	}
	.open-page :global(.relation-panel :is(th, td):first-child),
	.open-page :global(.sources > li) {
		padding-left: 0;
	}
	.open-page :global(.relation-panel :is(th, td):last-child),
	.open-page :global(.sources > li) {
		padding-right: 0;
	}
	.open-page :global(:is(.more-toggle, .bug-rows li)) {
		padding-inline: 0;
	}
	@container (width >= 64rem) {
		.long :global(.use-filters) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	/* Stacked rows start and end at the page's edge like the rest. */
	@container (width < 32rem) {
		.open-page :global(.relation-panel .stacked tr > :is(th, td)) {
			padding-inline: 0;
		}
	}
	.open-page :global(.relation-panel .group-heading th) {
		background: none;
	}
</style>
