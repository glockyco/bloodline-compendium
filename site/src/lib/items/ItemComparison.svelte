<script module lang="ts">
	// The level a reader enters holds for every part of the profession, so it stays from version to version and part to
	// part until the page reloads.
	const entered = $state<Record<string, number | null>>({});
</script>

<script lang="ts">
	import { onMount, tick } from 'svelte';
	import EntityLink from '../ui/EntityLink.svelte';
	import Section from '../ui/Section.svelte';
	import { formatNumber } from '../format.js';
	import {
		compare,
		comparisonPreview,
		type Comparison,
		type ComparisonKind,
		type ComparisonRow
	} from './comparison.js';
	/**
	 * The other items of the same kind, grouped by what they gain over this one. The page carries the first rows, and the
	 * rest loads when the reader asks for it or enters another level.
	 */
	let {
		own,
		kind,
		profession,
		start,
		first,
		id
	}: {
		own: ComparisonRow;
		kind: ComparisonKind;
		/** The profession whose level decides what a reader can make, for a kind that is compared by level. */
		profession?: string;
		/** The level the first comparison is for. */
		start: number;
		first: Comparison;
		id: string;
	} = $props();
	let rows = $state<ComparisonRow[]>();
	let open = $state<string | null>(null);
	let failed = $state(false);
	let ready = $state(false);
	let table = $state<HTMLTableElement>();
	const level = $derived(profession && profession in entered ? entered[profession] : start);
	const reached = $derived(level == null ? start : Math.max(1, Math.floor(level)));
	const found = $derived(rows ? compare(own, rows, kind, reached) : first);
	const one = $derived(kind.one.toLowerCase());
	const many = $derived(kind.many.toLowerCase());
	const columns = $derived(3 + Number(Boolean(kind.figures[1])) + Number(kind.byLevel));
	const summary = $derived(
		[
			!found.groups.length
				? kind.byLevel
					? `No other ${one} adds more ${kind.words} at this level.`
					: `Nothing else you can get is better in ${kind.words}.`
				: found.worse
					? `${formatNumber(found.worse)} more ${found.worse === 1 ? 'is' : 'are'} worse in ${kind.words}${kind.figures[1] ? ' and better in neither' : ''}.`
					: '',
			found.higher
				? `${formatNumber(found.higher)} more ${found.higher === 1 ? 'needs' : 'need'} a higher level.`
				: ''
		]
			.filter(Boolean)
			.join(' ')
	);
	async function load() {
		if (rows) return;
		try {
			const response = await fetch(`/items/compare/${kind.slug}.json`);
			if (!response.ok) throw Error(String(response.status));
			rows = await response.json();
			failed = false;
		} catch {
			failed = true;
		}
	}
	function enter(value: number | null) {
		entered[profession!] = value;
		open = null;
		void load();
	}
	async function flip(title: string, shown: number) {
		if (open === title) {
			open = null;
			return;
		}
		await load();
		if (!rows) return;
		open = title;
		await tick();
		// Reading continues at the first row that was not there before.
		table
			?.querySelectorAll(`[data-group="${title}"] tr:not(.group)`)
			[shown]?.querySelector('a')
			?.focus();
	}
	onMount(() => {
		ready = true;
		if (profession && profession in entered) void load();
	});
</script>

