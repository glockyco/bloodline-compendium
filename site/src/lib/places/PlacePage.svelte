<script lang="ts" module>
	import type {
		EntityReference,
		PlaceItem,
		RelationCondition,
		SourceKind
	} from '#lib/site-data.js';

	export interface PlaceThing {
		entity: EntityReference;
		roles: { kind: SourceKind; items: PlaceItem[] }[];
		items: PlaceItem[];
		relationIds: string[];
		conditions: RelationCondition[];
	}

	/** The items lying in the place by name. An item that several objects give is one card with all their relations. */
	function groundItems(things: PlaceThing[]) {
		const entries = things.flatMap((thing) =>
			thing.items.map((entry) => ({ entry, ids: thing.relationIds ?? [] }))
		);
		return [...Map.groupBy(entries, ({ entry }) => entry.item.key).values()]
			.map((same) => ({ entry: same[0].entry, ids: [...new Set(same.flatMap(({ ids }) => ids))] }))
			.toSorted((a, b) => a.entry.item.name.localeCompare(b.entry.item.name, 'en'));
	}
</script>

<script lang="ts">
	import GuideText from '#lib/guides/GuideText.svelte';
	import Portrait from '#lib/guides/Portrait.svelte';
	import GuideRole from '#lib/guides/GuideRole.svelte';
	import type { placeGuides } from '#lib/server/guides.js';
	import { afterNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import Conditions from '#lib/Conditions.svelte';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import IconSlot from '#lib/ui/IconSlot.svelte';
	import Section from '#lib/ui/Section.svelte';
	import Card from '#lib/ui/Card.svelte';
	import { PawPrint, User, Users } from '@lucide/svelte';
	import CardGrid from '#lib/ui/CardGrid.svelte';
	import ItemStrip from '#lib/entity/ItemStrip.svelte';
	import ItemFinder from './ItemFinder.svelte';
	import { placeRoles, placeSections } from '#lib/labels.js';
	import { formatDays, plural } from '#lib/format.js';
	import PlaceCreatureCards from './PlaceCreatureCards.svelte';
	import CreatureBust from '#lib/creatures/CreatureBust.svelte';
	import { page } from '$app/state';
	import SceneImage from './SceneImage.svelte';
	import type { EntityKindDefinition, PlacePage } from '#lib/site-data.js';
	/**
	 * A place's page: who and what is there, each as one card that says what it does and shows the items it gives,
	 * in sections by kind of thing, as a visitor meets them, then the events that can happen there. A person who
	 * sells and also gives items in dialogue is one card with both. Finding an item narrows every card to the things
	 * that give it.
	 */
	let {
		guides,
		references,
		place,
		kinds,
		categories,
		portraits = {}
	}: {
		references: EntityReference[];
		guides: Awaited<ReturnType<typeof placeGuides>>;
		place: PlacePage;
		kinds: EntityKindDefinition[];
		categories: { slug: string; plural: string }[];
		/** The portrait's name by the key of each person and merchant who has one. */
		portraits?: Record<string, string>;
	} = $props();
	const reference = $derived({
		kind: place.kind,
		key: place.key,
		name: place.name,
		slug: place.slug,
		icon: null
	});
	// One thing per entity across the ways it gives items, with each way's count and every item once. A merchant and
	// a person of one key, such as a vendor who also gives items in dialogue, are one card.
	const profiles = $derived(new Map(guides.residents.map((person) => [person.entity.key, person])));
	const portraitOf = (thing: PlaceThing) =>
		profiles.get(thing.entity.key)?.portrait ?? portraits[thing.entity.key ?? ''] ?? null;
	const sources = $derived(
		[
			...Map.groupBy(
				place.groups.flatMap((group) => group.things.map((entry) => ({ kind: group.kind, entry }))),
				({ entry }) => entry.entity.key ?? entry.entity.name
			).values()
		].map((ways): PlaceThing => ({
			entity: ways[0].entry.entity,
			conditions: ways[0].entry.conditions ?? [],
			roles: ways.map(({ kind, entry }) => ({ kind, items: entry.items })),
			items: [
				...Map.groupBy(
					ways.flatMap(({ entry }) => entry.items),
					(item) => item.item.key ?? item.item.name
				).values()
			].map((same) => same[0]),
			relationIds: ways.flatMap(({ entry }) => entry.relationIds)
		}))
	);
	const things = $derived([
		...sources,
		...guides.residents
			.filter((p) => !sources.some((t) => t.entity.key === p.entity.key))
			.map(({ entity }): PlaceThing => ({
				entity,
				roles: [],
				items: [],
				conditions: [],
				relationIds: []
			}))
	]);
	const face = $derived(things.map(portraitOf).find(Boolean));
	afterNavigate(async ({ type }) => {
		if (type === 'popstate' || !page.url.hash) return;
		await tick();
		const board = document.getElementById(page.url.hash.slice(1));
		if (!board?.hasAttribute('data-board')) return;
		board.focus({ preventScroll: true });
		board.scrollIntoView({ block: 'center' });
	});
	let selected = $state<string | null>(null);
	let query = $state('');
	const matches = (entry: PlaceItem) =>
		(selected === null || entry.category.slug === selected) &&
		entry.item.name.toLocaleLowerCase('en').includes(query.trim().toLocaleLowerCase('en'));
	const finding = $derived(selected !== null || query.trim() !== '');
	const sections = $derived(
		placeSections
			.map((section) => {
				const all = things
					.filter(
						(thing) =>
							section.kinds.includes(thing.entity.kind) ||
							(section.id === 'people' && thing.entity.kind === 'character')
					)
					.toSorted((a, b) => a.entity.name.localeCompare(b.entity.name, 'en'));
				return {
					...section,
					all,
					shown: all
						.map((thing) => ({
							...thing,
							items: thing.items.filter(matches),
							// A card's counts follow the finder, so a filtered card says what it gives of that kind.
							roles: thing.roles
								.map((role) => ({ ...role, items: role.items.filter(matches) }))
								.filter((role) => role.items.length)
						}))
						.filter((thing) => !finding || thing.items.length)
				};
			})
			.filter((section) => section.all.length)
	);
	// Preserve the head count while sharing one card for identical civilian offers.
	function peopleCards(shown: PlaceThing[]) {
		return [
			...Map.groupBy(shown, (t) => {
				if (
					t.entity.kind !== 'person' ||
					t.entity.name !== 'Civilian' ||
					t.roles.length !== 1 ||
					t.roles[0].kind !== 'dialogue' ||
					t.entity.slug ||
					profiles.has(t.entity.key) ||
					t.conditions.length ||
					t.relationIds.length
				)
					return t;
				return JSON.stringify(
					t.roles.map((r) => [r.kind, r.items.map((i) => i.item.key ?? i.item.name)])
				);
			}).values()
		].map((group) => ({ thing: group[0], count: group.length }));
	}
	const standIn = (thing: PlaceThing, count: number) =>
		count > 1 ? Users : thing.roles.some(({ kind }) => kind === 'stable') ? PawPrint : User;
	// People with goods have a row of them, so they come before those with a portrait and a role alone.
	const peopleInOrder = (shown: PlaceThing[]) =>
		peopleCards(shown).toSorted(
			(a, b) => Number(!a.thing.items.length) - Number(!b.thing.items.length)
		);
	const items = $derived([
		...new Map(
			things.flatMap((thing) => thing.items.map((entry) => [entry.item.key, entry] as const))
		).values()
	]);
	const itemKinds = $derived(
		[...Map.groupBy(items, (entry) => entry.category.slug)]
			.map(([slug, entries]) => ({
				slug,
				label:
					categories.find((category) => category.slug === slug)?.plural ?? entries[0].category.name,
				count: entries.length
			}))
			.toSorted((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'en'))
	);
	// The overview tiles: one per section, and the skills to learn, each with an icon of what it holds.
	const tiles = $derived([
		...sections.map((section) => ({
			id: section.id,
			text: plural(section.all.length, section.noun[0], section.noun[1]),
			icon: section.all.find((thing) => thing.items[0]?.item.icon)?.items[0].item.icon ?? null,
			portrait:
				section.id === 'creatures'
					? (section.all
							.map((thing) => page.data.creatureReferences?.[thing.entity.slug ?? '']?.portrait)
							.find(Boolean) ?? null)
					: null
		})),
		...(guides.jobs.length
			? [
					{
						id: 'quests',
						text: plural(guides.jobs.length, 'quest', 'quests'),
						icon: null,
						portrait: null
					}
				]
			: []),
		...(place.lessons.length
			? [
					{
						id: 'lessons',
						text: plural(place.lessons.length, 'skill to learn', 'skills to learn'),
						icon: place.lessons.find((lesson) => lesson.entity.icon)?.entity.icon ?? null,
						portrait: null
					}
				]
			: [])
	]);
	const description = $derived(
		`${place.name} in The Bloodline: who and what is there, and the items each sells, drops or gives.`
	);
	const pictured = $derived(page.data.sceneSlugs?.places.includes(place.slug) ?? false);
</script>

<EntityPage
	entity={reference}
	{kinds}
	title={`${place.name}, Place`}
	{description}
	icon={null}
	detail="Place"
>
	<header class="item-heading">
		<div>
			<h1 data-game>{place.name}</h1>
			{#if !tiles.length}<p class="line">Nothing here gives items.</p>{/if}
		</div>
	</header>
	<div class="place" data-pagefind-ignore="all">
		{#if pictured}<div class="scene"><SceneImage kind="places" slug={place.slug} /></div>{/if}
		{#if tiles.length}<CardGrid rows={1} small fill label="What is in {place.name}">
				{#each tiles as tile (tile.id)}<Card href="#{tile.id}">
						<span class="tile" class:dense={tiles.length > 5}>
							<span class="tile-icon">
								{#if tile.id === 'people' && face}<img
										class="face"
										alt=""
										src="/renders/people/{face}.webp"
									/>
								{:else if tile.id === 'people'}<User class="person-symbol" aria-hidden="true" />
								{:else if tile.id === 'quests'}<svg
										viewBox="0 0 24 24"
										fill="none"
										stroke="currentColor"
										stroke-width="1.6"
										stroke-linecap="round"
										stroke-linejoin="round"
										aria-hidden="true"
									>
										<path
											d="M6 4h12a2 2 0 0 1 2 2v3h-4M6 4a2 2 0 0 0-2 2v11h10v2a2 2 0 0 0 4 0V6M4 17H2v2a2 2 0 0 0 2 2h12M8 9h6m-6 4h4"
										/>
									</svg>
								{:else if tile.id === 'creatures'}<CreatureBust image={tile.portrait} size="100%" />
								{:else}<IconSlot icon={tile.icon} size="pair" />{/if}
							</span>
							<span>{tile.text.replace(' ', '\u00a0')}</span>
						</span>
					</Card>{/each}
			</CardGrid>{/if}
		{#if items.length > 1}<ItemFinder kinds={itemKinds} bind:query bind:selected />{/if}
		{#each sections as section (section.id)}{#if section.shown.length}<Section
					id={section.id}
					title={section.title}
					count={section.shown.length}
				>
					{#if section.id === 'ground'}<CardGrid
							rows={1}
							columns={4}
							small
							label="Items on the ground in {place.name}"
						>
							{#each groundItems(section.shown) as ground (ground.entry.item.key)}<Card>
									<span class="ground">
										{#each ground.ids as id (id)}<span
												data-relation-id={id}
												data-relation-direction="outgoing"
											></span>{/each}<EntityLink entity={ground.entry.item} icon />
									</span>
								</Card>{/each}
						</CardGrid>{:else}{#snippet cards(things: PlaceThing[], title: string)}<CardGrid
								rows={3}
								columns={4}
								label={title}
							>
								{#each things as thing (thing.entity.key ?? thing.entity.name)}<Card>
										{#if thing.entity.kind === 'contractBoard'}
											<p
												class="name"
												id={thing.entity.fragment ?? undefined}
												data-board
												data-game
												tabindex="-1"
												data-relation-id={thing.relationIds.join(' ')}
												data-relation-direction="outgoing"
											>
												{thing.entity.name}
											</p>
											<Conditions conditions={thing.conditions} />
											<div>
												{#each thing.items as entry (entry.item.key)}<EntityLink
														entity={entry.item}
														icon
													/>{/each}
											</div>
										{:else}
											<p class="name"><EntityLink entity={thing.entity} /></p>
											<p class="roles">
												{thing.roles
													.map((role) => placeRoles[role.kind]?.(role.items.length))
													.filter(Boolean)
													.join(' · ')}
											</p>
											<ItemStrip
												items={thing.items.map((entry) => entry.item)}
												label="Items from {thing.entity.name}"
											/>
										{/if}
									</Card>{/each}
							</CardGrid>{/snippet}
						{#if section.id === 'creatures'}<PlaceCreatureCards
								things={section.shown}
								title={section.title}
							/>
						{:else if section.id === 'people'}
							<CardGrid rows={1} columns={4} roomy label="People in {place.name}">
								{#each peopleInOrder(section.shown) as { thing, count } (thing.entity.key)}
									{@const profile = profiles.get(thing.entity.key)}
									<Card>
										<div class="person">
											<div class="identity">
												<Portrait slug={portraitOf(thing)} symbol={standIn(thing, count)} small />
												<div>
													<p class="name">
														{#if count > 1}{count} civilians{:else}<EntityLink
																entity={profile?.entity ?? thing.entity}
															/>{/if}
													</p>
													{#if profile}<p class="roles"><GuideRole role={profile.role} /></p>{/if}
													{#if count > 1}<p class="roles">
															Each offers {plural(thing.items.length, 'item', 'items')} in dialogue
														</p>{:else}{#each thing.roles as role (role.kind)}<p class="roles">
																{placeRoles[role.kind]?.(role.items.length)}
															</p>{/each}{/if}
												</div>
											</div>
											{#if thing.items.length}<ItemStrip
													items={thing.items.map((entry) => entry.item)}
													shown={5}
													label="Items from {thing.entity.name}"
												/>{/if}
										</div>
									</Card>
								{/each}
							</CardGrid>
						{:else}{@render cards(section.shown, section.title)}{/if}
					{/if}
				</Section>{/if}{/each}
		{#if finding && !sections.some((section) => section.shown.length)}<p class="surface muted">
				Nothing here gives such an item. Pick another kind or clear the name.
			</p>{/if}
		{#if place.lessons.length && !finding}<Section
				id="lessons"
				title="Learned Here"
				count={place.lessons.length}
			>
				<CardGrid rows={2} columns={4} small label="Skills and spellsongs learned in {place.name}">
					{#each place.lessons as lesson (lesson.relationId)}<Card>
							<p
								class="name"
								data-relation-id={lesson.relationId}
								data-relation-direction="outgoing"
							>
								<EntityLink entity={lesson.entity} icon />
							</p>
							<p class="roles">
								{lesson.kind === 'noteSheet' ? 'From a note sheet' : 'From a skill book'}
							</p>
						</Card>{/each}
				</CardGrid>
			</Section>{/if}
		{#if place.events.length && !finding}<Section
				id="events"
				title="Events"
				count={place.events.length}
			>
				<CardGrid rows={3} columns={4} label="Events in {place.name}">
					{#each place.events as happening (happening.event.name)}<Card>
							<p class="name">
								<EntityLink entity={happening.event.page}>{happening.event.name}</EntityLink>
							</p>
							<p class="roles">{formatDays(happening.chance)} here</p>
							<p class="roles" data-game>{happening.description}</p>
						</Card>{/each}
				</CardGrid>
			</Section>{/if}
		{#if guides.jobs.length}<Section title="Quests" id="quests" count={guides.jobs.length}>
				<CardGrid rows={2} columns={3} label="Quests in {place.name}">
					{#each guides.jobs as job (job.entity.key)}<Card>
							<div>
								<p class="name"><EntityLink entity={job.entity} /></p>
								<p class="roles"><GuideText text={job.label} refs={job.contacts} /></p>
							</div>
							<p class="summary"><GuideText text={job.summary} refs={references} /></p>
						</Card>{/each}
				</CardGrid>
			</Section>{/if}
	</div>
</EntityPage>

<style>
	.identity {
		display: flex;
		align-items: center;
		gap: var(--gap-block);
		overflow-wrap: anywhere;
	}
	/* The goods end every card of a line together, however many lines the roles take. */
	.person {
		display: grid;
		align-content: space-between;
		gap: var(--gap-block);
	}
	.face,
	.tile-icon > :global(svg) {
		width: 100%;
		height: 100%;
		border-radius: var(--radius-1);
		background: var(--surface-portrait);
		object-fit: cover;
		object-position: top;
	}
	.summary {
		margin: 0;
		font-size: var(--type-meta);
	}
	.place {
		display: grid;
		gap: var(--gap-section);
	}
	/* The place's scene opens the page in the frame its card gives it, cut to a band so the overview stays on the
	   first screen. */
	.scene {
		overflow: hidden;
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-2);
		background: var(--surface-panel);
	}
	.scene :global(img) {
		max-height: var(--size-render);
	}
	.tile {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
		font-weight: var(--weight-strong);
	}
	.tile-icon {
		flex: none;
		width: var(--size-icon-pair);
		height: var(--size-icon-pair);
	}
	.dense .tile-icon {
		width: var(--size-icon-row);
		height: var(--size-icon-row);
	}
	.tile-icon > :global(.person-symbol) {
		padding: var(--inset-line);
	}
	.tile-icon > :global([data-ui='slot']) {
		width: 100%;
		height: 100%;
	}
	@media (width < 40rem) {
		.tile-icon {
			width: var(--size-icon-row);
			height: var(--size-icon-row);
		}
	}
	.name {
		margin: 0;
		font-weight: var(--weight-strong);
	}
	.name[data-board]:focus {
		outline: var(--focus-width) solid var(--focus);
		outline-offset: var(--focus-offset);
	}
	.roles {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--type-meta);
	}
	.ground {
		display: block;
		overflow-wrap: anywhere;
	}
</style>
