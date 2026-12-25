<script lang="ts">
	import { tick } from 'svelte';
	import Conditions from '#lib/Conditions.svelte';
	import { formatAmount } from '#lib/items/acquisition.js';
	import DestinationCard from '#lib/places/DestinationCard.svelte';
	import type { CreaturePage, CreatureVariant, EntityReference } from '#lib/site-data.js';
	import Chance from '#lib/ui/Chance.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Hint from '#lib/ui/Hint.svelte';
	import IconSlot from '#lib/ui/IconSlot.svelte';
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
	const places = $derived(creature.places.toSorted((a, b) => a.name.localeCompare(b.name, 'en')));
	const eventGroups = $derived([
		{
			title: 'World Map Events',
			events: creature.events.filter(({ kind }) => kind === 'worldMap')
		},
		{ title: 'Calendar Events', events: creature.events.filter(({ kind }) => kind === 'calendar') }
	]);
	const destinations = $derived(places.length + creature.events.length);
	const placeLimit = 8;
	const morePlaces = $derived(places.length - placeLimit);
	let expanded = $state(false);
	let placeList = $state<HTMLUListElement>();
	const displayedPlaces = $derived(expanded ? places : places.slice(0, placeLimit));

	async function togglePlaces(event: MouseEvent & { currentTarget: HTMLButtonElement }) {
		const trigger = event.currentTarget;
		expanded = !expanded;
		await tick();
		if (!expanded) trigger.scrollIntoView({ block: 'nearest' });
		else if (event.detail === 0) placeList?.children[placeLimit]?.querySelector('a')?.focus();
	}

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
			<ul class="surface rows behaviour">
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
			<ul class="surface rows quests">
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
		<ul class="drops">
			{#each drops.rows as { drop, anywhere, separateRoll, notes }, index (drop.relationIds[0])}
				{@const location = drops.allAnywhere ? null : locationLine(drop, anywhere)}
				<li
					class="surface drop"
					data-relation-id={drop.relationIds[0]}
					data-relation-direction="outgoing"
				>
					{#each drop.relationIds.slice(1) as id (id)}<span
							data-relation-id={id}
							data-relation-direction="outgoing"
						></span>{/each}
					<div class="drop-main">
						<IconSlot icon={drop.item.icon ?? null} size="pair" />
						<EntityLink entity={drop.item} />
						<div class="odds value">
							<span>
								{#if drop.odds?.chance != null}<Chance
										min={drop.odds.chance}
										max={drop.odds.highestChance ?? drop.odds.chance}
										id={`drop-${index + 1}-chance`}
									/>
								{:else if drop.odds?.unknown}<Hint
										text="Unknown"
										hint={drop.odds.unknown}
										id={`drop-${index + 1}-chance`}
										soft
									/>
								{:else}Unknown{/if}
							</span>
							<span class="muted note">{drops.pocket ? 'per person' : 'per kill'}</span>
						</div>
					</div>
					<Conditions conditions={drop.conditions} />
					{#if location}
						<details class="muted note drop-location">
							<summary>{location.text}</summary>
							<div class="location-links">
								{#each location.locations as { entity, name }, index (`${name}:${entity.fragment ?? ''}`)}
									{#if index},
									{/if}<EntityLink {entity}>{name}</EntityLink>
								{/each}
							</div>
						</details>
					{:else if destinations && !drops.allAnywhere}<p class="muted note">
							Location unknown
						</p>{/if}
					{#if drop.amount && (drop.amount.min !== 1 || drop.amount.max !== 1)}
						<p class="muted note">{formatAmount(drop.amount)} items per drop</p>
					{/if}
					{#if separateRoll}<p class="muted note">Separate roll</p>{/if}
					{#each notes as note (note)}<p class="muted note">{note}</p>{/each}
				</li>
			{/each}
		</ul>
	</Section>
{/if}

{#snippet eventCards(entries: { entity: EntityReference; name: string }[])}
	<ul class="destinations">
		{#each entries as { entity, name } (name)}
			<li><DestinationCard {entity} {name} scene="events" /></li>
		{/each}
	</ul>
{/snippet}

<Section id="where" title="Where to Find It" count={destinations || undefined}>
	{#if destinations}
		<div class="where-groups">
			{#if places.length}
				<div class="place-group">
					<ul class="destinations" id="creature-places" bind:this={placeList}>
						{#each displayedPlaces as entity (entity.key ?? entity.name)}
							<li><DestinationCard {entity} /></li>
						{/each}
					</ul>
					{#if morePlaces > 0}
						<button
							class="more-places"
							type="button"
							aria-expanded={expanded}
							aria-controls="creature-places"
							onclick={togglePlaces}
						>
							{expanded
								? 'Show Fewer Places'
								: `Show ${morePlaces} More ${morePlaces === 1 ? 'Place' : 'Places'}`}
						</button>
					{/if}
				</div>
			{/if}
			{#each eventGroups as { title, events } (title)}
				{#if events.length}
					<div class="event-group">
						<h3 data-link-label>{title}</h3>
						{@render eventCards(
							events
								.toSorted((a, b) => a.name.localeCompare(b.name, 'en'))
								.map(({ page: entity, name }) => ({ entity, name }))
						)}
					</div>
				{/if}
			{/each}
		</div>
	{:else}<div class="surface"><p class="muted">Location unknown</p></div>{/if}
</Section>

{#if drops.unused.length}
	<Section
		id="only-in-game-files"
		title="Only in the Game Files"
		count={drops.unused.length}
		line="A kind of {creature.name} that appears nowhere in the world would drop these."
	>
		<ul class="drops">
			{#each drops.unused as drop, index (drop.relationIds[0])}<li
					class="surface drop"
					data-relation-id={drop.relationIds[0]}
					data-relation-direction="outgoing"
				>
					{#each drop.relationIds.slice(1) as id (id)}<span
							data-relation-id={id}
							data-relation-direction="outgoing"
						></span>{/each}
					<div class="drop-main">
						<IconSlot icon={drop.item.icon ?? null} size="pair" />
						<EntityLink entity={drop.item} />
						{#if drop.odds?.chance != null}<div class="odds value">
								<span>
									<Chance
										min={drop.odds.chance}
										max={drop.odds.highestChance ?? drop.odds.chance}
										id={`unused-drop-${index + 1}-chance`}
									/>
								</span>
								<span class="muted note">per kill</span>
							</div>{/if}
					</div>
				</li>{/each}
		</ul>
	</Section>
{/if}

<style>
	ul {
		margin: 0;
		list-style: none;
	}
	.rows {
		display: grid;
		gap: var(--gap-inline);
	}
	.behaviour {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		column-gap: var(--gap-block);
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
	.drops,
	.destinations {
		gap: var(--gap-block);
		padding: 0;
	}
	.drops {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--size-render)), 1fr));
	}
	.destinations {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.destinations li {
		display: grid;
		min-width: 0;
	}
	.drop {
		position: relative;
		display: grid;
		align-content: start;
		gap: var(--gap-line);
		min-width: 0;
	}
	.drop-main {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--gap-inline);
		line-height: var(--leading-data);
	}
	.odds {
		display: grid;
		justify-items: end;
		white-space: nowrap;
		font-variant-numeric: tabular-nums;
	}
	.value {
		font-weight: var(--weight-strong);
	}
	.note {
		font-size: var(--type-meta);
		font-weight: var(--weight-regular);
		line-height: var(--leading-meta);
	}
	.drop-location summary {
		width: fit-content;
		list-style: none;
		text-decoration: underline dotted;
		text-underline-offset: var(--underline-offset);
		cursor: pointer;
	}
	.drop-location summary::-webkit-details-marker {
		display: none;
	}
	.location-links {
		position: absolute;
		z-index: var(--layer-tooltip);
		inset: auto auto auto var(--inset);
		width: max-content;
		max-width: calc(100% - 2 * var(--inset));
		max-block-size: var(--size-tooltip);
		margin-block-start: var(--gap-line);
		padding: var(--inset-cell) var(--inset);
		overflow: auto;
		border: var(--border-width) solid var(--border-control);
		border-radius: var(--radius-1);
		background: var(--surface-raised);
		box-shadow: var(--shadow-raised);
		color: var(--text);
		font-size: var(--type-1);
	}
	.more-places {
		justify-self: start;
	}
	.where-groups {
		display: grid;
		gap: var(--gap-groups);
	}
	.place-group,
	.event-group {
		display: grid;
		gap: var(--gap-block);
	}
	@media (width >= 64rem) {
		.destinations {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
	}
	@media (width < 40rem) {
		.behaviour {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
