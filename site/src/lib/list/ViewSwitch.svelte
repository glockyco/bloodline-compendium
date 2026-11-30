<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { page } from '$app/state';

	/**
	 * Switches a list between its table and its gallery, and keeps the choice in this browser for the next visit, per
	 * list by the first segment of its address. The page shell hides a list whose saved view is the gallery until the
	 * gallery stands, so the table never shows first.
	 */
	let { gallery = $bindable(false), label }: { gallery?: boolean; label: string } = $props();
	const key = $derived(`list-view:${page.url.pathname.split('/')[1]}`);
	onMount(async () => {
		gallery = globalThis.localStorage.getItem(key) === 'gallery';
		await tick();
		delete document.documentElement.dataset.galleryPending;
	});
	function choose(next: boolean) {
		gallery = next;
		globalThis.localStorage.setItem(key, next ? 'gallery' : 'table');
	}
</script>

<div class="view-switch" role="group" aria-label={label}>
	<button type="button" aria-pressed={!gallery} onclick={() => choose(false)}>Table</button>
	<button type="button" aria-pressed={gallery} onclick={() => choose(true)}>Gallery</button>
</div>

<style>
	.view-switch {
		display: inline-flex;
		gap: var(--gap-line);
		padding: var(--inset-line);
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-1);
		background: var(--surface-panel);
	}
	button {
		min-height: var(--size-control-compact);
		padding-inline: var(--inset-cell);
		border-color: transparent;
		background: transparent;
	}
	button[aria-pressed='true'] {
		border-color: var(--border-control);
		background: var(--surface-hover);
		color: var(--accent);
	}
</style>
