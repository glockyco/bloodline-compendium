<script lang="ts">
	import { page } from '$app/state';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import Chance from '#lib/ui/Chance.svelte';
	import Hint from '#lib/ui/Hint.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Section from '#lib/ui/Section.svelte';
	import RelationTable from '#lib/RelationTable.svelte';
	import Conditions from '#lib/Conditions.svelte';
	import { formatAmount, pluralName } from '#lib/items/acquisition.js';
	import { eventLabels } from '#lib/labels.js';
	import type { CreaturePage, EntityKindDefinition } from '#lib/site-data.js';
	import CreatureStats from './CreatureStats.svelte';
	import CreatureAttacks from './CreatureAttacks.svelte';
	import FightFacts from './FightFacts.svelte';
	import { behaviourFacts, defenceFacts, type LevelOutcome } from './fight.js';
	/**
	 * A creature's page, in the order a player needs it before a fight: its figures at a level, its defences, its
	 * attacks, how it behaves, the quests a kill counts for, what it drops and where it lives.
	 */
	let { creature, kinds }: { creature: CreaturePage; kinds: EntityKindDefinition[] } = $props();
	let level = $state<LevelOutcome>();
	const reference = $derived({
		kind: creature.kind,
		key: creature.key,
		name: creature.name,
		slug: creature.slug,
		icon: null
	});
	const drops = $derived(creature.drops);
	// Classes of one name can live in different areas, so rows name their areas when they differ.
	const varied = $derived(
		drops.some(
			(drop) =>
				JSON.stringify([drop.places, drop.events]) !==
				JSON.stringify([drops[0].places, drops[0].events])
		)
	);
	const showAmount = $derived(
		drops.some((drop) => drop.amount && (drop.amount.min !== 1 || drop.amount.max !== 1))
	);
	const headings = $derived(['Item', 'Chance per Kill', ...(showAmount ? ['Quantity'] : [])]);
	const eventLines = $derived(
		(Object.keys(eventLabels) as (keyof typeof eventLabels)[])
			.map((kind) => ({ kind, events: creature.events.filter((event) => event.kind === kind) }))
			.filter((line) => line.events.length)
	);
	// Where classes of one name differ, the page describes those a player meets in the most places. How to show the
	// others is task 3.5.
	const variants = $derived(creature.fight?.variants ?? []);
	const variant = $derived(
		variants.toSorted(
			(a, b) => b.places.length + b.events.length - (a.places.length + a.events.length)
		)[0]
	);
	const defences = $derived(variant ? defenceFacts(variant, page.data.links ?? {}) : []);
	const behaviour = $derived(variant ? behaviourFacts(variant) : []);
	const description = $derived(
		`${creature.name} in The Bloodline: its health, armor and rewards at each level, its defences and attacks, what it drops with the chance of each item per kill, and where to find it.`
	);
</script>

<EntityPage
	entity={reference}
	{kinds}
	title={`${creature.name}, Creature`}
	{description}
	icon={null}
	detail="Creature"
>
	<header class="item-heading">
		<div>
			<h1 data-game>{creature.name}</h1>
			{#if creature.unconfirmed}<p class="line">
					No creature of this kind is placed anywhere in the world, so what it drops is not
					confirmed.
				</p>{/if}
		</div>
	</header>
	<div class="item-relations" data-pagefind-ignore="all">
		{#if variant?.levels}<CreatureStats
				levels={variant.levels}
				armor={variant.armor}
				guard={variant.guard}
				scope={variants.length > 1 ? scope : undefined}
				onlevel={(row) => (level = row)}
			/>{/if}
		{#if variant}
			<FightFacts id="defences" title="Defences" facts={defences} />
			<CreatureAttacks {variant} {level} name={creature.name} />
			<FightFacts id="behaviour" title="Behaviour" facts={behaviour} />
			{#if variant.quests.length}<Section
					id="quests"
					title="Counts For"
					count={variant.quests.length}
				>
					<ul class="surface quests">
						{#each variant.quests as entry (entry.objective)}<li>
								<EntityLink entity={entry.quest} />
							</li>{/each}
					</ul>
				</Section>{/if}
		{/if}
		{@render dropsSection()}
		{@render whereSection()}
	</div>
</EntityPage>

{#snippet scope()}
	<p class="muted scope">
		Some {pluralName(creature.name)} hit and take hits differently. These figures are for the ones in
		the most places.
	</p>
{/snippet}

{#snippet dropsSection()}
	{#if drops.length}<Section id="drops" title="Drops" count={drops.length}>
			<RelationTable items={drops} label="Items {creature.name} drops" {headings} collapse={false}
				>{#snippet row(drop, index)}<tr
						data-relation-id={drop.relationIds[0]}
						data-relation-direction="outgoing"
						><td
							><EntityLink
								entity={drop.item}
								icon
							/>{#each drop.relationIds.slice(1) as id (id)}<span
									data-relation-id={id}
									data-relation-direction="outgoing"
								></span>{/each}<Conditions conditions={drop.conditions} />{#if varied}<p
									class="source-places"
								>
									{#if drop.places.length}{#each drop.places as place, at (place.key ?? place.name)}{at
												? ', '
												: ''}<EntityLink
												entity={place}
											/>{/each}{:else if !drop.events.length}Location unknown{/if}{#each drop.events as event, at (event.name)}{at ||
										drop.places.length
											? ', '
											: ''}<EntityLink entity={event.page}>{event.name}</EntityLink>{/each}
								</p>{/if}{#each drop.notes as note (note)}<p class="source-places">
									{note}
								</p>{/each}</td
						><td class="numeric"
							>{#if drop.odds?.chance != null}<Chance
									min={drop.odds.chance}
									max={drop.odds.highestChance ?? drop.odds.chance}
									id={`drop-${index + 1}-chance`}
								/>{:else if drop.odds?.unknown}<Hint
									text="Unknown"
									hint={drop.odds.unknown}
									id={`drop-${index + 1}-chance`}
									soft
								/>{:else}<span class="muted">Unknown</span>{/if}</td
						>{#if showAmount}<td class="numeric"
								>{drop.amount ? formatAmount(drop.amount) : 'Unknown'}</td
							>{/if}</tr
					>{/snippet}</RelationTable
			>
		</Section>{/if}
{/snippet}

{#snippet whereSection()}
	<Section id="where" title="Where to Find It" count={creature.places.length || undefined}>
		<div class="surface">
			{#if creature.places.length}<p>
					{#each creature.places as place, index (place.key ?? place.name)}{index
							? ', '
							: ''}<EntityLink entity={place} />{/each}
				</p>{:else}<p class="muted">Location unknown</p>{/if}
			{#each eventLines as line (line.kind)}<p>
					{eventLabels[line.kind][line.events.length === 1 ? 0 : 1] +
						' '}{#each line.events as event, index (event.name)}{index ? ', ' : ''}<EntityLink
							entity={event.page}>{event.name}</EntityLink
						>{/each}
				</p>{/each}
		</div>
	</Section>
{/snippet}

<style>
	.scope {
		margin: 0;
		font-size: var(--type-meta);
	}
	/* The quests read as lines of the surface, as Where to Find It does, without bullets outside its inset. */
	.quests {
		display: grid;
		gap: var(--gap-line);
		margin: 0;
		padding: var(--inset);
		list-style: none;
	}
</style>
