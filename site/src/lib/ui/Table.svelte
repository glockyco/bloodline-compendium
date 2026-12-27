<script lang="ts">
	import type { Snippet } from 'svelte';
	/**
	 * The one table of every open page. Its text starts and ends at the page's own edges, lines divide its rows, and
	 * numbers align right. Only this component paints a row: under the pointer, as the row a link led to, or as the row
	 * the page is about (`aria-current`). The paint reaches past the text by the shared inset, so it never touches a
	 * word, and rows elsewhere set no background of their own.
	 */
	let {
		label,
		stacked = false,
		aside = false,
		pictured = false,
		style,
		element = $bindable(),
		children
	}: {
		label: string;
		/** Whether a phone shows each row as labelled values, one to a line. */
		stacked?: boolean;
		/** Whether a stacked row keeps its last value beside the name and shows the others under both, without labels. */
		aside?: boolean;
		/** Whether each row starts with a picture taller than a line, on which its other cells centre. */
		pictured?: boolean;
		style?: string;
		element?: HTMLTableElement;
		/** The table's head and bodies. */
		children: Snippet;
	} = $props();
</script>

<div class="table" data-ui="table">
	<table bind:this={element} class:stacked class:aside class:pictured aria-label={label} {style}>
		{@render children()}
	</table>
</div>

