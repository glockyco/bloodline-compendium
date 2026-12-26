<script lang="ts">
	import type { Snippet } from 'svelte';
	/**
	 * The ground that sets off a thing cut out of its surroundings: a pointed arch with a gold edge, like the windows
	 * of the Mage's College. Its edge is hard, so a thin or dark thing never runs into the photograph behind it.
	 */
	let { children }: { children: Snippet } = $props();
</script>

<div class="arch">{@render children()}</div>

<style>
	.arch {
		position: relative;
		isolation: isolate;
	}
	/* A clipped box has no border, so the edge is the same shape once more behind the ground. */
	.arch::before,
	.arch::after {
		content: '';
		position: absolute;
		z-index: var(--layer-shade);
		inset: 0;
		background: var(--arch-edge);
		clip-path: var(--arch-shape);
	}
	.arch::after {
		inset: var(--inset-arch-edge);
		background: var(--arch-ground);
	}
</style>