{#snippet line(part: ComparisonRow, current = false)}<tr class:current>
		<th scope="row">
			<span class="name">
				<span class="thumb">
					{#if part.render}<img
							class:thin={part.render.width / part.render.height < 0.42}
							src={`/renders/${part.render.hash}-320.webp`}
							alt=""
							width={part.render.width}
							height={part.render.height}
							loading="lazy"
						/>{:else if part.icon}<img
							src={`/icons/${part.icon}-48.webp`}
							alt=""
							width="48"
							height="48"
						/>{/if}
				</span>
				<span>
					{#if current}<span data-game>{part.name}</span>{:else}<EntityLink
							entity={{ ...part, kind: 'item', icon: null }}
						/>{/if}
					<span class="made phone">{@render made(part)}</span>
				</span>
			</span>
		</th>
		<td>{formatNumber(part.first)}</td>
		{#if kind.figures[1]}<td>{part.word ?? formatNumber(part.second)}</td>{/if}
		{#if kind.byLevel}<td>{part.level == null ? 'No recipe' : formatNumber(part.level)}</td>{/if}
		<td class="made wide">{@render made(part)}</td>
	</tr>{/snippet}
{#snippet made(part: ComparisonRow)}{part.ways ??
		''}{#each part.inputs ?? [] as input, index (index)}{index ? ', ' : ''}{formatNumber(
			input.quantity
		)}&nbsp;<EntityLink entity={{ ...input.item, kind: 'item', icon: null }} />{/each}{/snippet}

{#snippet levelField()}<label>
		Your {profession} level
		<input
			type="number"
			inputmode="numeric"
			min="1"
			disabled={!ready}
			bind:value={() => level, enter}
		/>
	</label>{/snippet}

<Section {id} title={`Other ${kind.many}`} action={profession ? levelField : undefined}>
	<table bind:this={table} aria-label={`Other ${many}`}>
		<thead>
			<tr>
				<th scope="col">{kind.one}</th><th scope="col">
					{kind.figures[0]}
				</th>{#if kind.figures[1]}<th scope="col">{kind.figures[1]}</th>{/if}{#if kind.byLevel}<th
						scope="col"
					>
						Level
					</th>{/if}<th scope="col" class="made wide">
					{kind.byLevel ? 'Made From' : 'How to Get It'}
				</th>
			</tr>
		</thead>
		<tbody>{@render line(own, true)}</tbody>
		{#each found.groups as group (group.title)}
			{@const all = open === group.title}
			{@const shown = all ? group.rows : group.rows.slice(0, comparisonPreview)}
			<tbody data-group={group.title}>
				<tr class="group">
					<th colspan={columns} scope="rowgroup">
						{group.title} <span>{formatNumber(group.count)}</span>
					</th>
				</tr>
				{#each shown as part (part.key)}{@render line(part)}{/each}
				{#if group.count > comparisonPreview}<tr class="more">
						<td colspan={columns}>
							{#if ready}<button
									type="button"
									aria-expanded={all}
									onclick={() => flip(group.title, comparisonPreview)}
								>
									{all
										? 'Show Fewer'
										: `Show ${formatNumber(group.count - comparisonPreview)} More`}<span
										class="sr-only"
									>
										in {group.title}
									</span>
								</button>{:else}<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the item list with its filters set --><a
									href={kind.list}
								>
									Show {formatNumber(group.count - comparisonPreview)} More
								</a>{/if}
						</td>
					</tr>{/if}
			</tbody>
		{/each}
	</table>
	<p aria-live="polite">
		{failed ? 'The list did not load. Try again, or' : summary}
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the item list with its filters set -->
		<a href={kind.list}>{failed ? `open all ${many}` : `All ${many}`}</a>
	</p>
</Section>

<style>
	label {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
		color: var(--text-muted);
		font-size: var(--type-meta);
	}
	input {
		color: var(--text);
		font-size: var(--type-1);
		width: var(--size-level-field);
		text-align: center;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	:is(th, td) {
		padding: var(--inset-line) var(--inset) var(--inset-line) 0;
		border-top: var(--border-width) solid var(--border);
		font-weight: var(--weight-regular);
		line-height: var(--leading-data);
		text-align: left;
		vertical-align: middle;
	}
	td:not(.made, [colspan]),
	thead th:not(:first-child, .made) {
		text-align: right;
		white-space: nowrap;
	}
	thead th {
		border-top: 0;
		font-weight: var(--weight-strong);
		color: var(--text-muted);
		font-size: var(--type-meta);
	}
	.wide {
		padding-left: var(--gap-section);
	}
	.phone {
		display: none;
	}
	.current {
		background: var(--surface-raised);
		box-shadow: inset var(--marker-width) 0 var(--gold);
	}
	/* The marker runs along the row's edge, which the picture's slot would cover. */
	.current .thumb {
		background: none;
	}
	.current th {
		font-weight: var(--weight-strong);
	}
	.name {
		display: flex;
		align-items: center;
		gap: var(--gap-block);
	}
	.thumb {
		display: grid;
		grid-template: minmax(0, 1fr) / minmax(0, 1fr);
		place-items: center;
		flex: none;
		overflow: hidden;
		width: var(--size-icon-list);
		height: var(--size-icon-list);
		border-radius: var(--radius-1);
		background: var(--surface-slot);
	}
	.thumb img {
		width: 85%;
		height: 85%;
		object-fit: contain;
		filter: var(--icon-edge);
	}
	/* A blade is a line at this size when it stands upright, so it lies across the slot as the game's icons do. */
	.thumb .thin {
		width: auto;
		height: 118%;
		transform: rotate(45deg);
	}
	.group th {
		padding-top: var(--gap-block);
		border-top: 0;
		color: var(--gold);
		font-size: var(--type-meta);
		font-weight: var(--weight-strong);
	}
	.group span {
		color: var(--text-muted);
		font-weight: var(--weight-regular);
	}
	button {
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
	}
	button:hover {
		text-decoration: underline;
	}
	.more td {
		padding-block: var(--inset-cell);
	}
	p {
		margin: 0;
		color: var(--text-soft);
	}
	@media (width < 40rem) {
		.wide {
			display: none;
		}
		.phone {
			display: block;
			color: var(--text-muted);
			font-size: var(--type-meta);
		}
		.name {
			gap: var(--gap-inline);
		}
		:is(th, td) {
			padding-right: var(--inset-cell);
		}
	}
</style>
