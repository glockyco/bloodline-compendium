<script lang="ts">
	import { page } from '$app/state';
	import type { PlaceThing } from '#lib/places/PlacePage.svelte';
	import { placeRoles } from '#lib/labels.js';
	import ItemStrip from '#lib/entity/ItemStrip.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Card from '#lib/ui/Card.svelte';
	import CardGrid from '#lib/ui/CardGrid.svelte';
	import CreatureBust from '#lib/creatures/CreatureBust.svelte';

	let { things, title }: { things: PlaceThing[]; title: string } = $props();
</script>

<CardGrid rows={2} columns={4} label={title}>
		{#each things as thing (thing.entity.key ?? thing.entity.name)}
			<Card>
				<div class="place-heading">
					<CreatureBust
						image={page.data.creaturePortraits[thing.entity.slug ?? ''] ?? null}
						size="2.5rem"
					/>
					<div class="place-identity">
						<EntityLink entity={thing.entity} />
						<p>
							{thing.roles
								.map((role) => placeRoles[role.kind]?.(role.items.length))
								.filter(Boolean)
								.join(' · ')}
						</p>
					</div>
				</div>
				<ItemStrip
					items={thing.items.map((entry) => entry.item)}
					label="Items from {thing.entity.name}"
				/>
			</Card>
		{/each}
</CardGrid>

<style>
	.place-heading {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
		font-weight: var(--weight-strong);
	}
	.place-identity {
		display: grid;
		justify-items: start;
		min-width: 0;
		overflow-wrap: anywhere;
	}
	p {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--type-meta);
		font-weight: var(--weight-regular);
	}
</style>
