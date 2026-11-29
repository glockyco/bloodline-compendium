<script lang="ts">
	import { page } from '$app/state';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import { formatNumber } from '#lib/format.js';
	import { pluralName } from '#lib/items/acquisition.js';
	import type { CreaturePage, EntityKindDefinition } from '#lib/site-data.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import LinkedText from '#lib/ui/LinkedText.svelte';
	import CreatureStats from './CreatureStats.svelte';
	import CreatureDefences from './CreatureDefences.svelte';
	import CreaturePortraitCard from './CreaturePortraitCard.svelte';
	import CreatureTail from './CreatureTail.svelte';
	import { magicNames, type LevelOutcome } from './fight.js';

	let {
		creature,
		kinds
	}: {
		creature: CreaturePage;
		kinds: EntityKindDefinition[];
	} = $props();
	let selection = $state<{
		slug: CreaturePage['slug'];
		level: LevelOutcome;
		playerLevel?: number;
	}>();
	const current = $derived(selection?.slug === creature.slug ? selection : undefined);
	const level = $derived(current?.level);
	const playerLevel = $derived(current?.playerLevel);
	// Where creatures of the same name differ, describe the ones met in the most places.
	const variants = $derived(creature.fight?.variants ?? []);
	const variant = $derived(
		variants.toSorted(
			(a, b) => b.places.length + b.events.length - (a.places.length + a.events.length)
		)[0]
	);
	const ordinaryHit = $derived(
		variant?.ordinaryHit === 'damage' && level?.damage != null
			? `Ordinary hit: ${formatNumber(level.damage)} damage at level ${formatNumber(level.level)}.`
			: null
	);
	const defence = $derived.by(() => {
		if (!variant) return null;
		const { defences } = variant;
		if (
			defences.knockdown?.ragdoll &&
			!defences.knockdown.by.length &&
			defences.critSockets === 'human'
		)
			return { text: 'Knocked down only by a leg crit.' };
		if (defences.weaknesses?.length)
			return { text: `Weak to ${magicNames(defences.weaknesses, page.data.links)}.` };
		if (defences.knockdown?.by[0]) return { skill: defences.knockdown.by[0] };
		if (defences.resists?.length)
			return { text: `Resists ${magicNames(defences.resists, page.data.links)}.` };
		return null;
	});
	const description = $derived(
		`${creature.name} in The Bloodline: its health, armor and rewards at each level, its defences and attacks, what it drops with the chance of each item per kill, and where to find it.`
	);
</script>

<EntityPage
	entity={{
		kind: creature.kind,
		key: creature.key,
		name: creature.name,
		slug: creature.slug,
		icon: null
	}}
	{kinds}
	title={`${creature.name}, Creature`}
	{description}
	icon={null}
	detail="Creature"
>
	<div class="overview">
		<header class="page-heading">
			<h1 data-game>{creature.name}</h1>
			{#if creature.unconfirmed}<p class="muted">
					No creature of this kind is placed anywhere in the world, so what it drops is not
					confirmed.
				</p>{/if}
		</header>
		{#key creature.slug}
			<CreaturePortraitCard
				name={creature.name}
				sets={creature.portraits ?? []}
				hashes={variant?.portraitHashes}
				{level}
				{playerLevel}
				armor={variant?.armor ?? null}
				guard={variant?.guard ?? null}
			/>
		{/key}
		<div class="summary">
			{#key creature.slug}
				{#if variant?.levels}
					<CreatureStats
						levels={variant.levels}
						scope={variants.length > 1 ? scope : undefined}
						onlevel={(level, playerLevel) =>
							(selection = { slug: creature.slug, level, playerLevel })}
					/>
				{/if}
			{/key}
			<div class="surface fight-strip">
				{#if ordinaryHit || defence}
					<ul class="fight-facts" aria-label="Fight at a glance">
						{#if ordinaryHit}<li>{ordinaryHit}</li>{/if}
						{#if defence}
							<li>
								{#if defence.skill}<EntityLink entity={defence.skill} /> knocks it down.
								{:else if defence.text}<LinkedText text={defence.text} />{/if}
							</li>
						{/if}
					</ul>
				{/if}
				<nav aria-label="Creature page sections">
					<a href="#where">Where to Find It</a>
					{#if creature.drops.length}<a href="#drops">Drops</a>{/if}
				</nav>
			</div>
		</div>
	</div>
	<div class="item-relations" data-pagefind-ignore="all">
		{#if variant}<CreatureDefences {variant} portraits={creature.portraits ?? []} />{/if}
		{#key creature.slug}<CreatureTail {creature} {variant} {level} />{/key}
	</div>
</EntityPage>

{#snippet scope()}
	<p class="muted note">
		Some {pluralName(creature.name)} hit and take hits differently. These figures are for the ones in
		the most places.
	</p>
{/snippet}

<style>
	.overview {
		display: grid;
		grid-template-columns: minmax(0, 1fr) min(var(--size-item-side), 40%);
		grid-template-areas: 'title card' 'summary card';
		grid-template-rows: auto minmax(0, 1fr);
		align-items: start;
		gap: var(--gap-block) var(--gap-section);
		margin-block-end: var(--gap-section);
	}
	.overview > :global(aside) {
		grid-area: card;
	}
	.overview > header {
		grid-area: title;
	}
	.summary {
		display: grid;
		grid-area: summary;
		min-width: 0;
		gap: var(--gap-block);
	}
	.fight-strip {
		display: flex;
		align-items: center;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: var(--gap-inline) var(--gap-block);
	}
	.fight-facts,
	.fight-strip nav {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-line) var(--gap-block);
		padding: 0;
		margin: 0;
		list-style: none;
	}
	.fight-facts li {
		line-height: inherit;
	}
	.fight-strip,
	.note {
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.fight-strip a {
		white-space: nowrap;
	}
	@media (width >= 64rem) {
		.summary:has(> :global(.combat-stats)) {
			align-self: stretch;
			grid-template-rows: minmax(0, 1fr) auto;
		}
		.fight-facts + nav {
			margin-inline-start: auto;
		}
	}
	@media (width < 40rem) {
		.overview {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'title' 'card' 'summary';
			grid-template-rows: auto;
		}
	}
</style>