<style>
	/* The wrapper is wider than the text by the inset on each side, which is the room a painted row takes. */
	.table {
		min-width: 0;
		container-type: inline-size;
		isolation: isolate;
		overflow-x: auto;
		margin-inline: calc(-1 * var(--inset));
		padding-inline: var(--inset);
	}
	table {
		width: 100%;
		border-collapse: collapse;
	}
	.table :global(:is(th, td)) {
		padding: var(--inset-cell) var(--inset);
		border: 0;
		line-height: var(--leading-data);
		text-align: left;
		vertical-align: top;
	}
	.pictured :global(tbody tr:not(.group-heading) > :is(th, td)) {
		padding-block: var(--inset-line);
		vertical-align: middle;
	}
	.table :global(:is(th, td):first-child) {
		padding-left: 0;
	}
	.table :global(:is(th, td):last-child) {
		padding-right: 0;
	}
	.table :global(thead th) {
		color: var(--text-muted);
		font-size: var(--type-meta);
		font-weight: var(--weight-strong);
	}
	.table :global(tbody :is(th, td)) {
		border-top: var(--border-width) solid var(--border);
		font-weight: var(--weight-regular);
		overflow-wrap: break-word;
	}
	/* A table without column headings starts with its first row, not with a line. */
	.table :global(tbody:first-child tr:first-child :is(th, td)) {
		border-top: 0;
	}
	.table :global(tr) {
		position: relative;
	}
	/* The painted layer lies in the first cell and takes its size from the row, because a browser would give a layer
	   placed in the row itself a cell of its own. A row that heads others or holds only a button is not an entry, so
	   it is never painted. */
	.table :global(tbody tr:not(.group-heading, .controls) > :first-child::before) {
		content: '';
		position: absolute;
		inset: 0 calc(-1 * var(--inset));
		z-index: var(--layer-shade);
		border-radius: var(--radius-1);
	}
	.table :global(tbody tr:not(.group-heading, .controls):hover > :first-child::before) {
		background: var(--surface-hover);
	}
	.table :global(tbody tr:is(:target, .anchor-target, [aria-current]) > :first-child::before) {
		background: var(--surface-raised);
		box-shadow: inset var(--marker-width) 0 var(--gold);
	}
	/* A link to one offer moves the focus to its row, which the whole painted row shows. */
	.table :global(tr[data-offer]:focus) {
		outline: none;
	}
	.table :global(tr[data-offer]:focus > :first-child::before) {
		outline: var(--focus-width) solid var(--focus);
		outline-offset: calc(-1 * var(--focus-width));
	}
	/* Numbers stay on one line, and their column grows to fit them. */
	.table :global(.numeric) {
		text-align: right;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.table :global(.numeric small) {
		white-space: normal;
	}
	/* A name with its icon opening a cell is a row of its own, so no text line adds space under it, and the lines
	   that follow start under the name's text, where they read as part of it. */
	.table :global(:is(th, td) > .with-icon:first-child) {
		display: flex;
		width: fit-content;
	}
	.table :global(:is(th, td) > .with-icon:first-child ~ :is(small, .relation-conditions)) {
		padding-left: var(--inset-icon-text);
	}
	.table :global(td small) {
		display: block;
		margin-top: var(--gap-line);
		color: var(--text-muted);
		font-size: var(--type-0);
	}
	/* What several rows share, such as their place or level, heads them, so the rows do not repeat it. */
	.table :global(tbody .group-heading th) {
		color: var(--text-soft);
		font-size: var(--type-0);
		font-weight: var(--weight-strong);
	}
	/* Narrow panels, including item previews, stack labelled values without horizontal scrolling. */
	@container (width < 32rem) {
		/* A long heading such as "Chance per Item Gathered" wraps between its words, so it leaves the row's name its
		   width. */
		.table :global(thead .numeric) {
			white-space: normal;
		}
		.table :global(.stacked) {
			display: block;
		}
		.table :global(.stacked thead) {
			position: absolute;
			width: var(--size-hairline);
			height: var(--size-hairline);
			overflow: hidden;
			clip-path: inset(50%);
		}
		.table :global(.stacked tbody) {
			display: block;
		}
		.table :global(.stacked tr) {
			display: flex;
			flex-wrap: wrap;
			align-items: baseline;
			gap: var(--gap-line) 0;
			padding-block: var(--inset-cell);
		}
		.table :global(.stacked tbody tr + tr),
		.table :global(.stacked tbody.more tr:first-child) {
			border-top: var(--border-width) solid var(--border);
		}
		.table :global(.stacked tr > :is(th, td)) {
			padding: 0;
			border: 0;
		}
		.table :global(.stacked.pictured tbody tr:not(.group-heading) > :is(th, td)) {
			padding-block: 0;
		}
		.table :global(.stacked tr > :first-child) {
			flex-basis: 100%;
		}
		/* Each value takes its own line, its label on the left and the value with its unit on the right. */
		.table :global(.stacked td:nth-child(n + 2)) {
			display: flex;
			flex: 1 0 100%;
			align-items: baseline;
			gap: var(--gap-inline);
		}
		.table :global(.stacked td:nth-child(n + 2)::before) {
			margin-right: auto;
			color: var(--text-muted);
			font-size: var(--type-meta);
		}
		.table :global(.stacked .numeric small) {
			display: inline;
			margin-top: 0;
		}
		.table :global(.stacked td:nth-child(2)::before) {
			content: var(--label-2);
		}
		.table :global(.stacked td:nth-child(3)::before) {
			content: var(--label-3);
		}
		.table :global(.stacked td:nth-child(4)::before) {
			content: var(--label-4);
		}
		.table :global(.stacked td:nth-child(5)::before) {
			content: var(--label-5);
		}
		.table :global(.stacked td:nth-child(6)::before) {
			content: var(--label-6);
		}
		.table :global(.stacked td:nth-child(2)::after) {
			content: var(--unit-2);
			white-space: pre;
		}
		.table :global(.stacked td:nth-child(3)::after) {
			content: var(--unit-3);
			white-space: pre;
		}
		.table :global(.stacked td:nth-child(4)::after) {
			content: var(--unit-4);
			white-space: pre;
		}
		.table :global(.stacked td:nth-child(5)::after) {
			content: var(--unit-5);
			white-space: pre;
		}
		.table :global(.stacked td:nth-child(6)::after) {
			content: var(--unit-6);
			white-space: pre;
		}
		/* A unit follows its value after one space, not the gap between the label and the value. */
		.table :global(.stacked td:nth-child(n + 2)::after) {
			margin-left: calc(-1 * var(--gap-inline));
		}
		.table :global(.stacked td.one:nth-child(2)::after) {
			content: var(--unit-one-2);
		}
		.table :global(.stacked td.one:nth-child(3)::after) {
			content: var(--unit-one-3);
		}
		.table :global(.stacked td.one:nth-child(4)::after) {
			content: var(--unit-one-4);
		}
		.table :global(.stacked td.one:nth-child(5)::after) {
			content: var(--unit-one-5);
		}
		.table :global(.stacked td.one:nth-child(6)::after) {
			content: var(--unit-one-6);
		}
		/* A value the row lacks or the game does not tell has no unit to carry. */
		.table :global(.stacked td.absent::after) {
			content: none;
		}
		/* Values that explain themselves need no label and no line of their own. */
		.table :global(.stacked.aside tr) {
			align-items: center;
		}
		.table :global(.stacked.aside tr > :first-child) {
			flex: 1 1 0;
			min-width: 0;
		}
		.table :global(.stacked.aside td:nth-child(n + 2)) {
			order: 1;
		}
		.table :global(.stacked.aside td:nth-child(n + 2):last-child) {
			flex: none;
			order: 0;
			margin-left: var(--gap-block);
		}
		.table :global(.stacked.aside td:nth-child(n + 2)::before) {
			content: none;
		}
	}
</style>
