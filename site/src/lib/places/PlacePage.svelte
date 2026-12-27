<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import { PawPrint, User, Users } from '@lucide/svelte';
	import Conditions from '#lib/Conditions.svelte';
	import RelationTable from '#lib/RelationTable.svelte';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import Lead from '#lib/entity/Lead.svelte';
	import OpenPage from '#lib/entity/OpenPage.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import Section from '#lib/ui/Section.svelte';
	import type { FigurePicture } from '#lib/ui/figure.js';
	import { formatDays, formatNumber, plural } from '#lib/format.js';
	import type { placeGuides } from '#lib/server/guides.js';
	import type { Picture } from '#lib/server/pictures.js';
	import type { EntityKindDefinition, EntityReference, PlacePage } from '#lib/site-data.js';
	import PlaceGoods from './PlaceGoods.svelte';
	import { containersOf, goodsOf, isTrader, tradeLine, type PlaceThing } from './goods.js';
	/**
	 * A place's page: who lives there, the quests, what lives and grows there, and the items that no other page lists:
	 * what people have, what lies around and what containers hold. A creature's drops stand on its own page.
	 */
	let {
		guides,
		place,
		scene,
		kinds,
		categories,
		portraits = {},
		resourceIcons = {}
	}: {
		guides: Awaited<ReturnType<typeof placeGuides>>;
		place: PlacePage;
		/** The place as a visitor sees it. */
		scene: Picture | null;
		kinds: EntityKindDefinition[];
		categories: { slug: string; plural: string }[];
		/** The portrait's name by the key of each person and merchant who has one. */
		portraits?: Record<string, string>;
		/** The icon by the key of each resource. */
		resourceIcons?: Record<string, string>;
	} = $props();
	const reference = $derived({
		kind: place.kind,
		key: place.key,
		name: place.name,
		slug: place.slug,
		icon: null
	});
	const plurals = $derived(
		Object.fromEntries(categories.map(({ slug, plural }) => [slug, plural]))
	);
	const byName = (a: PlaceThing, b: PlaceThing) => a.entity.name.localeCompare(b.entity.name, 'en');
	// A merchant who also gives items in dialogue is one thing with two roles.
	const things = $derived(
		[
			...Map.groupBy(
				place.groups.flatMap(({ kind, things }) => things.map((thing) => ({ kind, thing }))),
				({ thing }) => thing.entity.key ?? thing.entity.name
			).values()
		]
			.map((ways): PlaceThing & { conditions: Parameters<typeof Conditions>[1]['conditions'] } => ({
				entity: ways[0].thing.entity,
				conditions: ways[0].thing.conditions ?? [],
				roles: ways.map(({ kind, thing }) => ({ kind, items: thing.items })),
				relationIds: ways.flatMap(({ thing }) => thing.relationIds)
			}))
			.toSorted(byName)
	);
	const ofKind = (...wanted: string[]) =>
		things.filter(({ entity }) => wanted.includes(entity.kind));

	interface Resident {
		key: string;
		/** Someone with a page of their own, or else the name the item table knows them by. */
		entity: EntityReference | null;
		name: string;
		picture: FigurePicture;
		line: string | null;
		giver: string | null;
		/** How many people of this name the figure stands for. */
		count: number;
	}
	const people = $derived.by(() => {
		const profiles = new Map(guides.residents.map((resident) => [resident.entity.key, resident]));
		const face = (key: string | null, isGroup = false, isStable = false): FigurePicture => {
			const portrait = profiles.get(key)?.portrait ?? portraits[key ?? ''];
			return portrait && !isGroup
				? { shape: 'person', src: `/renders/people/${portrait}.webp` }
				: { shape: 'symbol', symbol: isGroup ? Users : isStable ? PawPrint : User };
		};
		const known = guides.residents.map(({ entity, role }): Resident => ({
			key: entity.key!,
			entity,
			name: entity.name,
			picture: face(entity.key),
			line: role,
			giver: null,
			count: 1
		}));
		// The game places many civilians who offer the same, so one figure stands for all of them.
		const others = [
			...Map.groupBy(
				ofKind('merchant', 'person').filter(({ entity }) => !profiles.has(entity.key)),
				({ entity }) => (entity.name === 'Civilian' ? entity.name : entity.key)
			).values()
		].map((same): Resident => {
			const [{ entity, roles }] = same;
			return {
				key: entity.key ?? entity.name,
				entity: entity.slug ? entity : null,
				name: same.length > 1 ? `${formatNumber(same.length)} Civilians` : entity.name,
				picture: face(
					entity.key,
					same.length > 1,
					roles.some(({ kind }) => kind === 'stable')
				),
				line: tradeLine(roles, plurals),
				giver: isTrader(same[0]) ? entity.name : null,
				count: same.length
			};
		});
		// Faces lead, and those without a portrait end the row.
		return [...known, ...others].toSorted(
			(a, b) =>
				Number(a.picture.shape === 'symbol') - Number(b.picture.shape === 'symbol') ||
				a.name.localeCompare(b.name, 'en')
		);
	});
	const peopleCount = $derived(people.reduce((sum, { count }) => sum + count, 0));
	const creatures = $derived(ofKind('creature'));
	const resources = $derived(ofKind('resource'));
	const boards = $derived(ofKind('contractBoard'));
	const goods = $derived(goodsOf(things, 'people'));
	const finds = $derived(goodsOf(things, 'place'));
	const containers = $derived(containersOf(things));
	const creaturePicture = ({ entity }: PlaceThing): FigurePicture => {
		const portrait = page.data.creatureReferences?.[entity.slug ?? '']?.portrait;
		return portrait ? { shape: 'creature', portrait } : { shape: 'symbol', symbol: PawPrint };
	};
	const creatureLine = ({ entity }: PlaceThing) => {
		const level = page.data.creatureReferences?.[entity.slug ?? '']?.level;
		return level == null ? null : `Level ${formatNumber(level)}+`;
	};
	let giver = $state('');

	// A link to a contract board leads to its row and marks it.
	afterNavigate(async ({ type }) => {
		if (type === 'popstate' || !page.url.hash) return;
		await tick();
		const board = document.getElementById(page.url.hash.slice(1));
		if (!board?.hasAttribute('data-board')) return;
		board.focus({ preventScroll: true });
		board.scrollIntoView({ block: 'center' });
	});
	const counts = $derived(
		(
			[
				[peopleCount, 'person', 'people'],
				[guides.jobs.length, 'quest', 'quests'],
				[creatures.length, 'creature', 'creatures'],
				[resources.length, 'resource', 'resources'],
				[goods.length + finds.length, 'item', 'items'],
				[containers.length, 'kind of container', 'kinds of containers']
			] as const
		)
			.filter(([count]) => count)
			.map(([count, one, many]) => plural(count, one, many))
	);
	const description = $derived(
		counts.length
			? `${place.name} in The Bloodline: ${counts.join(', ')}.`
			: `${place.name}, a place in The Bloodline.`
	);
