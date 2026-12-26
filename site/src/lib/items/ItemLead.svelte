<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ItemPage, RenderBody } from '../site-data.js';
	import Hint from '../ui/Hint.svelte';
	import { pageRows } from './game-card.js';
	/** The top of an item page: the picture beside the name, the figures and the game's description. */
	let { item, children }: { item: ItemPage; children: Snippet } = $props();
	const bodyNames: Record<RenderBody, string> = { male: 'Male', female: 'Female' };
	let body = $state<RenderBody>('male');
	// The male body comes first, as character creation starts with it, and armor without body meshes has one render.
	const render = $derived(item.renders.find((entry) => entry.body === body) ?? item.renders[0]);
	/** Gear is told apart by its looks, so its picture is larger. */
	const gear = $derived(item.category.slug === 'weapon' || item.category.slug === 'armor');
	const figures = $derived(pageRows(item).figures);
	// A part's figures are what it adds to a weapon, which the bare words damage and speed would not say.
	const labels: Record<string, string> = {
		'Damage Contribution': 'Adds Damage',
		'Speed Contribution': 'Adds Speed'
	};
</script>

<div class="lead">
	{#if render || item.icon}<div class="look" class:gear>
			<div class="picture">
				{#if render}<img
						src={`/renders/${render.hash}-320.webp`}
						srcset={`/renders/${render.hash}-320.webp 320w, /renders/${render.hash}-640.webp 640w`}
						sizes="15rem"
						alt={item.renders.length > 1 ? `${item.name} on the ${render.body} body` : ''}
						width={render.width}
						height={render.height}
					/>{:else}<img src={`/icons/${item.icon}-160.webp`} alt="" width="160" height="160" />{/if}
			</div>
			{#if item.renders.length > 1}<div class="bodies" role="group" aria-label="Body">
					{#each item.renders as entry (entry.body)}<button
							type="button"
							aria-pressed={entry.body === render.body}
							onclick={() => (body = entry.body)}
						>
							{bodyNames[entry.body]}
						</button>{/each}
				</div>{/if}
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
	.look {
		display: grid;
		flex: none;
		gap: var(--gap-inline);
	}
	.gear .picture {
		width: var(--size-tile-gear);
		height: var(--size-tile-gear);
	}
	.bodies {
		display: grid;
		grid-auto-columns: 1fr;
		grid-auto-flow: column;
		gap: var(--gap-inline);
	}
	button {
		padding: var(--inset-line);
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-1);
		background: none;
		color: var(--text-muted);
		font-size: var(--type-meta);
	}
	button[aria-pressed='true'] {
		border-color: var(--accent);
		color: var(--text);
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
		.picture,
		.gear .picture {
			width: var(--size-tile-phone);
			height: var(--size-tile-phone);
			padding: var(--inset-cell);
		}
		dl {
			gap: var(--gap-inline) var(--gap-block);
		}
	}
</style>
