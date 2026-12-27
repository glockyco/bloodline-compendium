<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Picture } from '../server/pictures.js';
	import type { ItemPage, RenderBody } from '../site-data.js';
	import Lead from '../entity/Lead.svelte';
	import { pageRows } from './game-card.js';
	/** The top of an item page: the picture beside the name, the figures and the game's description. */
	let { item, scene, children }: { item: ItemPage; scene: Picture | null; children: Snippet } =
		$props();
	const bodyNames: Record<RenderBody, string> = { male: 'Male', female: 'Female' };
	let body = $state<RenderBody>('male');
	// The male body comes first, as character creation starts with it, and armor without body meshes has one render.
	const render = $derived(item.renders.find((entry) => entry.body === body) ?? item.renders[0]);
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
			class:thin={render.width / render.height < 0.42}
			src={`/renders/${render.hash}-320.webp`}
			srcset={`/renders/${render.hash}-320.webp 320w, /renders/${render.hash}-640.webp 640w`}
			sizes="24rem"
			alt={item.renders.length > 1 ? `${item.name} on the ${render.body} body` : ''}
			width={render.width}
			height={render.height}
		/>{:else}<img
			class="icon"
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
	{scene}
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
		gap: var(--gap-block);
	}
	button {
		padding: var(--inset-line) var(--inset);
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-1);
		background: var(--surface-veil);
		color: var(--text-soft);
		font-size: var(--type-meta);
	}
	button:hover {
		border-color: var(--border-control);
		color: var(--text);
	}
	button[aria-pressed='true'] {
		border-color: var(--accent);
		color: var(--text);
	}
</style>
