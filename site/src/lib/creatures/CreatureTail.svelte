<script lang="ts">
	import Conditions from '#lib/Conditions.svelte';
	import { formatAmount } from '#lib/items/acquisition.js';
	import { page } from '$app/state';
	import { scenePath } from '#lib/places/scenes.js';
	import type { CreaturePage, CreatureVariant } from '#lib/site-data.js';
	import Chance from '#lib/ui/Chance.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Hint from '#lib/ui/Hint.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import Section from '#lib/ui/Section.svelte';
	import CreatureAttacks from './CreatureAttacks.svelte';
	import FightGlyph from './FightGlyph.svelte';
	import { behaviourFacts, type LevelOutcome } from './fight.js';
	import { dropPresentation } from './dropPresentation.js';
	import { ownLine, type DefenceRow } from './hero.svelte.js';

	let {
		creature,
		variant,
		level,
		own = []
	}: {
		creature: CreaturePage;
		variant?: CreatureVariant;
		level?: LevelOutcome;
		/**
		 * A creature's own defences as short lines at the head of Behaviour, each with its
		 * details in a hint.
		 */
		own?: DefenceRow[];
	} = $props();
	const behaviour = $derived(variant ? behaviourFacts(variant) : []);
	const drops = $derived(dropPresentation(creature));
	type DropRow = (typeof drops)['rows'][number];
	const places = $derived(creature.places.toSorted((a, b) => a.name.localeCompare(b.name, 'en')));
	const eventGroups = $derived([
		{
			title: 'World Map Events',
			events: creature.events.filter(({ kind }) => kind === 'worldMap')
		},
		{ title: 'Calendar Events', events: creature.events.filter(({ kind }) => kind === 'calendar') }
	]);
	const destinations = $derived(places.length + creature.events.length);
	function locationLine(drop: CreaturePage['drops'][number], anywhere: boolean) {
		const locations = [
			...drop.places.map((entity) => ({ entity, name: entity.name })),
			...drop.events.map(({ page: entity, name }) => ({ entity, name }))
		];
		if (!locations.length) return null;
		const part = [
			drop.places.length &&
				`${drop.places.length} ${drop.places.length === 1 ? 'place' : 'places'}`,
			drop.events.length && `${drop.events.length} ${drop.events.length === 1 ? 'event' : 'events'}`
		]
			.filter(Boolean)
			.join(' and ');
		return {
			text: anywhere
				? 'Anywhere it lives'
				: drop.places.length && !drop.events.length
					? `In ${drop.places.length} of its places`
					: `In ${part}`,
			locations: locations.sort((a, b) => a.name.localeCompare(b.name, 'en'))
		};
	}

	function sentence(label: string, value: string): string {
		switch (label) {
			case 'Attacks you':
				return 'Never attacks you.';
			case 'Moves':
				return `${value}.`;
			case 'Notices you':
				return `Notices you ${value.toLowerCase().replace(', if', ' if')}.`;
			case 'Runs away':
				return 'Can run away.';
			case 'Climbs after you':
				return 'Does not climb after you.';
			case 'Kicks objects at you':
				return 'Can kick objects at you.';
			default:
				return `${label}: ${value}.`;
		}
	}
</script>

