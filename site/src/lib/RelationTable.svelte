<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import MoreToggle from './MoreToggle.svelte';
	import { isHydrated } from './hydration.js';
	import Table from './ui/Table.svelte';
	let {
		items,
		label,
		headings,
		numeric = true,
		stackOnMobile = true,
		stackPairs = false,
		collapse = true,
		previewRows = 8,
		revealIndex = -1,
		embeddedPreview,
		pictured = false,
		aside = false,
		row
	}: {
		items: T[];
		label: string;
		/** Column headings. A heading with a unit names it once for every row, which the rows then leave out. */
		headings: (string | { label: string; unit: string | null })[];
		/** Whether the columns after the first hold numbers, which align right with their heading, one flag per column. */
		numeric?: boolean | boolean[];
		stackOnMobile?: boolean;
		/** Whether a two-column table stacks on a phone too, when its first column holds long text, such as a description. */
		stackPairs?: boolean;
		/** Whether a long table shows its first rows behind a button, which a table read as a whole turns off. */
		collapse?: boolean;
		/** How many rows a long table shows first, which a table beside a long list raises to fill its height. */
		previewRows?: number;
		/** Reveal the requested row when it lies beyond the preview. */
		revealIndex?: number;
		/** A section can share its preview across more than one list or table. */
		embeddedPreview?: { limit: number; shown: boolean };
		/** Whether each row starts with a picture taller than a line. */
		pictured?: boolean;
		/** Whether a phone keeps the last value beside the name and shows the others under both, without labels. */
		aside?: boolean;
		row: Snippet<[T, number]>;
	} = $props();
	const preview = $derived(
		embeddedPreview
			? Math.min(embeddedPreview.limit, items.length)
			: collapse && items.length > previewRows + 2
				? previewRows
				: items.length
	);
	// Rows past the preview stay in the same table, so their columns line up with the rows above.
	// The static page carries every entry, so a reader without JavaScript can open them.
	const reveal = $derived(revealIndex >= preview);
	let shown = $derived(!isHydrated() || reveal);
	const parts = $derived(
		headings.map((heading) =>
			typeof heading === 'string' ? { label: heading, unit: null } : heading
		)
	);
	// By default, a phone stacks tables with three or more columns, labelling each value after the name. With no
	// heading above them, a value carries its column's unit after it, as the game writes "4 seconds". A column
	// without a unit defines no unit, so its cells have no empty unit that would take a gap beside the value.
	const labels = $derived(
		parts
			.slice(1)
			.flatMap((heading, index) => [
				`--label-${index + 2}: ${JSON.stringify(heading.label)}`,
				...(heading.unit
					? [
							`--unit-${index + 2}: ${JSON.stringify(' ' + heading.unit)}`,
							// A cell holding exactly 1, which marks itself "one", reads the unit in the singular.
							`--unit-one-${index + 2}: ${JSON.stringify(' ' + heading.unit.replace(/s$/, ''))}`
						]
					: [])
			])
			.join('; ')
	);
</script>

<div class="relation" class:more={preview === 0 && embeddedPreview !== undefined}>
	<Table
		{label}
		{pictured}
		{aside}
		stacked={stackOnMobile && (headings.length > 2 || (stackPairs && headings.length === 2))}
		style={labels}
	>
		<thead>
			<tr>
				{#each parts as heading, index (index)}<th
						scope="col"
						class:numeric={index > 0 && (Array.isArray(numeric) ? numeric[index - 1] : numeric)}
					>
						{heading.label}{#if heading.unit}<small>{heading.unit}</small>{/if}
					</th>{/each}
			</tr>
		</thead>
		<tbody>
			{#each items.slice(0, preview) as item, index (index)}{@render row(item, index)}{/each}
		</tbody>
		{#if items.length > preview && (embeddedPreview?.shown ?? shown)}<tbody class="more">
				{#each items.slice(preview) as item, index (index)}{@render row(
						item,
						index + preview
					)}{/each}
			</tbody>{/if}
	</Table>
	{#if !embeddedPreview && items.length > preview}<MoreToggle
			more={`Show ${items.length - preview} More`}
			less="Show Fewer"
			{reveal}
			{label}
			onshow={(value) => (shown = value)}
		/>{/if}
</div>

<style>
	.relation {
		display: grid;
		min-width: 0;
	}
</style>
