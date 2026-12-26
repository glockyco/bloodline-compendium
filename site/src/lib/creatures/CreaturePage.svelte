<script lang="ts">
	import Related from '#lib/guides/Related.svelte';
	import type { ComponentProps } from 'svelte';
	import { page } from '$app/state';
	import OpenPage from '#lib/entity/OpenPage.svelte';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import type { CreaturePage, EntityKindDefinition } from '#lib/site-data.js';
	import CreatureHero from './CreatureHero.svelte';
	import CreatureTail from './CreatureTail.svelte';
	import BugsSection from '#lib/entity/BugsSection.svelte';
	import type { LevelOutcome } from './fight.js';
	import { defenceRows, ownRows } from './hero.svelte.js';

	let {
		related = [],
		creature,
		kinds
	}: {
		related?: ComponentProps<typeof Related>['links'];
		creature: CreaturePage;
		kinds: EntityKindDefinition[];
	} = $props();
	let selection = $state<{ slug: CreaturePage['slug']; level: LevelOutcome }>();
	const level = $derived(selection?.slug === creature.slug ? selection.level : undefined);
	// Where creatures of the same name differ, describe the ones met in the most places.
	const variants = $derived(creature.fight?.variants ?? []);
	const variant = $derived(
		variants.toSorted(
			(a, b) => b.places.length + b.events.length - (a.places.length + a.events.length)
		)[0]
	);
	const own = $derived(
		variant ? ownRows(defenceRows(variant, creature.portraits ?? [], page.data.links ?? {})) : []
	);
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
	{#key creature.slug}
		<CreatureHero
			{creature}
			{variant}
			shared={variants.length > 1}
			onlevel={(level) => (selection = { slug: creature.slug, level })}
		/>
	{/key}<Related links={related} />
	<OpenPage>
		{#key creature.slug}<CreatureTail {creature} {variant} {level} {own} />{/key}
		<BugsSection notes={creature.notes ?? []} name={creature.name} />
	</OpenPage>
</EntityPage>
