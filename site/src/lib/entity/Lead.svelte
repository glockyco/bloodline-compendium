<script lang="ts">
	import type { Snippet } from 'svelte';
	import EntityLink from '../ui/EntityLink.svelte';
	import Hint from '../ui/Hint.svelte';
	import type { EntityReference } from '../site-data.js';
	import type { DetailRow } from '../items/game-card.js';
	import type { Picture } from '../server/pictures.js';
	/**
	 * The opening of every page about one thing: its name, the figures a reader compares and what the game says about it
	 * on the calm ground of the page, and beside them a scene from the game across the rest of the window. A picture cut
	 * out of its surroundings never stands on the scene itself, where a thin or dark one would vanish. It gets a violet
	 * light of its own, and the scene begins behind its far side.
	 */
	let {
		scene = null,
		picture,
		under,
		figures = [],
		description,
		about,
		children
	}: {
		/** Where a player meets the thing. Without one the light alone fills the space. */
		scene?: Picture | null;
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

<div class="lead" class:pictured={picture} class:bare={!picture && !scene}>
	{#if scene}<div class="scene" aria-hidden="true">
			<div class="frame">
				<img
					src={scene.src}
					alt=""
					style:object-position={scene.focus}
					style:scale={scene.zoom}
					fetchpriority="high"
				/>
			</div>
		</div>{/if}
	<div class="words">
		<div>{@render children()}</div>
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
			<div class="picture">{@render picture()}</div>
			{@render under?.()}
		</div>{/if}
</div>

<style>
	.lead {
		display: grid;
		grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
		align-items: center;
		gap: var(--gap-page);
		min-height: var(--size-opening);
	}
	.pictured {
		grid-template-columns: minmax(0, 5fr) minmax(0, 4fr) minmax(0, 3fr);
	}
	.bare {
		grid-template-columns: minmax(0, 1fr);
		min-height: 0;
	}
	/* The scene starts under the site's header and runs to the window's edge, behind the breadcrumbs. */
	.scene {
		position: absolute;
		z-index: var(--layer-backdrop);
		top: 0;
		left: var(--position-center);
		overflow: hidden;
		width: var(--size-window);
		height: var(--size-scene);
		translate: -50%;
		pointer-events: none;
	}
	.frame {
		overflow: hidden;
		position: absolute;
		inset: 0 0 0 auto;
		width: 66%;
		height: 100%;
		mask-image: var(--scene-side), var(--scene-end);
		mask-composite: intersect;
	}
	.pictured .frame {
		width: 52%;
	}
	.frame img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transform-origin: right;
	}
	/* Every name starts at the same height, so it stays in place from page to page. */
	.words {
		display: grid;
		align-self: start;
		gap: var(--gap-block);
		min-width: 0;
		padding-top: var(--gap-page);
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
		position: relative;
		display: grid;
		grid-template-rows: minmax(0, 1fr) auto;
		justify-items: center;
		gap: var(--gap-block);
		height: var(--size-opening);
	}
	.subject::before {
		content: '';
		position: absolute;
		z-index: var(--layer-shade);
		top: var(--position-center);
		left: var(--position-center);
		width: min(calc(var(--size-opening) * 1.9), var(--size-window));
		height: calc(var(--size-opening) * 1.4);
		translate: -50% -50%;
		background: var(--subject-light);
	}
	.picture {
		position: relative;
		display: grid;
		place-items: center;
		width: 100%;
		min-height: 0;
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
		height: var(--size-tile);
		border-radius: var(--radius-2);
	}
	/* A spear is a line when it stands upright, so a thin thing lies across, as the game's icons do. */
	.picture :global(img.thin) {
		position: absolute;
		top: var(--position-center);
		left: var(--position-center);
		max-width: none;
		height: calc(var(--size-opening) * 1.4);
		rotate: 55deg;
		translate: -50% -50%;
	}
	/* Below desktop width the picture heads the page and the words follow it. */
	@media (width < 64rem) {
		.lead {
			grid-template-columns: minmax(0, 1fr);
			gap: var(--gap-block);
			min-height: 0;
			padding-top: var(--inset-scene);
		}
		.pictured,
		.bare {
			padding-top: 0;
		}
		.words {
			padding-top: 0;
		}
		.subject {
			grid-row: 1;
		}
		.frame,
		.pictured .frame {
			width: 100%;
			mask-image: var(--scene-end);
		}
		/* The breadcrumbs stand on the scene here, so its top edge darkens under them. */
		.scene::after {
			content: '';
			position: absolute;
			inset: 0 0 auto;
			height: var(--size-scene-overlap);
			background: linear-gradient(var(--surface-veil) 35%, var(--surface-fade));
		}
	}
	@media (width < 40rem) {
		dl {
			gap: var(--gap-inline) var(--gap-block);
		}
	}
</style>