</script>

{#snippet itemLinks(items: EntityReference[])}<span class="items">
		{#each items as item (item.key)}<EntityLink entity={item} icon />{/each}
	</span>{/snippet}

<EntityPage
	entity={reference}
	{kinds}
	title={`${place.name}, Place`}
	{description}
	icon={null}
	detail="Place"
>
	<Lead {scene} tall>
		<h1 data-game>{place.name}</h1>
		{#if !counts.length}<p>Nothing here gives items.</p>{/if}
	</Lead>
	<OpenPage>
		{#if people.length}<Section id="people" title="People" count={peopleCount}>
				<Gallery items={people} kind="figures" label="People in {place.name}">
					{#snippet children({
						entity,
						name,
						picture,
						line,
						giver: trader
					}: Resident)}{#if entity}<Figure {entity} {picture} {line} />{:else}<Figure
								href={trader ? '#goods' : '#finds'}
								{name}
								game
								{picture}
								{line}
								onclick={trader ? () => (giver = trader) : undefined}
							/>{/if}{/snippet}
				</Gallery>
			</Section>{/if}
		{#if guides.jobs.length}<Section id="quests" title="Quests" count={guides.jobs.length}>
				<Gallery items={guides.jobs} kind="photos" label="Quests in {place.name}">
					{#snippet children({ entity, giver, photo })}<Figure
							{entity}
							picture={{ shape: 'photo', src: photo }}
							line={giver}
						/>{/snippet}
				</Gallery>
			</Section>{/if}
		{#if creatures.length}<Section id="creatures" title="Creatures" count={creatures.length}>
				<Gallery items={creatures} kind="figures" label="Creatures in {place.name}">
					{#snippet children(creature: PlaceThing)}<Figure
							entity={creature.entity}
							picture={creaturePicture(creature)}
							line={creatureLine(creature)}
						/>{/snippet}
				</Gallery>
			</Section>{/if}
		{#if resources.length}<Section id="resources" title="Resources" count={resources.length}>
				<Gallery items={resources} kind="icons" label="Resources in {place.name}">
					{#snippet children({ entity }: PlaceThing)}<Figure
							{entity}
							picture={{ shape: 'icon', icon: resourceIcons[entity.key ?? ''] ?? null }}
						/>{/snippet}
				</Gallery>
			</Section>{/if}
		{#if goods.length}<PlaceGoods
				id="goods"
				title="Items from People"
				{goods}
				{plurals}
				bind:giver
			/>{/if}
		{#if finds.length}<PlaceGoods id="finds" title="Items to Find" goods={finds} {plurals} />{/if}
		{#if containers.length}<Section id="containers" title="Containers">
				<RelationTable
					items={containers}
					label="Containers"
					headings={['Container', 'Can Hold']}
					numeric={false}
				>
					{#snippet row({ name, items })}<tr>
							<td class="container">
								<span class="relation-name" data-game data-kind="container">{name}</span>
							</td>
							<td>
								{#if items.length > 3}<details>
										<summary>{plural(items.length, 'item', 'items')}</summary>
										{@render itemLinks(items)}
									</details>{:else}{@render itemLinks(items)}{/if}
							</td>
						</tr>{/snippet}
				</RelationTable>
			</Section>{/if}
		{#if boards.length}<Section id="contracts" title="Contracts" count={boards.length}>
				<RelationTable
					items={boards}
					label="Contracts"
					headings={['Contract Board', 'Reward']}
					numeric={false}
				>
					{#snippet row({ entity, conditions, roles, relationIds })}<tr>
							<td>
								<span
									class="relation-name"
									id={entity.fragment ?? undefined}
									data-board
									tabindex="-1"
									data-game
									data-relation-id={relationIds.join(' ')}
									data-relation-direction="outgoing"
								>
									{entity.name}
								</span><Conditions {conditions} />
							</td>
							<td>
								{@render itemLinks(roles.flatMap(({ items }) => items.map(({ item }) => item)))}
							</td>
						</tr>{/snippet}
				</RelationTable>
			</Section>{/if}
		{#if place.lessons.length}<Section
				id="lessons"
				title="Skills to Learn"
				count={place.lessons.length}
			>
				<RelationTable
					items={place.lessons}
					label="Skills to learn"
					headings={['Skill', 'Learned From']}
					numeric={false}
				>
					{#snippet row(lesson)}<tr
							data-relation-id={lesson.relationId}
							data-relation-direction="outgoing"
						>
							<td><EntityLink entity={lesson.entity} icon /></td>
							<td>{lesson.kind === 'noteSheet' ? 'Note sheet' : 'Skill book'}</td>
						</tr>{/snippet}
				</RelationTable>
			</Section>{/if}
		{#if place.events.length}<Section id="events" title="Events" count={place.events.length}>
				<RelationTable items={place.events} label="Events" headings={['Event', 'How Often']}>
					{#snippet row({ event, chance, description })}<tr>
							<td>
								<EntityLink entity={event.page}>{event.name}</EntityLink>
								<small data-game>{description}</small>
							</td>
							<td class="numeric">{formatDays(chance)}</td>
						</tr>{/snippet}
				</RelationTable>
			</Section>{/if}
	</OpenPage>
</EntityPage>

<style>
	[data-board]:focus {
		outline: var(--focus-width) solid var(--focus);
		outline-offset: var(--focus-offset);
	}
	.container {
		width: 34%;
	}
	summary {
		width: fit-content;
		color: var(--accent);
	}
	details[open] > summary {
		margin-bottom: var(--gap-inline);
	}
	.items {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-line) var(--gap-block);
	}
</style>
