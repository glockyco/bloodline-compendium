<script lang="ts">
	import type { EntityReference } from '#lib/site-data.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import SceneImage from './SceneImage.svelte';

	let {
		entity,
		name = entity.name,
		scene = 'places'
	}: {
		entity: EntityReference;
		name?: string;
		scene?: 'places' | 'events';
	} = $props();
</script>

<EntityLink {entity} class="destination-card" pictured>
	<span class="scene">
		<SceneImage kind={scene} slug={scene === 'events' ? entity.fragment : entity.slug} />
	</span>
	<span class="caption">
		<span class="name">{name}</span>
	</span>
</EntityLink>

<style>
	/* The name reads as every entity link does, underlined in the link colour, on a card that frames its scene. */
	:global(.destination-card) {
		display: flex;
		flex-direction: column;
		overflow: hidden;
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-2);
		background: var(--surface-panel);
		text-decoration: none;
	}
	.scene {
		display: block;
		aspect-ratio: 16 / 9;
		background: var(--surface-raised);
	}
	:global(.destination-card:hover) {
		border-color: var(--border-control);
		background: var(--surface-raised);
	}
	.caption {
		display: grid;
		align-content: start;
		padding: var(--inset);
	}
	.name {
		line-height: var(--leading-data);
		text-decoration: underline;
		text-underline-offset: var(--underline-offset);
		text-wrap: balance;
	}
	@media (width < 40rem) {
		.name {
			min-block-size: calc(2 * var(--type-1) * var(--leading-data));
			overflow-wrap: anywhere;
		}
	}
</style>
