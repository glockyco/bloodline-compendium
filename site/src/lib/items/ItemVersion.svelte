<script lang="ts">
	import Related from '#lib/guides/Related.svelte';
	import type { ComponentProps } from 'svelte';
	import OpenPage from '#lib/entity/OpenPage.svelte';
	import SourceSections from '#lib/entity/SourceSections.svelte';
	import UnconfirmedSources from '#lib/entity/UnconfirmedSources.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import Conditions from '#lib/Conditions.svelte';
	import BugsSection from '#lib/entity/BugsSection.svelte';
	import HarvestSection from '#lib/entity/HarvestSection.svelte';
	import Section from '#lib/ui/Section.svelte';
	import ItemDetails from '#lib/items/ItemDetails.svelte';
	import PaymentTables from './PaymentTables.svelte';
	import ConsoleCommand from '#lib/items/ConsoleCommand.svelte';
	import OnHitEffects from '#lib/items/OnHitEffects.svelte';
	import { pageRows } from '#lib/items/game-card.js';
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
	import PartWeapons from '#lib/items/PartWeapons.svelte';
	import ItemComparison from '#lib/items/ItemComparison.svelte';
	import type { PageData } from '../../routes/items/[slug]/$types.js';
	let {
		related,
		item,
		offer,
		compared,
		idPrefix = ''
	}: {
		related: ComponentProps<typeof Related>['links'];
		item: { uses: ItemUseRow[] } & ItemPage;
		offer?: string | null;
		/** How the item compares with others of its kind and, for a weapon part, the weapons it goes into. */
		compared: PageData['comparisons'][string];
		idPrefix?: string;
	} = $props();
	const { details, projectileGroups } = $derived(pageRows(item));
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
	const sourcesTitle = $derived(recipes.length ? 'Other Ways to Get It' : 'How to Get It');
	// Gear is worn or wielded, and a recipe that takes it is the exception.
	const gear = $derived(item.category.slug === 'weapon' || item.category.slug === 'armor');
	// A few uses say what an item is for and come first. Many are a list to search, so getting the item leads.
	const usesFirst = $derived(!gear && uses.length <= 10);
	function useLabel(kind: SourceKind): string {
		return useHeadings[kind] ?? sourceHeadings[kind];
	}
	/** The level a use needs and how many of the item it takes. */
	function needs(use: ItemUseRow): string {
		const uses = `uses ${formatNumber(use.quantity)}`;
		return use.level == null
			? uses.charAt(0).toUpperCase() + uses.slice(1)
			: `Level ${formatNumber(use.level)}, ${uses}`;
	}
</script>

{#snippet recipeSection()}{#if recipes.length}
		<Section
			id={idPrefix + 'recipes'}
			title={recipes.length === 1 ? 'Recipe' : 'Recipes'}
			count={recipes.length > 1 ? recipes.length : undefined}
		>
			{#each recipes as source, index (source.relationId)}<RecipeLine
					{source}
					id={`${idPrefix}recipe-${index + 1}`}
				/>{/each}
		</Section>{/if}{/snippet}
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
			{#if !shownUses.length}<p class="muted">
					No use matches these filters. Change or clear a filter to see more.
				</p>{:else}<Gallery items={shownUses} kind="icons" label="Used for">
					{#snippet children(use: ItemUseRow)}<div
							data-relation-id={use.relationId}
							data-relation-direction="outgoing"
						>
							<Figure
								entity={use.item}
								picture={{ shape: 'icon', icon: use.item.icon ?? null }}
								line={use.profession?.name ?? useLabel(use.kind)}
							>
								{#snippet more()}<span>{needs(use)}</span><Conditions
										conditions={use.conditions}
									/>{/snippet}
							</Figure>
						</div>{/snippet}
				</Gallery>{/if}
		</Section>{/if}{/snippet}
{#snippet rest()}<HarvestSection harvests={item.harvests ?? []} {idPrefix} />
	{#if payments.length}<PaymentTables {payments} currency={item.name} {idPrefix} {offer} />{/if}
	<Related links={related} {idPrefix} />
	<ConsoleCommand command={item.consoleCommand ?? null} id={idPrefix + 'console'} />
	<UnconfirmedSources sources={item.sources} {idPrefix} itemPage />
	<BugsSection notes={item.notes} facts={item.facts} name={item.name} {idPrefix} />{/snippet}

{#snippet unknownSource()}<Section id={idPrefix + 'how-to-get-it'} title="How to Get It">
		<p>{statusSentence[item.status]}</p>
	</Section>{/snippet}
{#snippet sources()}<SourceSections
		{offer}
		sources={item.sources}
		{idPrefix}
		itemPage
		grouped={sourcesTitle}
	/>{/snippet}
{#snippet comparison()}{#if compared.comparison}{#key compared.comparison.own.key}<ItemComparison
				{...compared.comparison}
				id={idPrefix + 'comparison'}
			/>{/key}{/if}{/snippet}

<OpenPage>
	{#if details.length || projectileGroups?.length}<Section
			id={idPrefix + 'details'}
			title="Details"
		>
			<ItemDetails
				rows={details}
				{projectileGroups}
				charged={item.facts.find((fact) => fact.stat === 'chargedBodyHitDamage')}
				wide
			/>
		</Section>{/if}
	<OnHitEffects effects={item.onHitEffects} id={idPrefix + 'on-hit-effects'} />
	{#if compared.weapons.length}
		{#if unsourced}{@render unknownSource()}{/if}
		<div class:pair={compared.weapons.length === 1 && recipes.length}>
			{@render recipeSection()}
			<PartWeapons weapons={compared.weapons} id={idPrefix + 'used-in'} />
		</div>
		{@render comparison()}
		{@render sources()}
		{@render usedFor()}
	{:else}
		{#if usesFirst}{@render usedFor()}{/if}
		{#if unsourced}{@render unknownSource()}{:else}{@render recipeSection()}{@render sources()}{/if}
		{@render comparison()}
		{#if !usesFirst}{@render usedFor()}{/if}
	{/if}

	{@render rest()}
</OpenPage>

<style>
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
</style>
