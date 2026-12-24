<script lang="ts">
	import { page } from '$app/state';
	import CreatureGalleryCard from '#lib/creatures/CreatureGalleryCard.svelte';
	import type { CreatureCardData } from '#lib/creatures/creature-card.js';
	import { entityPath, kindPath } from '#lib/entities.js';
	import GuideCard from '#lib/guides/GuideCard.svelte';
	import { formatNumber } from '#lib/format.js';
	import DestinationCard from '#lib/places/DestinationCard.svelte';
	import type { EntityReference, PlaceSummary, ResourceSummary } from '#lib/site-data.js';
	import IconTile from '#lib/ui/IconTile.svelte';
	import Section from '#lib/ui/Section.svelte';
	import HomeSampleGrid from './HomeSampleGrid.svelte';

	type Kind = 'creature' | 'place' | 'resource' | 'questGuide' | 'character';
	type Guide = { entity: EntityReference; picture: string | null; line: string };
	let {
		creatures,
		places,
		resources,
		quests,
		people,
		counts
	}: {
		creatures: CreatureCardData[];
		places: PlaceSummary[];
		resources: ResourceSummary[];
		quests: Guide[];
		people: Guide[];
		counts: Record<Kind, number>;
	} = $props();
	const creaturePath = $derived(kindPath('creature', page.data.kinds));
	const placePath = $derived(kindPath('place', page.data.kinds));
	const questPath = $derived(kindPath('questGuide', page.data.kinds));
	const peoplePath = $derived(kindPath('character', page.data.kinds));
	const resourcePath = $derived(kindPath('resource', page.data.kinds));
</script>

{#if creaturePath && creatures.length}
	<Section id="creatures" title="Creatures">
		{#snippet action()}<a href={creaturePath}>
				All {formatNumber(counts.creature)} Creatures
			</a>{/snippet}
		<HomeSampleGrid items={creatures} key={(creature) => creature.key} columns={[2, 3, 6]} quiet>
			{#snippet card(creature)}<CreatureGalleryCard {creature} />{/snippet}
		</HomeSampleGrid>
	</Section>
{/if}

{#if placePath && places.length}
	<Section id="places" title="Places">
		{#snippet action()}<a href={placePath}>All {formatNumber(counts.place)} Places</a>{/snippet}
		<HomeSampleGrid items={places} key={(place) => place.key} columns={[2, 2, 4]} quiet>
			{#snippet card({ key, name, slug })}
				<DestinationCard entity={{ kind: 'place', key, name, slug, icon: null }} />
			{/snippet}
		</HomeSampleGrid>
	</Section>
{/if}

{#if questPath && quests.length}
	<Section id="quests" title="Quests">
		{#snippet action()}<a href={questPath}>
				All {formatNumber(counts.questGuide)} Quests
			</a>{/snippet}
		<HomeSampleGrid items={quests} key={(quest) => quest.entity.key!} columns={[2, 2, 4]} quiet>
			{#snippet card(quest)}<GuideCard {...quest} shape="scene" />{/snippet}
		</HomeSampleGrid>
	</Section>
{/if}

{#if peoplePath && people.length}
	<Section id="people" title="People">
		{#snippet action()}<a href={peoplePath}>
				All {formatNumber(counts.character)} People
			</a>{/snippet}
		<HomeSampleGrid items={people} key={(person) => person.entity.key!} columns={[2, 3, 6]} quiet>
			{#snippet card(person)}<GuideCard {...person} shape="portrait" />{/snippet}
		</HomeSampleGrid>
	</Section>
{/if}

{#if resourcePath && resources.length}
	<Section id="resources" title="Resources">
		{#snippet action()}<a href={resourcePath}>
				All {formatNumber(counts.resource)} Resources
			</a>{/snippet}
		<HomeSampleGrid items={resources} key={(resource) => resource.key} columns={[2, 3, 6]} quiet>
			{#snippet card({ key, name, slug, icon, category })}
				{@const href = entityPath(
					{ kind: 'resource', key, name, slug, icon: icon ?? null },
					page.data.kinds
				)}
				{#if href}<IconTile {href} icon={icon ?? null} {name} meta={category} game />{/if}
			{/snippet}
		</HomeSampleGrid>
	</Section>
{/if}
