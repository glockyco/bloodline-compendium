<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { ItemPage, RenderBody } from '../site-data.js';
	import Lead from '../entity/Lead.svelte';
	import { pageRows } from './game-card.js';
	/** The top of an item page: the picture beside the name, the figures and the game's description. */
	let { item, children }: { item: ItemPage; children: Snippet } = $props();
	const bodyNames: Record<RenderBody, string> = { male: 'Male', female: 'Female' };
	let body = $state<RenderBody>('male');
	// The male body comes first, as character creation starts with it, and armor without body meshes has one render.
	const render = $derived(item.renders.find((entry) => entry.body === body) ?? item.renders[0]);
	/** Gear is told apart by its looks, so its picture is larger. */
	const gear = $derived(item.category.slug === 'weapon' || item.category.slug === 'armor');
	// A part's figures are what it adds to a weapon, which the bare words damage and speed would not say.
	const labels: Record<string, string> = {
		'Damage Contribution': 'Adds Damage',
		'Speed Contribution': 'Adds Speed'
	};
	const figures = $derived(
		pageRows(item).figures.map((row) => ({ ...row, label: labels[row.label] ?? row.label }))
	);
</script>

{#snippet picture()}{#if render}<img
			src={`/renders/${render.hash}-320.webp`}
			srcset={`/renders/${render.hash}-320.webp 320w, /renders/${render.hash}-640.webp 640w`}
			sizes="15rem"
			alt={item.renders.length > 1 ? `${item.name} on the ${render.body} body` : ''}
			width={render.width}
			height={render.height}
		/>{:else}<img
			src={`/icons/${item.icon}-160.webp`}
			alt=""
			width="160"
			height="160"
		/>{/if}{/snippet}
{#snippet bodies()}<div class="bodies" role="group" aria-label="Body">
		{#each item.renders as entry (entry.body)}<button
				type="button"
				aria-pressed={entry.body === render.body}
				onclick={() => (body = entry.body)}
			>
				{bodyNames[entry.body]}
			</button>{/each}
	</div>{/snippet}

<Lead
	picture={render || item.icon ? picture : undefined}
	large={gear}
	under={item.renders.length > 1 ? bodies : undefined}
	{figures}
	description={item.description}
	{children}
/>

<style>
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
</style>
