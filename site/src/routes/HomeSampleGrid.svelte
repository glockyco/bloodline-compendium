<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';

	let {
		items,
		key,
		columns,
		quiet = false,
		card
	}: {
		items: T[];
		key: (item: T) => string;
		columns: [number, number, number];
		quiet?: boolean;
		card: Snippet<[T]>;
	} = $props();
</script>

<ul
	class:quiet
	style:--phone-columns={columns[0]}
	style:--tablet-columns={columns[1]}
	style:--wide-columns={columns[2]}
>
	{#each items as item (key(item))}
		<li>
			{@render card(item)}
		</li>
	{/each}
</ul>

<style>
	ul {
		display: grid;
		grid-auto-rows: 1fr;
		gap: var(--gap-block);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	li {
		min-width: 0;
	}
	.quiet li > :global(a) {
		background: transparent;
	}
	.quiet li > :global(a:hover) {
		background: var(--surface-hover);
	}
	@media (width < 40rem) {
		ul {
			grid-template-columns: repeat(var(--phone-columns), minmax(0, 1fr));
		}
	}
	@media (width < 40rem) {
		/* A lone last card takes the whole line. */
		li:last-child:nth-child(odd) {
			grid-column: 1 / -1;
		}
	}
	@media (40rem <= width < 64rem) {
		ul {
			grid-template-columns: repeat(var(--tablet-columns), minmax(0, 1fr));
		}
	}
	@media (width >= 64rem) {
		ul {
			grid-template-columns: repeat(var(--wide-columns), minmax(0, 1fr));
		}
	}
</style>
