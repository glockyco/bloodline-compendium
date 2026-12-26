<script lang="ts">
	import type { Snippet } from 'svelte';
	import Hint from '../ui/Hint.svelte';
	import type { DetailRow } from '../items/game-card.js';
	/**
	 * The opening of every page about one thing: its picture beside the name, the figures a reader compares and what the
	 * game says about it. A thing or person that belongs to a place can show the place at the other edge.
	 */
	let {
		picture,
		large = false,
		fill = false,
		under,
		figures = [],
		description,
		scene,
		children
	}: {
		picture?: Snippet;
		/** Whether the picture is large, for what a player knows by its looks, such as gear and people. */
		large?: boolean;
		/** Whether the picture fills its tile, as a portrait with a ground of its own does. */
		fill?: boolean;
		/** What stands under the picture, such as the choice of a body. */
		under?: Snippet;
		figures?: Pick<DetailRow, 'key' | 'label' | 'values'>[];
		/** The game's own words. */
		description?: string | null;
		scene?: Snippet;
		children: Snippet;
	} = $props();
</script>

<div class="lead">
	{#if picture}<div class="look" class:large>
			<div class="picture" class:fill>{@render picture()}</div>
			{@render under?.()}
		</div>{/if}
	<div class="words">
		<div>{@render children()}</div>
		{#if figures.length}<dl>
				{#each figures as row (row.key)}<div>
						<dt>{row.label}</dt>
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
	</div>
	{#if scene}<div class="scene">{@render scene()}</div>{/if}
</div>

<style>
	.lead {
		display: flex;
		align-items: center;
		gap: var(--gap-groups);
	}
	.look {
		display: grid;
		flex: none;
		gap: var(--gap-inline);
	}
	.large .picture {
		width: var(--size-tile-gear);
		height: var(--size-tile-gear);
	}
	.picture {
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		flex: none;
		width: var(--size-tile);
		height: var(--size-tile);
		padding: var(--inset);
		border-radius: var(--radius-2);
		background: var(--surface-icon);
	}
	.picture :global(img) {
		width: 100%;
		height: 100%;
		object-fit: contain;
		filter: var(--icon-edge);
	}
	.picture.fill {
		padding: 0;
		overflow: hidden;
	}
	.fill :global(img) {
		object-fit: cover;
		object-position: center top;
		filter: none;
	}
	.scene {
		flex: none;
		width: var(--size-lead-scene);
		margin-left: auto;
		overflow: hidden;
		border-radius: var(--radius-2);
	}
	/* Below desktop width the place takes a line of its own, so it does not press on the name. */
	@media (width < 64rem) {
		.lead:has(> .scene) {
			flex-wrap: wrap;
		}
		.scene {
			flex: 1 1 100%;
			margin-left: 0;
		}
	}
	.words {
		flex: 1 1 0;
		display: grid;
		gap: var(--gap-block);
		min-width: 0;
	}
	dl {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-inline) var(--gap-section);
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
	p {
		max-width: var(--size-measure);
		margin: 0;
		color: var(--text-soft);
	}
	@media (width < 40rem) {
		.lead {
			align-items: start;
			gap: var(--gap-block);
		}
		.picture,
		.large .picture {
			width: var(--size-tile-phone);
			height: var(--size-tile-phone);
			padding: var(--inset-cell);
		}
		dl {
			gap: var(--gap-inline) var(--gap-block);
		}
	}
</style>
