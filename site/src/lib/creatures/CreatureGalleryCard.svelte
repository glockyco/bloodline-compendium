<script lang="ts">
	import type { CreatureCardData } from './creature-card.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import CreaturePortrait from './CreaturePortrait.svelte';
	import CreatureVitals from './CreatureVitals.svelte';

	let { creature }: { creature: CreatureCardData } = $props();
</script>

<EntityLink
	entity={{
		kind: 'creature',
		key: creature.key,
		name: creature.name,
		slug: creature.slug,
		icon: null
	}}
	class="creature-gallery-card"
>
	<div class="art">
		<div class="subject"><CreaturePortrait image={creature.image} crop="full" size="100%" /></div>
	</div>
	{#if creature.vitals}
		<CreatureVitals {...creature.vitals} playerLevel={creature.vitals.level.level} compact />
	{/if}
	<span class="caption">
		<span class="name">{creature.name}</span>
		{#if !creature.vitals}<span class="facts">Level unknown</span>{/if}
	</span>
</EntityLink>

<style>
	/* The name alone reads as every entity link does, underlined in the link colour, so the figures beside it are not
	   underlined with it. */
	:global(.creature-gallery-card) {
		display: grid;
		grid-template-rows: auto auto 1fr;
		height: 100%;
		overflow: hidden;
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-2);
		background: var(--surface-panel);
		text-align: center;
		text-decoration: none;
	}
	:global(.creature-gallery-card:hover) {
		border-color: var(--border-control);
		background: var(--surface-raised);
	}
	.art {
		aspect-ratio: 5 / 4;
		/* The square figure would otherwise ask for a taller row than the art takes, and leave a gap under the name. */
		contain: size;
		min-width: 0;
		padding: var(--inset);
		background: var(--surface-portrait);
	}
	.subject {
		display: block;
		height: 100%;
		aspect-ratio: 1;
		margin-inline: auto;
	}
	.caption {
		grid-row: 3;
		display: grid;
		align-content: center;
		gap: var(--gap-line);
		min-width: 0;
		padding: var(--inset);
	}
	.name {
		display: grid;
		align-items: center;
		text-wrap: balance;
		overflow-wrap: anywhere;
		font-size: var(--type-1);
		line-height: var(--leading-data);
		text-decoration: underline;
		text-underline-offset: var(--underline-offset);
	}
	.facts {
		display: grid;
		color: var(--text-muted);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
		align-self: end;
		text-wrap: balance;
	}
</style>
