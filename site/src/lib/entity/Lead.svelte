<script lang="ts">
	import type { Snippet } from 'svelte';
	import EntityLink from '../ui/EntityLink.svelte';
	import Hint from '../ui/Hint.svelte';
	import Arch from '../ui/Arch.svelte';
	import type { EntityReference } from '../site-data.js';
	import type { DetailRow } from '../items/game-card.js';
	import type { Picture } from '../server/pictures.js';
	/**
	 * The opening of every page about one thing: a scene from the game across the window, and below it the name, the
	 * figures a reader compares and what the game says about it on the calm ground of the page. A picture cut out of
	 * its surroundings stands in an arch that rises into the scene, and never on the scene itself, where a thin or
	 * dark one would vanish.
	 */
	let {
		scene = null,
		tall = false,
		picture,
		under,
		figures = [],
		description,
		about,
		children
	}: {
		/** Where a player meets the thing. Without one the page opens with the arch. */
		scene?: Picture | null;
		/** Whether the scene is what the page is about, as on the page of a place. */
		tall?: boolean;
		/** The thing cut out of its surroundings. A scene that shows it already needs none. */
		picture?: Snippet;
		/** What stands under the picture, such as the choice of a body. */
		under?: Snippet;
		figures?: (Pick<DetailRow, 'key' | 'label' | 'values'> & { entity?: EntityReference })[];
		/** The game's own words. */
		description?: string | null;
		/** What the site says about it, in the place of the game's words. */
		about?: Snippet;
		children: Snippet;
	} = $props();
</script>

<div
	class="lead"
	class:pictured={picture}
	class:staged={scene}
	data-scene={tall ? 'tall' : undefined}
>
	{#if scene}<div class="scene" aria-hidden="true">
			<img
				src={scene.src}
				alt=""
				style:object-position={scene.focus}
				style:scale={scene.zoom}
				fetchpriority="high"
			/>
		</div>{/if}
	<div class="words">
		<div class="heading">{@render children()}</div>
		{#if figures.length}<dl>
				{#each figures as row (row.key)}<div>
						<dt>{row.label}</dt>
						{#if row.entity}<dd><EntityLink entity={row.entity} /></dd>{/if}
						{#each row.values as value, index (index)}<dd>
								{#if value.unknown ?? value.hint}<Hint
										text={value.text}
										hint={(value.unknown ?? value.hint)!}
										id={`lead-${row.key}-${index}`}
										soft={value.unknown != null}
									/>{:else}{value.text}{/if}
							</dd>{/each}
					</div>{/each}
			</dl>{/if}
		{#if description}<p data-game>{description}</p>{/if}
		{#if about}<div class="about">{@render about()}</div>{/if}
	</div>
	{#if picture}<div class="subject">
			<Arch><div class="picture" class:chosen={under}>{@render picture()}</div></Arch>
			{#if under}<div class="under">{@render under()}</div>{/if}
		</div>{/if}
</div>

<style>
	.lead {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		column-gap: var(--gap-section);
	}
	.pictured {
		grid-template-columns: var(--size-arch) minmax(0, 1fr);
	}
	/* The scene starts under the site's header and runs from edge to edge, behind the breadcrumbs. */
	.scene {
		position: absolute;
		z-index: var(--layer-backdrop);
		top: 0;
		left: var(--position-center);
		overflow: hidden;
		width: var(--size-window);
		height: var(--size-scene);
		translate: -50%;
		mask-image: var(--scene-end);
		pointer-events: none;
	}
	.scene img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transform-origin: right;
	}
	.scene::after {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--scene-top);
	}
	/* Every name starts right below the scene, so it stays in place from page to page. */
	.words {
		display: grid;
		align-content: start;
		gap: var(--gap-block);
		min-width: 0;
	}
	.staged .words {
		padding-top: var(--inset-scene);
	}
	.pictured:not(.staged) .words {
		padding-top: var(--inset-arch-rise);
	}
	dl {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-inline) var(--gap-groups);
		margin: 0;
	}
	dt {
		color: var(--text-muted);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	dd {
		margin: 0;
		font-size: var(--type-2);
		font-weight: var(--weight-strong);
		line-height: var(--leading-heading);
	}
	.about :global(p) {
		margin: 0;
		color: var(--text-soft);
		font-size: var(--type-1);
	}
	p {
		max-width: var(--size-measure);
		margin: 0;
		color: var(--text-soft);
	}
	.subject {
		display: grid;
		grid-row: 1;
		grid-column: 1;
		align-content: start;
	}
	.staged .subject {
		padding-top: var(--inset-arch-top);
	}
	.picture {
		display: grid;
		position: relative;
		overflow: hidden;
		place-items: center;
		height: var(--size-arch-height);
		padding: var(--inset-arch);
		clip-path: var(--arch-shape);
	}
	.picture :global(img) {
		width: auto;
		max-width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: contain;
		filter: var(--subject-edge);
	}
	/* The game's own icon is a small square, which only blurs when it grows. */
	.picture :global(img.icon) {
		height: auto;
		max-height: var(--size-arch-icon);
		border-radius: var(--radius-2);
	}
	/* A spear is a line when it stands upright, so a thin thing lies across, as the game's icons do. */
	.picture :global(img.thin) {
		position: absolute;
		top: var(--position-across);
		left: var(--position-center);
		max-width: none;
		height: calc(var(--size-arch-height) * 0.98);
		rotate: 30deg;
		translate: -50% -50%;
		filter: var(--subject-edge-thin);
	}
	/* The foot of the arch cuts a person at the waist, so the face is large. */
	.picture:has(:global(img.person)) {
		align-items: start;
		padding-inline: 0;
		padding-bottom: 0;
	}
	.picture :global(img.person) {
		max-width: none;
		height: 165%;
	}
	/* The choice under a picture stands inside the foot of the arch, where the picture leaves it room. */
	.under {
		grid-row: 1;
		grid-column: 1;
		align-self: end;
		justify-self: center;
		z-index: var(--layer-table-heading);
		padding-bottom: var(--inset);
	}
	.subject > :global(.arch) {
		grid-row: 1;
		grid-column: 1;
	}
	.chosen {
		padding-bottom: var(--inset-arch-choice);
	}
	/* Below desktop width only the name stands beside the arch, and the rest has the page's whole width. */
	@media (width < 64rem) {
		.lead {
			gap: var(--gap-block) var(--gap-heading);
		}
		.pictured .words {
			display: contents;
		}
		.pictured .words > * {
			grid-column: 1 / -1;
		}
		.pictured .words > .heading {
			grid-row: 1;
			grid-column: 2;
		}
		.pictured.staged .heading {
			padding-top: var(--inset-scene);
		}
		.pictured:not(.staged) .heading {
			padding-top: var(--gap-section);
		}
		.pictured .heading :global(h1) {
			font-size: var(--type-3);
		}
		.under {
			grid-row: 2;
			padding-top: var(--inset-cell);
			padding-bottom: 0;
		}
		.chosen {
			padding: var(--inset-arch);
		}
	}
	@media (width < 40rem) {
		dl {
			gap: var(--gap-inline) var(--gap-block);
		}
	}
</style>
