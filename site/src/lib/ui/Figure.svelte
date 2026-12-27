<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { EntityReference } from '#lib/site-data.js';
	import CreaturePortrait from '#lib/creatures/CreaturePortrait.svelte';
	import Arch from './Arch.svelte';
	import EntityLink from './EntityLink.svelte';
	import type { FigurePicture } from './figure.js';
	/**
	 * One thing that has a page or a picture, as every page shows it: the picture, its name and at most one line that
	 * neither of them says. It has no box, because the picture already sets it apart. The whole figure is one link.
	 */
	let {
		entity,
		href,
		name = entity?.name ?? '',
		game = false,
		picture,
		line,
		offer,
		onclick,
		more
	}: {
		/** The thing's page, with its preview. */
		entity?: EntityReference;
		/** An address that is not a thing's page, such as a list. */
		href?: string;
		name?: string;
		/** Whether the name is the game's own. An entity's always is. */
		game?: boolean;
		picture: FigurePicture;
		line?: string | null;
		/** The offer that a link from a shop leads to on the thing's page. */
		offer?: string | null;
		onclick?: () => void;
		/** What needs a hint or a link of its own, such as a chance or a condition. It stands under the figure's link. */
		more?: Snippet;
	} = $props();
</script>

{#snippet content()}<span class={['picture', picture.shape]}>
		{#if picture.shape === 'photo'}{#if picture.src}<img
					src={picture.src}
					alt=""
					width="1600"
					height="900"
					loading="lazy"
				/>{/if}
		{:else if picture.shape === 'icon'}{#if picture.icon}<img
					src="/icons/{picture.icon}-160.webp"
					alt=""
					width="160"
					height="160"
					loading="lazy"
				/>{/if}
		{:else}<Arch>
				<span class="stage">
					{#if picture.shape === 'symbol'}{@const Symbol = picture.symbol}<Symbol
							aria-hidden="true"
						/>{:else if picture.shape === 'creature'}<span class="beast">
							<CreaturePortrait image={picture.portrait} crop="full" size="100%" />
						</span>{:else}<img src={picture.src} alt="" loading="lazy" />{/if}
				</span>
			</Arch>{/if}
	</span>
	<span class="name" data-game={game || undefined}>{name}</span>
	{#if line}<span class="line">{line}</span>{/if}{/snippet}

<div class="figure" data-ui="figure">
	{#if entity}<EntityLink {entity} {offer} class="figure-body" pictured>
			{@render content()}
		</EntityLink>
	{:else if href}<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass addresses they resolved. -->
		<a class="figure-body" {href} {onclick}>{@render content()}</a>
	{:else}<div class="figure-body">{@render content()}</div>{/if}
	{#if more}<div class="more">{@render more()}</div>{/if}
</div>

<style>
	.figure {
		display: grid;
		min-width: 0;
	}
	.figure :global(.figure-body) {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		justify-items: center;
		gap: var(--gap-line);
		color: var(--text);
		text-align: center;
		text-decoration: none;
	}
	.figure :global(a.figure-body:hover .name) {
		color: var(--accent-hover);
	}
	.name {
		font-family: var(--font-heading);
		font-size: var(--type-figure);
		line-height: var(--leading-title);
		margin-inline: calc(-1 * var(--gap-figure-name));
		overflow-wrap: anywhere;
		text-wrap: balance;
	}
	.line,
	.more {
		color: var(--text-muted);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
		text-align: center;
		text-wrap: balance;
	}
	.more {
		display: grid;
		justify-items: center;
		gap: var(--gap-line);
		min-width: 0;
		margin-top: var(--gap-line);
	}
	.more :global(:is(ul, details ul)) {
		padding: 0;
		list-style: none;
	}
	.more :global(li) {
		line-height: inherit;
	}
	.picture {
		display: block;
		width: 100%;
		margin-bottom: var(--gap-inline);
	}
	.stage {
		display: grid;
		position: relative;
		overflow: hidden;
		place-items: center;
		aspect-ratio: 19 / 22;
		/* The figure would otherwise ask for a taller row than the arch has. */
		contain: size;
		padding: var(--inset-arch-card);
		clip-path: var(--arch-shape);
	}
	.stage > img {
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: contain;
		filter: var(--subject-edge);
	}
	.creature .stage {
		padding: var(--inset-arch-figure);
	}
	.beast {
		height: 100%;
		aspect-ratio: 1;
		filter: var(--subject-edge);
	}
	.symbol .stage > :global(svg) {
		width: 40%;
		height: auto;
		color: var(--text-soft);
	}
	/* A person fills the arch from the waist up, so the face is large. */
	.person .stage {
		align-items: start;
		padding-inline: 0;
		padding-bottom: 0;
	}
	.person img {
		width: auto;
		max-width: none;
		height: 165%;
	}
	/* Icons stand close together, so their names are set in the narrower face. */
	.icon + .name {
		font-family: var(--font-body);
		font-size: var(--type-1);
	}
	.photo {
		overflow: hidden;
		aspect-ratio: 16 / 9;
		border-radius: var(--radius-2);
		background: var(--surface-raised);
	}
	.photo img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
	}
	/* Some icons fill their square and some are cut out, so each stands on the same ground. */
	.icon {
		overflow: hidden;
		aspect-ratio: 1;
		border-radius: var(--radius-2);
		background: var(--surface-icon);
	}
	.icon img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
		filter: var(--icon-edge);
	}
</style>
