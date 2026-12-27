<script module lang="ts">
	// How far a reader has opened each list, by its address, so that Back returns to the same length and position.
	const opened = $state<Record<string, number>>({});
</script>

<script lang="ts" generics="R extends ListRow">
	import { onMount, tick, type Snippet } from 'svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import {
		facetGroups,
		hiddenAvailability,
		matches,
		naturalDirection,
		readState,
		shownColumns,
		sortItems,
		writeState,
		type FixedDisplay,
		type ListModel,
		type ListRow,
		type ListState
	} from './state.js';
	import type { ListFacet } from '../site-data.js';
	import { formatNumber, unitAfter } from '../format.js';

	interface Props {
		rows: R[];
		model: ListModel<R>;
		/** The kind's nouns, such as item and items, and the name column's heading. */
		noun: { one: string; many: string; column: string };
		/** Reader labels of category slugs in plural, for stat columns that belong to one category. */
		categoryPlurals?: Record<string, string>;
		/** The fixed columns to show for the shown rows. */
		fixed: (shown: R[]) => FixedDisplay<R>[];
		/** The row's name with its meta line, the leading columns' text phones show under it, and its status note. */
		name: Snippet<[R, string | null, string | null]>;
		/** A second view of the same filtered and sorted results. */
		alternate?: Snippet<[R[]]>;
		/** A numeric facet narrowed to any value inside inclusive bounds. */
		rangeFacet?: string;
		/** Short notes for statuses that browsing hides, keyed by status. */
		statusNotes: Record<string, string>;
		/** The reveal's text: how to show the hidden rows, and how to hide them again. */
		reveal: { show: (count: string) => string; hide: string };
		valueLabel: (facet: ListFacet, value: string) => string;
		/** The list's address with the given query and hash. */
		path: (query: string) => string;
		/** Matching rows that appear in a separate, collapsed group after the main results. */
		endGroup?: { title: string; contains: (row: R) => boolean };
	}
	let {
		rows: all,
		model,
		noun,
		categoryPlurals = {},
		fixed,
		name,
		alternate,
		rangeFacet,
		statusNotes,
		reveal,
		valueLabel,
		path,
		endGroup
	}: Props = $props();
	let dialog: HTMLDialogElement;
	let narrowing = $state<Record<string, string>>({});
	const currentUrl = $derived(page.shallow?.url ?? page.url);
	// The prerendered list has no address query, so hydration starts from the defaults and the address applies after
	// mount. Hydrating straight into a filtered list keeps the prerendered rows' image sources, which Svelte does not
	// repair, so rows would show other rows' icons.
	let mounted = $state(false);
	// A list opened with a category chosen starts with the category group closed, so that category's own filters
	// come into view. Choosing a category later leaves the group as it is, where the reader is working.
	let categoryStartsClosed = $state(false);
	onMount(() => {
		mounted = true;
		categoryStartsClosed = currentUrl.searchParams.has('category');
	});
	type Range = { from: number | null; to: number | null };
	const emptyRange: Range = { from: null, to: null };
	const rangeBounds = ['from', 'to'] as const;
	function positiveInteger(text: string | null): number | null {
		const number = Number(text);
		return Number.isSafeInteger(number) && number > 0 ? number : null;
	}
	const range = $derived<Range>(
		mounted && rangeFacet
			? {
					from: positiveInteger(currentUrl.searchParams.get(`${rangeFacet}From`)),
					to: positiveInteger(currentUrl.searchParams.get(`${rangeFacet}To`))
				}
			: emptyRange
	);
	const rangeChip = $derived(
		range.from != null && range.to != null
			? `Creature level ${formatNumber(range.from)} to ${formatNumber(range.to)}`
			: range.from != null
				? `Creature level ${formatNumber(range.from)} or higher`
				: range.to != null
					? `Creature level ${formatNumber(range.to)} or lower`
					: null
	);
	const list = $derived.by(() => {
		const state = readState(mounted ? currentUrl.searchParams : new URLSearchParams(), model);
		if (rangeFacet) delete state.facets[rangeFacet];
		return state;
	});
	const candidates = $derived.by(() => {
		const facet = rangeFacet;
		const { from, to } = range;
		if (!facet || (from == null && to == null)) return all;
		return all.filter((row) =>
			row.facets[facet]?.some((value) => {
				const level = Number(value);
				return (from == null || level >= from) && (to == null || level <= to);
			})
		);
	});
	const items = $derived(
		sortItems(
			candidates.filter((item) => matches(item, list, model)),
			list.sort
		)
	);
	const primary = $derived(endGroup ? items.filter((item) => !endGroup.contains(item)) : items);
	const endRows = $derived(endGroup ? items.filter(endGroup.contains) : []);
	let endOpen = $state(false);
	// Rows a reader would see by showing those without a known way to get them.
	const hiddenCount = $derived(
		list.reveal || list.name || list.facets.availability?.length
			? 0
			: candidates.filter(
					(item) =>
						hiddenAvailability.includes(item.status) &&
						matches(item, { ...list, reveal: true }, model)
				).length
	);
	const groups = $derived(facetGroups(candidates, items, list, model, valueLabel));
	const numericFacet = $derived(model.facets.find(({ id }) => id === rangeFacet));
	const columns = $derived(shownColumns(items, list, model));
	const selectedCategories = $derived(list.facets.category ?? []);
	// The stat picker offers the stats that rows of the selected categories have, or every stat while none is
	// selected.
	const statColumns = $derived(
		model.columns.filter(
			(column) =>
				column.numeric &&
				!list.stats.some((filter) => filter.column === column.id) &&
				(!selectedCategories.length ||
					all.some((item) => selectedCategories.includes(item.category) && item.cells[column.id]))
		)
	);
	const fixedShown = $derived(fixed(items));
	const leading = $derived(fixedShown.filter((column) => column.position === 'start'));
	const trailing = $derived(fixedShown.filter((column) => column.position === 'end'));
	const sortColumns = $derived([
		{ id: 'name', label: noun.column, numeric: false },
		...leading,
		...columns,
		...trailing
	]);
	const activeCount = $derived(
		Object.values(list.facets).reduce((sum, values) => sum + values.length, 0) +
			list.stats.length +
			Number(Boolean(list.name)) +
			Number(Boolean(rangeChip))
	);
	// A long list shows a part and opens in steps, because all of it would put the page's end out of reach. One that a
	// single step would nearly finish shows whole.
	const step = 100;
	const address = $derived(currentUrl.pathname + (mounted ? currentUrl.search : ''));
	const limit = $derived(primary.length <= 2 * step ? primary.length : (opened[address] ?? step));
	const shownRows = $derived(primary.slice(0, limit));
	const next = $derived(Math.min(step, primary.length - shownRows.length));
	let results: HTMLElement;
	async function showMore() {
		const before = shownRows.length;
		opened[address] = before + step;
		await tick();
		// Reading continues at the first row that was not there before.
		results.querySelectorAll<HTMLElement>('.entity-name')[before]?.focus({ preventScroll: true });
	}
	const count = (n: number) => `${formatNumber(n)} ${n === 1 ? noun.one : noun.many}`;

	function apply(next: ListState, nextRange = range) {
		const params = writeState(next, model);
		if (rangeFacet && nextRange.from != null)
			params.set(`${rangeFacet}From`, String(nextRange.from));
		if (rangeFacet && nextRange.to != null) params.set(`${rangeFacet}To`, String(nextRange.to));
		const search = params.toString();
		// eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass the kind's resolved list path.
		return goto(path((search ? '?' + search : '') + currentUrl.hash), {
			shallow: true
		});
	}
	// A removed filter takes its control with it, so focus moves to a control that stays: the next active filter,
	// or the name search once none is left.
	async function remove(next: ListState, nextRange = range) {
		await apply(next, nextRange);
		await tick();
		(
			document.querySelector<HTMLElement>('.chips .chip') ??
			document.querySelector<HTMLElement>('.search-row input')
		)?.focus();
	}
	// A new stat filter's bounds follow the picker, so focus moves into its lower bound.
	async function addStat(column: string, picker: HTMLSelectElement) {
		const group = picker.closest('details');
		await apply({
			...list,
			stats: [...list.stats, { column, min: '', max: '' }],
			sort: { column, direction: 'desc' }
		});
		await tick();
		const bounds = group?.querySelectorAll<HTMLInputElement>('.bounds input');
		bounds?.[bounds.length - 2]?.focus();
	}
	function toggle(facet: string, value: string, checked: boolean) {
		const values = (list.facets[facet] ?? []).filter((entry) => entry !== value);
		apply({
			...list,
			facets: { ...list.facets, [facet]: checked ? [...values, value] : values }
		});
	}
	function sort(column: string) {
		const direction =
			list.sort.column === column
				? list.sort.direction === 'asc'
					? 'desc'
					: 'asc'
				: naturalDirection(column, model);
		apply({ ...list, sort: { column, direction } });
	}
	function ariaSort(column: string): 'ascending' | 'descending' | 'none' {
		return list.sort.column === column
			? list.sort.direction === 'asc'
				? 'ascending'
				: 'descending'
			: 'none';
	}
	// A phone card has no heading over its values, so a number carries its column's unit after it there.
	function cellUnit(item: R, column: { id: string }): string {
		const unit = 'unit' in column && typeof column.unit === 'string' ? column.unit : null;
		const cell = item.cells[column.id];
		return unit && cell?.number != null && cell.text == null ? unitAfter(cell.number, unit) : '';
	}

	function cellText(item: R, column: string): string {
		const cell = item.cells[column];
		// A cell's text is what it shows when it has one, such as a speed word that sorts by its number. A cell
		// without either is a fact the game does not tell, and a missing cell is a stat the row lacks.
		if (!cell) return '';
		if (cell.text != null) return cell.text;
		return cell.number != null ? formatNumber(cell.number) : 'Unknown';
	}
