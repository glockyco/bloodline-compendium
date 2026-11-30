<script lang="ts">
	import type { EntityReference } from '#lib/site-data.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import SceneImage from './SceneImage.svelte';

	let {
		entity,
		name = entity.name,
		scene = 'places',
		facts
	}: {
		entity: EntityReference;
		name?: string;
		scene?: 'places' | 'events';
		/** Short facts of what is there, under the name, each kept on one line. */
		facts?: string[];
	} = $props();
</script>

<EntityLink {entity} class="destination-card" pictured>
	<span class="scene">
		<SceneImage kind={scene} slug={scene === 'events' ? entity.fragment : entity.slug} />
	</span>
	<span class="caption">
		<span class="name">{name}</span>
		{#if facts?.length}<span class="facts"
				>{#each facts as fact (fact)}<span>{fact}</span>{/each}</span
			>{/if}
	</span>
</EntityLink>

<style>
	/* The name alone reads as every entity link does, underlined in the link colour, on a card that frames its scene,
	   so the facts under it are not underlined with it. */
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
		gap: var(--gap-line);
		padding: var(--inset);
	}
	.name {
		line-height: var(--leading-data);
		text-decoration: underline;
		text-underline-offset: var(--underline-offset);
		text-wrap: pretty;
	}
	/* The facts wrap whole and without separators, so no line ends or starts on a dot. */
	.facts {
		display: flex;
		flex-wrap: wrap;
		gap: 0 var(--gap-block);
		color: var(--text-muted);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.facts span {
		white-space: nowrap;
	}
	@media (width < 40rem) {
		/* A name alone keeps room for two lines, so names in a row of cards end level. Facts under it end the card
		   instead. */
		.name {
			overflow-wrap: anywhere;
		}
		.name:only-child {
			min-block-size: calc(2 * var(--type-1) * var(--leading-data));
		}
	}
</style>
