<script lang="ts">
	import type { EntityReference } from '#lib/site-data.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	/** A person or quest as a picture with its name and one line, as places and creatures show in galleries. */
	let {
		entity,
		picture,
		shape,
		line
	}: {
		entity: EntityReference;
		picture: string | null;
		shape: 'portrait' | 'scene';
		line: string;
	} = $props();
</script>

<EntityLink {entity} class="guide-card" pictured>
	<span class="picture {shape}">
		{#if picture}<img src={picture} alt="" loading="lazy" />{/if}
	</span>
	<span class="caption">
		<span class="name" data-game>{entity.name}</span>
		<span class="line">{line}</span>
	</span>
</EntityLink>

<style>
	:global(.guide-card) {
		display: flex;
		height: 100%;
		flex-direction: column;
		overflow: hidden;
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-2);
		background: var(--surface-panel);
		text-decoration: none;
	}
	:global(.guide-card:hover) {
		border-color: var(--border-control);
		background: var(--surface-raised);
	}
	.picture {
		display: block;
		overflow: hidden;
		background: var(--surface-portrait);
	}
	.portrait {
		aspect-ratio: 1;
	}
	.scene {
		aspect-ratio: 16 / 9;
	}
	img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	.portrait img {
		object-position: center top;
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
		overflow-wrap: anywhere;
	}
	.line {
		color: var(--text-muted);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
		text-wrap: pretty;
	}
</style>