</script>

<div class="layout">
	<aside class="sidebar" aria-label={`${noun.column} filters`}>
		<a class="skip-results" href="#results">Skip to results</a>
		{@render filters('side')}
	</aside>
	<dialog bind:this={dialog} class="sheet" aria-labelledby="filter-heading">
		<div class="sheet-head">
			<h2 id="filter-heading">Filters</h2>
			<button type="button" class="close" onclick={() => dialog.close()} aria-label="Close filters">
				×
			</button>
		</div>
		<div class="sheet-body">{@render filters('sheet')}</div>
		<div class="sheet-foot">
			<span>{count(items.length)}</span>
			<button class="show" type="button" onclick={() => dialog.close()}>
				Show {count(items.length)}
			</button>
		</div>
	</dialog>
	<div class="results" id="results" tabindex="-1" bind:this={results}>
		<div class="search-row">
			<input
				type="search"
				aria-label="Search by name"
				value={list.name}
				oninput={(event) => apply({ ...list, name: event.currentTarget.value })}
				placeholder={`Filter ${noun.many} by name`}
			/>
			<button class="filters-button" type="button" onclick={() => dialog.showModal()}>
				Filters{activeCount ? ` (${activeCount})` : ''}
			</button>
		</div>
		<div class="bar">
			<p role="status" aria-live="polite">
				{#if !activeCount && items.length === all.length}
					{count(all.length)}
				{:else}
					<strong>{formatNumber(items.length)}</strong> of {count(all.length)}
				{/if}
			</p>
			{#if activeCount}<ul class="chips" aria-label="Active filters">
					{#if list.name}<li>
							<button type="button" class="chip" onclick={() => remove({ ...list, name: '' })}>
								Name: {list.name} <span aria-hidden="true">×</span><span class="sr-only">
									Remove name filter
								</span>
							</button>
						</li>{/if}
					{#each model.facets as facet (facet.id)}{#each list.facets[facet.id] ?? [] as value (value)}<li>
								<button
									type="button"
									class="chip"
									onclick={() =>
										remove({
											...list,
											facets: {
												...list.facets,
												[facet.id]: (list.facets[facet.id] ?? []).filter((entry) => entry !== value)
											}
										})}
								>
									{valueLabel(facet, value)} <span aria-hidden="true">×</span><span class="sr-only">
										Remove {facet.label} filter
									</span>
								</button>
							</li>{/each}{/each}
					{#if rangeChip}
						<li>
							<button type="button" class="chip" onclick={() => remove(list, emptyRange)}>
								{rangeChip} <span aria-hidden="true">×</span><span class="sr-only">
									Remove creature level filter
								</span>
							</button>
						</li>
					{/if}
					{#each list.stats as filter, position (filter.column)}<li>
							<button
								type="button"
								class="chip"
								onclick={() =>
									remove({ ...list, stats: list.stats.filter((_, other) => other !== position) })}
							>
								{model.columns.find((column) => column.id === filter.column)?.label}{filter.min
									? ` from ${filter.min}`
									: ''}{filter.max ? ` to ${filter.max}` : ''}
								<span aria-hidden="true">×</span><span class="sr-only">Remove stat filter</span>
							</button>
						</li>{/each}
					<li>
						<button
							type="button"
							class="clear"
							onclick={() =>
								remove(
									{
										name: '',
										facets: {},
										stats: [],
										match: 'all',
										reveal: false,
										sort: list.sort
									},
									emptyRange
								)}
						>
							Clear all
						</button>
					</li>
				</ul>{/if}
			<!-- One button that changes its text keeps keyboard focus when it is used. -->
			{#if hiddenCount || list.reveal}<button
					type="button"
					class="reveal"
					onclick={() => apply({ ...list, reveal: !list.reveal })}
				>
					{list.reveal ? reveal.hide : reveal.show(formatNumber(hiddenCount))}
				</button>{/if}
			{@render sortPicker()}
		</div>
		{#if alternate && shownRows.length}<div class="pictures">{@render alternate(shownRows)}</div>
		{:else if primary.length || !endGroup}{@render table(shownRows)}
		{:else if !items.length}<div class="list">{@render empty()}</div>{/if}
		{#if next}<div class="more">
				<button type="button" disabled={!mounted} onclick={showMore}>
					Show {formatNumber(next)} More
				</button>
				<span>
					{formatNumber(shownRows.length)} of {count(primary.length)}
				</span>
			</div>{/if}
		{#if endGroup && endRows.length}
			<details class="end-group" bind:open={endOpen}>
				<summary>
					<span>{endGroup.title}</span>
					<span class="count">{formatNumber(endRows.length)}</span>
					<span class="chevron" aria-hidden="true"></span>
				</summary>
				{#if endOpen}
					{#if alternate}{@render alternate(endRows)}{:else}{@render table(endRows)}{/if}
				{/if}
			</details>
		{/if}
		<noscript>
			<p>
				Name filtering, filters and sorting need JavaScript. Follow a link to read its complete
				page.
			</p>
		</noscript>
	</div>
</div>

{#snippet sortPicker()}
	<label class="phone-sort" class:alternate-sort={alternate}>
		Sort by
		<select
			value={`${list.sort.column}:${list.sort.direction}`}
			onchange={(event) => {
				const [column, direction] = event.currentTarget.value.split(':');
				apply({ ...list, sort: { column, direction: direction === 'desc' ? 'desc' : 'asc' } });
			}}
		>
			{#each sortColumns as column (column.id)}
				{#each column.numeric ? ['desc', 'asc'] : ['asc', 'desc'] as direction (direction)}
					<option value={`${column.id}:${direction}`}>
						{column.label}, {column.numeric
							? direction === 'desc'
								? 'highest first'
								: 'lowest first'
							: direction === 'asc'
								? 'A to Z'
								: 'Z to A'}
					</option>
				{/each}
			{/each}
		</select>
	</label>
{/snippet}

{#snippet empty()}
	<p class="empty">
		No {noun.many} match these filters. Change a filter or clear all to browse again.
	</p>
{/snippet}

{#snippet table(rows: R[])}
	<div class="list">
		<div class="table-scroll">
			<table>
				<thead>
					<tr>
						{#each sortColumns as column (column.id)}<th
								scope="col"
								class:numeric={column.numeric}
								aria-sort={ariaSort(column.id)}
							>
								<button type="button" class="sort" onclick={() => sort(column.id)}>
									<span class="sort-label">
										{column.label}{#if 'unit' in column && column.unit}<small class="unit">
												{column.unit}
											</small>{/if}
									</span><span
										class="sort-mark"
										class:idle={list.sort.column !== column.id}
										aria-hidden="true"
									>
										{list.sort.column === column.id && list.sort.direction === 'desc' ? '▼' : '▲'}
									</span>
								</button>
							</th>{/each}
					</tr>
				</thead>
				<tbody>
					{#each rows as item (item.key)}<tr>
							<td class="name">
								{@render name(
									item,
									leading.map((column) => column.text(item)).join(' · ') || null,
									statusNotes[item.status] ?? null
								)}
							</td>
							{#each leading as column (column.id)}<td
									class="lead"
									class:numeric={column.numeric}
									class:short={column.text(item).length <= 16}
									data-label={column.label}
								>
									{#if column.game}<span data-game>{column.text(item)}</span>{:else}{column.text(
											item
										)}{/if}
								</td>{/each}
							{#each columns as column (column.id)}{@const unit = cellUnit(item, column)}<td
									class:numeric={column.numeric}
									class:short={(cellText(item, column.id) + unit).length <= 16}
									class:absent={!item.cells[column.id]}
									data-label={cellText(item, column.id) ? column.label : undefined}
								>
									<span>
										{cellText(item, column.id) || 'None'}{#if unit}<span class="cell-unit">
												{unit}
											</span>{/if}
									</span>
								</td>{/each}
							{#each trailing as column (column.id)}<td
									class="trail"
									class:numeric={column.numeric}
									data-label={column.label}
								>
									{#if column.game}<span data-game>{column.text(item)}</span>{:else}{column.text(
											item
										)}{/if}
								</td>{/each}
						</tr>{/each}
				</tbody>
			</table>
		</div>
		{#if !items.length}{@render empty()}{/if}
	</div>
{/snippet}

{#snippet facet(group: (typeof groups)[number])}
	{@const selected = list.facets[group.facet.id] ?? []}
	{@const needle = (narrowing[group.facet.id] ?? '').toLocaleLowerCase('en')}
	<!-- Places are many, so their group starts closed unless it holds a choice. -->
	<details
		class="group"
		open={group.facet.id === 'category'
			? !categoryStartsClosed
			: group.facet.id !== 'place' || selected.length > 0}
	>
		<summary>
			<span class="title">{group.facet.label}</span>{#if selected.length}<span class="picked">
					{selected.length}
				</span>{/if}<span class="chevron" aria-hidden="true"></span>
		</summary>
		<!-- The field stays while it holds text, so a narrowing that hides every value can always be cleared. -->
		{#if group.options.length > 10 || needle}<input
				class="narrow"
				type="search"
				aria-label={`Find ${group.facet.label.toLowerCase()} values`}
				placeholder={`Find ${group.facet.label.toLowerCase()}`}
				value={narrowing[group.facet.id] ?? ''}
				oninput={(event) =>
					(narrowing = { ...narrowing, [group.facet.id]: event.currentTarget.value })}
			/>{/if}
		<ul class="options" class:long={group.options.length > 10}>
			{#each group.options.filter((option) => option.label
					.toLocaleLowerCase('en')
					.includes(needle)) as option (option.value)}<li>
					<label>
						<input
							type="checkbox"
							checked={selected.includes(option.value)}
							onchange={(event) =>
								toggle(group.facet.id, option.value, event.currentTarget.checked)}
						/><span class="option-name" data-link-label>{option.label}</span><span class="count">
							{formatNumber(option.count)}
						</span>
					</label>
				</li>{/each}
		</ul>
	</details>
{/snippet}

{#snippet filters(instance: string)}
	<h2 class="sr-only">Filters</h2>
	<!-- What a row is comes first, then its stats, then how and where to get it. -->
	{#each groups.filter((group) => group.facet.id === 'category' || group.facet.categories.length) as group (group.facet.id)}{@render facet(
			group
		)}{/each}
	{#if statColumns.length || list.stats.length}
		<details class="group" open={list.stats.length > 0}>
			<summary>
				<span class="title">Stats</span>{#if list.stats.length}<span class="picked">
						{list.stats.length}
					</span>{/if}<span class="chevron" aria-hidden="true"></span>
			</summary>
			{#each list.stats as filter, position (filter.column)}
				{@const label = model.columns.find((column) => column.id === filter.column)?.label}
				<div class="stat">
					<span>{label}</span>
					<button
						type="button"
						class="remove"
						aria-label={`Remove the ${label} filter`}
						onclick={async (event) => {
							const group = event.currentTarget.closest('details');
							await apply({ ...list, stats: list.stats.filter((_, other) => other !== position) });
							await tick();
							// The removed filter's button is gone, so focus returns to the stat picker, or to the group's
							// heading once the last filter closes the group.
							const picker = group?.querySelector<HTMLElement>(
								'select[aria-label="Add a stat filter"]'
							);
							(picker?.checkVisibility() ? picker : group?.querySelector('summary'))?.focus();
						}}
					>
						×
					</button>
					<div class="bounds">
						<input
							type="number"
							inputmode="decimal"
							placeholder="From"
							aria-label={`Lowest ${label}`}
							value={filter.min}
							onchange={(event) =>
								apply({
									...list,
									stats: list.stats.map((entry, other) =>
										other === position ? { ...entry, min: event.currentTarget.value } : entry
									)
								})}
						/>
						<input
							type="number"
							inputmode="decimal"
							placeholder="To"
							aria-label={`Highest ${label}`}
							value={filter.max}
							onchange={(event) =>
								apply({
									...list,
									stats: list.stats.map((entry, other) =>
										other === position ? { ...entry, max: event.currentTarget.value } : entry
									)
								})}
						/>
					</div>
				</div>
			{/each}
			{#if list.stats.length > 1}<label class="match">
					Show {noun.many} with
					<select
						id={`${instance}-match`}
						value={list.match}
						onchange={(event) =>
							apply({ ...list, match: event.currentTarget.value === 'any' ? 'any' : 'all' })}
					>
						<option value="all">every stat</option><option value="any">any stat</option>
					</select>
				</label>{/if}
			{#if statColumns.length}<select
					id={`${instance}-add-stat`}
					aria-label="Add a stat filter"
					value=""
					onchange={(event) => {
						const picker = event.currentTarget;
						const column = picker.value;
						picker.value = '';
						if (column) void addStat(column, picker);
					}}
				>
					<option value="">Add a stat</option>{#each statColumns as column (column.id)}<option
							value={column.id}
						>
							{column.label}{column.categories.length === 1 && !selectedCategories.length
								? ` (${categoryPlurals[column.categories[0]] ?? column.categories[0]})`
								: ''}
						</option>{/each}
				</select>{/if}
		</details>
	{/if}
	{#each groups.filter((group) => group.facet.id !== 'category' && group.facet.id !== rangeFacet && !group.facet.categories.length) as group (group.facet.id)}{@render facet(
			group
		)}{/each}
	{#if numericFacet}
		<div class="group range-facet" role="group" aria-label={numericFacet.label}>
			{#each rangeBounds as bound (bound)}
				<label>
					{bound === 'from' ? 'From Level' : 'To Level'}
					<input
						type="number"
						min="1"
						step="1"
						value={range[bound] ?? ''}
						oninput={(event) => {
							if (event.currentTarget.validity.valid)
								apply(list, { ...range, [bound]: positiveInteger(event.currentTarget.value) });
						}}
					/>
				</label>
			{/each}
		</div>
	{/if}
{/snippet}

<style>
	/* The list follows Afallon's: filters beside the results, a name search above them, the count, chips and the
	   reveal on one line, and a compact striped table in one surface. */
	.layout {
		display: grid;
		grid-template-columns: var(--size-filters) minmax(0, 1fr);
		gap: var(--gap-section);
		align-items: start;
	}
	.sidebar {
		display: grid;
	}
	.skip-results {
		justify-self: start;
	}
	.skip-results:not(:focus) {
		clip-path: inset(50%);
		position: absolute;
	}
	.results {
		display: grid;
		gap: var(--gap-block);
		min-width: 0;
	}
	/* The name field and the filter button share one height, and the button never wraps its label. */
	.search-row {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
	}
	.bar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--gap-inline) var(--gap-block);
	}
	.bar p {
		color: var(--text-soft);
	}
	.chips {
		display: contents;
		list-style: none;
	}
	.chip,
	.clear,
	.reveal {
		min-height: var(--size-chip);
		padding: var(--inset-line) var(--inset-cell);
		font-size: var(--type-0);
	}
	.chip {
		border-color: var(--accent);
		border-radius: var(--radius-1);
		background: transparent;
	}
	.chip span {
		color: var(--text-muted);
	}
	.clear,
	.reveal {
		border: 0;
		background: none;
		text-decoration: underline;
		text-underline-offset: var(--underline-offset);
	}
	.clear {
		color: var(--accent);
	}
	.more {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--gap-inline) var(--gap-block);
		color: var(--text-muted);
		font-size: var(--type-meta);
	}
	/* Hidden entries matter to few readers, so the reveal is a quiet link at the end of the bar. */
	.reveal {
		margin-left: auto;
		color: var(--text-muted);
		text-decoration-style: dotted;
	}
	.end-group > summary {
		padding: var(--inset);
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-1);
		background: var(--surface-panel);
		font-weight: var(--weight-strong);
	}
	.end-group[open] > summary {
		margin-block-end: var(--gap-inline);
	}
	/* One surface whose cells carry the only inset, so text lines up with the surfaces on item pages. As a grid
	   item it would grow to its content, so it keeps a zero minimum width and its table scrolls inside it. */
	.list {
		min-width: 0;
		overflow: clip;
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-1);
		background: var(--surface-panel);
	}
	/* Below desktop width a wide table scrolls sideways inside its frame. On desktop the columns fit, and the frame
	   does not scroll, so the column headings stick to the top of the window while the list scrolls. */
	.table-scroll {
		overflow-x: auto;
	}
	@media (width >= 64rem) {
		.table-scroll {
			overflow-x: visible;
		}
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	th,
	td {
		padding: var(--inset-cell) var(--inset);
		line-height: var(--leading-data);
		text-align: left;
		vertical-align: middle;
		border: 0;
	}
	thead th {
		position: sticky;
		top: 0;
		z-index: var(--layer-table-heading);
		background: var(--surface-panel);
		border-bottom: var(--border-width) solid var(--border);
		color: var(--text-muted);
		font-size: var(--type-0);
		font-weight: var(--weight-strong);
		white-space: nowrap;
	}
	tbody td {
		border-top: var(--border-width) solid var(--border);
	}
	tbody tr:nth-child(even) {
		background: var(--surface-stripe);
	}
	tbody tr:hover {
		background: var(--surface-hover);
	}
	.numeric {
		text-align: right;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	/* A name keeps room for a few words before other columns take the width. Its icon spans the name and the
	   lines under it, so they start at the name's edge. */
	td.name {
		min-width: var(--size-name-column);
	}
	/* Types and short words such as Above Average stay on one line, so names and long lists wrap instead. */
	@media (width >= 40rem) {
		td.short {
			white-space: nowrap;
		}
	}
	.sort {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-line);
		min-height: auto;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font-weight: inherit;
	}
	/* A numeric heading keeps its arrow on the left, so the label lines up with the numbers below it. */
	th.numeric .sort {
		flex-direction: row-reverse;
	}
	.sort:hover {
		color: var(--accent);
	}
	.sort-mark {
		color: var(--accent);
	}
	/* A heading's unit sits under its label, aligned with it, so the arrow stays beside the label. */
	.sort-label {
		display: grid;
		justify-items: inherit;
	}
	th.numeric .sort-label {
		justify-items: end;
	}
	.sort-label .unit {
		margin: 0;
		color: var(--text-muted);
		font-weight: var(--weight-regular);
	}
	/* Only the active column shows its arrow, and an idle arrow appears on hover and focus. */
	.sort-mark.idle {
		opacity: 0;
	}
	.sort:hover .sort-mark.idle,
	.sort:focus-visible .sort-mark.idle {
		opacity: 0.8;
	}
	/* The link covers its icon and name only, so pointing at empty cell space neither follows nor previews it. It is
	   underlined as every entity link is. */
	:global(.entity-name) {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-inline);
		vertical-align: middle;
		overflow-wrap: break-word;
	}
	.empty {
		padding: var(--inset-loose) var(--inset);
		text-align: center;
		color: var(--text-muted);
	}
	.phone-sort,
	.filters-button {
		display: none;
	}
	.alternate-sort {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
	}
	/* The sorting stands at the end of the bar, after the reveal where there is one. */
	.bar > label:not(.reveal + label) {
		margin-left: auto;
	}
	/* Pictures stand further from the controls than those from each other. */
	.pictures {
		margin-top: var(--gap-group-extra);
	}
	/* A desktop column names its unit under its heading, so its cells leave it out. */
	.cell-unit {
		display: none;
	}

	/* Filters are disclosure groups, as in Afallon's filter panel: a title, a count of choices and a chevron. */
	.group {
		padding: var(--inset) 0;
		border-top: var(--border-width) solid var(--border);
	}
	.group:first-of-type {
		border-top: 0;
		padding-top: 0;
	}
	.range-facet {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--gap-inline);
		font-size: var(--type-0);
		font-weight: var(--weight-strong);
	}
	.range-facet label {
		display: grid;
		gap: var(--gap-line);
		min-width: 0;
	}
	.range-facet input {
		min-width: 0;
		width: 100%;
	}
	summary {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
		min-height: var(--size-chip);
		font-size: var(--type-0);
		font-weight: var(--weight-strong);
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	.chevron {
		width: var(--size-chevron);
		height: var(--size-chevron);
		margin-left: auto;
		border-right: var(--marker-width) solid var(--text-muted);
		border-bottom: var(--marker-width) solid var(--text-muted);
		transform: rotate(45deg) scale(0.6);
	}
	details[open] > summary .chevron {
		transform: rotate(225deg) scale(0.6);
	}
	.picked {
		padding: 0 var(--inset-cell);
		border-radius: var(--radius-round);
		background: var(--accent);
		color: var(--surface);
		font-size: var(--type-0);
	}
	.options {
		display: grid;
		margin: var(--gap-line) 0 0;
		padding: 0;
		list-style: none;
	}
	/* A long group scrolls inside a bounded height, so it does not push the later groups off the screen. */
	.options.long {
		max-height: var(--size-facet-values);
		overflow-y: auto;
	}
	.options label {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		align-items: center;
		gap: var(--gap-inline);
		min-height: var(--size-option);
		color: var(--text-soft);
	}
	.option-name {
		overflow-wrap: break-word;
	}
	.count {
		color: var(--text-muted);
		font-size: var(--type-0);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.narrow,
	.group select,
	.bounds input {
		width: 100%;
		min-height: var(--size-control-compact);
		margin-top: var(--gap-line);
		padding: var(--inset-line) var(--inset-cell);
		border: var(--border-width) solid var(--border-control);
		border-radius: var(--radius-1);
		background: var(--surface);
	}
	.stat {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 0 var(--gap-inline);
		margin-top: var(--gap-block);
	}
	.stat .bounds {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		grid-column: 1 / -1;
		gap: var(--gap-inline);
	}
	.remove {
		min-height: var(--size-chip);
		padding: 0 var(--inset-cell);
	}
	.match {
		display: grid;
		gap: var(--gap-line);
		margin-top: var(--gap-block);
	}

	/* Phones open the filters as a sheet whose footer stays in view. */
	.sheet {
		width: 100%;
		max-width: 100%;
		height: 100%;
		max-height: 100%;
		margin: 0;
		padding: 0;
		border: 0;
		background: var(--surface-panel);
		color: var(--text);
	}
	.sheet[open] {
		display: flex;
		flex-direction: column;
	}
	.sheet::backdrop {
		background: var(--surface-backdrop);
	}
	.sheet-head,
	.sheet-foot {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: var(--gap-block);
		padding: var(--inset);
	}
	.sheet-head {
		border-bottom: var(--border-width) solid var(--border);
	}
	.sheet-head h2 {
		font-size: var(--type-sub);
	}
	.close {
		width: var(--size-control);
		min-height: var(--size-control);
		padding: 0;
	}
	.sheet-head,
	.sheet-foot,
	.sheet-body {
		padding-inline: var(--gutter);
	}
	.sheet-body {
		flex: 1 1 auto;
		overflow-y: auto;
		padding-block: var(--inset);
	}
	/* The sheet is for touch, so its rows, summaries and fields are full touch targets. */
	.sheet :is(summary, .options label) {
		min-height: var(--size-control);
	}
	.sheet :is(.narrow, .group select, .bounds input) {
		min-height: var(--size-control);
	}
	.sheet-foot {
		border-top: var(--border-width) solid var(--border);
	}
	.show {
		background: var(--accent);
		color: var(--surface);
		font-weight: var(--weight-strong);
	}

	@media (width < 64rem) {
		.layout {
			grid-template-columns: minmax(0, 1fr);
		}
		.sidebar {
			display: none;
		}
		.filters-button {
			display: inline-flex;
			flex: none;
			align-items: center;
			white-space: nowrap;
		}
	}
	@media (width >= 64rem) {
		.sheet {
			display: none;
		}
	}
	/* The name stays in view while a wide table scrolls sideways. A striped row's translucent tint lies over the
	   panel colour, so the sticky cell hides what scrolls beneath it. */
	@media (width >= 40rem) {
		thead th:first-child,
		tbody td.name {
			position: sticky;
			left: 0;
		}
		thead th:first-child {
			z-index: var(--layer-table-corner);
		}
		tbody td.name {
			z-index: var(--layer-table-heading);
			background: var(--surface-panel);
		}
		tbody tr:nth-child(even) td.name {
			background: linear-gradient(var(--surface-stripe), var(--surface-stripe)) var(--surface-panel);
		}
		tbody tr:hover td.name {
			background: var(--surface-hover);
		}
	}
	/* Below desktop width the table can scroll under the pinned column, which then draws an edge, so a cell scrolled
	   under it reads as covered, not as a shorter value. */
	@media (width >= 40rem) and (width < 64rem) {
		thead th:first-child,
		tbody td.name {
			box-shadow: inset calc(-1 * var(--border-width)) 0 0 var(--border-control);
		}
	}
	/* A phone reads each item as a compact row of the same surface: its name on the first line, then its type, its
	   labelled stats and its value on the next. */
	@media (width < 40rem) {
		/* The label keeps one line and the select shrinks to what is left, so a long option such as "Blocks Without
		   Stamina, highest first" shortens the select rather than breaking "Sort by". */
		.phone-sort {
			min-width: 0;
			display: flex;
			align-items: center;
			gap: var(--gap-inline);
			white-space: nowrap;
		}
		.phone-sort select {
			min-width: 0;
			flex: 0 1 auto;
		}
		thead {
			display: none;
		}
		table,
		tbody {
			display: block;
		}
		/* The name spans the row with the type under it, and every stat and the value follow one to a line, label
		   left and value right, as relation tables read on phones, so each row reads the same way. */
		tbody tr {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			align-items: baseline;
			gap: var(--gap-line) var(--gap-block);
			padding: var(--inset-cell) var(--inset);
		}
		tbody tr + tr {
			border-top: var(--border-width) solid var(--border);
		}
		tbody td {
			grid-column: 1 / -1;
			padding: 0;
			border: 0;
		}
		tbody td.name {
			min-width: 0;
		}
		tbody td.lead {
			display: none;
		}
		tbody td:not(.name, .lead) {
			display: grid;
			grid-template-columns: subgrid;
			align-items: baseline;
			text-align: right;
			text-wrap: pretty;
		}
		tbody td:not(.name, .lead)::before {
			content: attr(data-label);
			color: var(--text-muted);
			font-size: var(--type-meta);
			text-align: left;
		}
		tbody td.absent {
			display: none;
		}
		.cell-unit {
			display: inline;
		}
		/* A value long enough for a line of its own, such as one with a long unit, wraps within it. */
		tbody td.numeric:not(.short) {
			white-space: normal;
		}
		.reveal {
			margin-left: 0;
			padding-inline: 0;
			text-align: left;
		}
	}
</style>
