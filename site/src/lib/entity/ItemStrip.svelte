<script lang="ts">
	import EntityLink from '../ui/EntityLink.svelte';
	import IconSlot from '../ui/IconSlot.svelte';
	import type { EntityReference } from '../site-data.js';
	/**
	 * A thing's items as icons in their slots, each a link with the item's preview on hover, as an inventory reads. A
	 * long row shows its first items and opens the rest on demand, so a merchant's stock does not take over its card.
	 */
	let {
		items,
		shown = 11,
		label
	}: { items: EntityReference[]; shown?: number; label: string } = $props();
	let open = $state(false);
	// A button for a single hidden item would take the room the item itself needs.
	const long = $derived(items.length > shown + 1);
	const visible = $derived(open || !long ? items : items.slice(0, shown));
</script>

<ul class="strip" aria-label={label}>
	{#each visible as item (item.key)}<li>
			<EntityLink entity={item} class="strip-link">
				<IconSlot icon={item.icon ?? null} size="list" /><span class="sr-only">{item.name}</span>
			</EntityLink>
		</li>{/each}
	{#if long}<li>
			<button type="button" class="more" aria-expanded={open} onclick={() => (open = !open)}>
				{open ? 'Less' : `+${items.length - shown}`}
			</button>
		</li>{/if}
</ul>

<style>
	.strip {
		display: flex;
		align-content: start;
		flex-wrap: wrap;
		gap: var(--gap-line);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.strip :global(.strip-link) {
		display: block;
		border-radius: var(--radius-1);
	}
	.strip :global(.strip-link:hover [data-ui='slot']),
	.more:hover {
		border-color: var(--accent);
	}
	.more {
		display: grid;
		place-items: center;
		width: var(--size-icon-list);
		height: var(--size-icon-list);
		min-height: 0;
		padding: 0;
		border: var(--marker-width) solid var(--slot-edge);
		border-radius: var(--radius-1);
		background: var(--surface-icon);
		color: var(--accent);
		font-size: var(--type-0);
		line-height: var(--leading-meta);
	}
</style>
