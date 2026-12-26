<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ItemPage } from '../site-data.js';
	import Hint from '../ui/Hint.svelte';
	import { detailRows } from './game-card.js';
	/** The top of an open item page: the picture beside the name, the figures and the game's description. */
	let { item, children }: { item: ItemPage; children: Snippet } = $props();
	const render = $derived(item.renders[0]);
	// What the item does comes before what it is worth.
	const figures = $derived(
		detailRows(item.facts)
			.filter((row) => !row.prose)
			.sort((a, b) => Number(a.key === 'sells-for') - Number(b.key === 'sells-for'))
	);
	// A part's figures are what it adds to a weapon, which the bare words damage and speed would not say.
	const labels: Record<string, string> = {
		'Damage Contribution': 'Adds Damage',
		'Speed Contribution': 'Adds Speed'
	};
</script>

<div class="lead">
	{#if render || item.icon}<div class="picture">
			{#if render}<img
					src={`/renders/${render.hash}-320.webp`}
					alt=""
					width={render.width}
					height={render.height}
				/>{:else}<img src={`/icons/${item.icon}-160.webp`} alt="" width="160" height="160" />{/if}
		</div>{/if}
	<div class="words">
		<div>{@render children()}</div>
		{#if figures.length}<dl>
				{#each figures as row (row.key)}<div>
						<dt>{labels[row.label] ?? row.label}</dt>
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
		{#if item.description}<p data-game>{item.description}</p>{/if}
	</div>
</div>

<style>
	.lead {
		display: flex;
		align-items: center;
		gap: var(--gap-groups);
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
	.picture img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		filter: var(--icon-edge);
	}
	.words {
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
		.picture {
			width: var(--size-tile-phone);
			height: var(--size-tile-phone);
			padding: var(--inset-cell);
		}
		dl {
			gap: var(--gap-inline) var(--gap-block);
		}
	}
</style>