{#if variant}
	<CreatureAttacks {variant} {level} name={creature.name} />
	{#if behaviour.length || own.length}
		<Section id="behaviour" title="Behaviour">
			<ul class="rows behaviour">
				{#each own as row, index (index)}
					{@const { line, more } = ownLine(row)}
					<li>
						<FightGlyph kind={row.label} />
						<span><Hint text={line} hint={more} id="own-{index}" start /></span>
					</li>
				{/each}
				{#each behaviour as { label, value } (label)}
					<li>
						<FightGlyph kind={label === 'Moves' ? value : label} />
						<span>{sentence(label, value)}</span>
					</li>
				{/each}
			</ul>
		</Section>
	{/if}
	{#if variant.quests.length}
		<Section id="quests" title="Counts For" count={variant.quests.length}>
			<ul class="rows">
				{#each variant.quests as entry (entry.objective)}<li>
						<EntityLink entity={entry.quest} />
					</li>{/each}
			</ul>
		</Section>
	{/if}
{/if}
{#if drops.count}
	<Section
		id="drops"
		title={drops.pocket ? 'Pickpocket' : 'Drops'}
		count={drops.count}
		line={drops.line}
	>
		<Gallery items={drops.rows} kind="icons" label={drops.pocket ? 'Pickpocket' : 'Drops'}>
			{#snippet children({ drop, anywhere, separateRoll, notes }: DropRow)}
				{@const location = drops.allAnywhere ? null : locationLine(drop, anywhere)}
				<div data-relation-id={drop.relationIds.join(' ')} data-relation-direction="outgoing">
					<Figure entity={drop.item} picture={{ shape: 'icon', icon: drop.item.icon ?? null }}>
						{#snippet more()}
							{@render chance(drop, drops.pocket ? 'per person' : 'per kill')}
							{#if drop.amount && (drop.amount.min !== 1 || drop.amount.max !== 1)}
								<span>{formatAmount(drop.amount)} items per drop</span>
							{/if}
							{#if separateRoll}<span>Separate roll</span>{/if}
							{#each notes as note (note)}<span>{note}</span>{/each}
							<Conditions conditions={drop.conditions} />
							{#if location}<details>
									<summary>{location.text}</summary>
									<ul>
										{#each location.locations as { entity, name } (`${name}:${entity.fragment ?? ''}`)}<li>
												<EntityLink {entity}>{name}</EntityLink>
											</li>{/each}
									</ul>
								</details>{:else if destinations && !drops.allAnywhere}<span>
									Location unknown
								</span>{/if}
						{/snippet}
					</Figure>
				</div>
			{/snippet}
		</Gallery>
	</Section>
{/if}

{#snippet chance(drop: CreaturePage['drops'][number], unit: string)}<span>
		<strong>
			{#if drop.odds?.chance != null}<Chance
					min={drop.odds.chance}
					max={drop.odds.highestChance ?? drop.odds.chance}
					id="drop-{drop.relationIds[0]}"
				/>
			{:else if drop.odds?.unknown}<Hint
					text="Unknown"
					hint={drop.odds.unknown}
					id="drop-{drop.relationIds[0]}"
					soft
				/>
			{:else}Unknown{/if}
		</strong>
		{unit}
	</span>{/snippet}

<Section id="where" title="Where to Find It" count={destinations || undefined}>
	{#if destinations}
		<div class="where">
			{#if places.length}<Gallery items={places} kind="photos" label="Places">
					{#snippet children(entity: CreaturePage['places'][number])}<Figure
							{entity}
							picture={{
								shape: 'photo',
								src: scenePath('places', entity.slug, page.data.sceneSlugs)
							}}
						/>{/snippet}
				</Gallery>{/if}
			{#each eventGroups as { title, events } (title)}
				{#if events.length}
					<div class="events">
						<h3 data-link-label>{title}</h3>
						<Gallery
							items={events.toSorted((a, b) => a.name.localeCompare(b.name, 'en'))}
							kind="photos"
							label={title}
						>
							{#snippet children({ page: entity, name }: CreaturePage['events'][number])}<Figure
									entity={{ ...entity, name }}
									picture={{
										shape: 'photo',
										src: scenePath('events', entity.fragment, page.data.sceneSlugs)
									}}
								/>{/snippet}
						</Gallery>
					</div>
				{/if}
			{/each}
		</div>
	{:else}<p class="muted">Location unknown</p>{/if}
</Section>

{#if drops.unused.length}
	<Section
		id="only-in-game-files"
		title="Only in the Game Files"
		count={drops.unused.length}
		line="A kind of {creature.name} that appears nowhere in the world would drop these."
	>
		<Gallery items={drops.unused} kind="icons" label="Only in the Game Files">
			{#snippet children(drop: CreaturePage['drops'][number])}<div
					data-relation-id={drop.relationIds.join(' ')}
					data-relation-direction="outgoing"
				>
					<Figure entity={drop.item} picture={{ shape: 'icon', icon: drop.item.icon ?? null }}>
						{#snippet more()}{@render chance(drop, 'per kill')}{/snippet}
					</Figure>
				</div>{/snippet}
		</Gallery>
	</Section>
{/if}

<style>
	.rows {
		display: grid;
		gap: var(--gap-inline);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.behaviour {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: var(--gap-section);
	}
	.rows li {
		line-height: var(--leading-data);
	}
	.behaviour li {
		display: grid;
		grid-template-columns: var(--size-icon-inline) minmax(0, 1fr);
		align-items: center;
		gap: var(--gap-inline);
	}
	.behaviour li span {
		grid-column: 2;
	}
	.behaviour li :global(svg) {
		color: var(--gold);
	}
	strong {
		color: var(--text);
	}
	summary {
		text-decoration: underline dotted;
		text-underline-offset: var(--underline-offset);
	}
	.where {
		display: grid;
		gap: var(--gap-section);
	}
	.events {
		display: grid;
		gap: var(--gap-block);
	}
	@media (width < 40rem) {
		.behaviour {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
