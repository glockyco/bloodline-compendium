<script lang="ts">
	import { afterNavigate } from '$app/navigation';
	import { resolve } from '$app/paths';
	import {
		ChevronDown,
		Users,
		ScrollText,
		ClipboardList,
		Cog,
		Hammer,
		MapPin,
		Network,
		Package,
		PawPrint,
		Pickaxe,
		Zap
	} from '@lucide/svelte';
	import { tick } from 'svelte';
	import type { browseKinds } from '#lib/entities.js';
	import type { EntityKind } from '#lib/site-data.js';

	let {
		browse,
		current
	}: {
		browse: ReturnType<typeof browseKinds>;
		current: (path: string) => 'page' | undefined;
	} = $props();

	const groups: { name: string; kinds: (EntityKind | 'planner')[] }[] = [
		{ name: 'World', kinds: ['place', 'character', 'questGuide', 'creature', 'mechanic'] },
		{ name: 'Character', kinds: ['discipline', 'skill', 'planner'] },
		{ name: 'Gear and Crafting', kinds: ['item', 'resource', 'profession'] }
	];
	const entries = {
		character: { line: 'Quest givers and merchants', icon: Users },
		questGuide: { line: 'Walkthroughs and rewards', icon: ScrollText },
		place: { line: 'Areas and what you find there', icon: MapPin },
		creature: { line: 'Levels, attacks and drops', icon: PawPrint },
		resource: { line: 'Plants, ore and where to gather them', icon: Pickaxe },
		mechanic: { line: 'Combat, progression and world events', icon: Cog },
		discipline: { line: 'Skill trees and what they unlock', icon: Network },
		skill: { line: 'Abilities, damage and effects', icon: Zap },
		profession: { line: 'Crafting and gathering levels', icon: Hammer },
		planner: { line: 'Plan levels, attributes and skill points', icon: ClipboardList },
		item: { line: 'Weapons, armor and materials', icon: Package }
	} as const;
	const destinations = $derived([
		...browse,
		{ kind: 'planner' as const, label: 'Character Planner', path: resolve('planner/') }
	]);
	const grouped = $derived(
		groups.map(({ name, kinds }) => ({
			name,
			links: kinds.flatMap((kind) => destinations.filter((entry) => entry.kind === kind))
		}))
	);
	let open = $state(false);
	let toggle: HTMLButtonElement;
	let panel: HTMLElement;

	async function show() {
		open = true;
		await tick();
		panel.querySelector('a')?.focus();
	}

	function escape(event: KeyboardEvent) {
		if (!open || event.key !== 'Escape' || event.defaultPrevented) return;
		event.preventDefault();
		open = false;
		toggle.focus();
	}

	function outside(event: PointerEvent) {
		if (
			open &&
			event.target instanceof Node &&
			!panel.contains(event.target) &&
			!toggle.contains(event.target)
		)
			open = false;
	}

	afterNavigate(() => (open = false));
</script>

<svelte:window onkeydown={escape} onpointerdown={outside} />

<button
	class="browse-toggle"
	type="button"
	aria-expanded={open}
	aria-controls="browse-destinations"
	bind:this={toggle}
	onclick={() => (open ? (open = false) : void show())}
>
	Browse
	<ChevronDown size="var(--size-chevron)" aria-hidden="true" />
</button>

{#snippet links(group: (typeof grouped)[number])}
	<ul>
		{#each group.links as entry (entry.kind)}
			{@const detail = entries[entry.kind as keyof typeof entries]}
			{@const Icon = detail?.icon}
			<li>
				<a href={entry.path} aria-current={current(entry.path)}>
					{#if Icon}<span class="icon" aria-hidden="true">
							<Icon size="var(--size-icon-inline)" strokeWidth={1.75} />
						</span>{/if}
					<span class="entry-text">
						<span class="entry-name">{entry.label}</span>
						{#if detail}<span class="entry-line">{detail.line}</span>{/if}
					</span>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<nav
	id="browse-destinations"
	class="browse-panel"
	aria-label="Browse"
	hidden={!open}
	bind:this={panel}
>
	{#each grouped as group (group.name)}
		{#if group.links.length}
			<div>
				<h2>{group.name}</h2>
				{@render links(group)}
			</div>
		{/if}
	{/each}
</nav>

<style>
	.browse-toggle {
		display: inline-flex;
		flex: none;
		align-items: center;
		gap: var(--gap-inline);
		background: var(--surface-panel);
		font-weight: var(--weight-strong);
	}
	.browse-toggle[aria-expanded='true'] {
		border-color: var(--gold);
		color: var(--text-warning);
	}
	.browse-toggle[aria-expanded='true'] :global(svg) {
		transform: rotate(180deg);
	}
	.browse-panel {
		position: absolute;
		z-index: var(--layer-tooltip);
		inset-block-start: var(--position-below);
		inset-inline: 0;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: var(--gap-groups);
		width: min(calc(100% - 2 * var(--gutter)), calc(var(--size-page) - 2 * var(--gutter)));
		max-height: calc(var(--size-screen) - var(--size-header));
		margin-inline: auto;
		padding: var(--inset-loose);
		overflow: auto;
		border: var(--border-width) solid var(--border-control);
		border-radius: var(--radius-1);
		background: var(--surface-raised);
		box-shadow: var(--shadow-raised);
	}
	.browse-panel:not([hidden]) {
		display: grid;
	}
	h2 {
		padding-block-end: var(--inset-cell);
		border-bottom: var(--border-width) solid var(--border-control);
		color: var(--text-warning);
		font-family: var(--font-body);
		font-size: var(--type-meta);
		font-weight: var(--weight-strong);
	}
	ul {
		display: grid;
		gap: var(--gap-line);
		padding: var(--inset-cell) 0 0;
		list-style: none;
	}
	a {
		display: flex;
		align-items: center;
		gap: var(--gap-block);
		padding: var(--inset-cell);
		border-radius: var(--radius-1);
		color: var(--text);
		text-decoration: none;
	}
	a:is(:hover, :focus-visible, [aria-current='page']) {
		background: var(--surface-hover);
	}
	.icon {
		display: grid;
		flex: none;
		place-items: center;
		width: var(--size-control-compact);
		height: var(--size-control-compact);
		border: var(--border-width) solid var(--border-control);
		border-radius: var(--radius-1);
		background: var(--surface-slot);
		color: var(--text-warning);
	}
	.entry-text {
		display: grid;
		gap: var(--gap-line);
	}
	.entry-name {
		font-weight: var(--weight-strong);
		line-height: var(--leading-heading);
	}
	.entry-line {
		color: var(--text-muted);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	@media (width < 40rem) {
		.browse-toggle {
			order: 1;
			margin-inline-start: auto;
			padding-inline: var(--inset-cell);
		}
		.browse-panel {
			width: 100%;
			grid-template-columns: minmax(0, 1fr);
			gap: var(--gap-block);
			padding: var(--inset) var(--gutter);
			border-start-start-radius: 0;
			border-start-end-radius: 0;
		}
	}
</style>
