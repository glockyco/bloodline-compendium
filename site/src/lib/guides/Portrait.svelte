<script lang="ts">
	import type { Users } from '@lucide/svelte';
	let {
		slug,
		small = false,
		symbol: SymbolIcon
	}: {
		slug: string | null;
		small?: boolean;
		/** Stands in the portrait's place for a person without one, where the cards beside it have portraits. */
		symbol?: typeof Users;
	} = $props();
</script>

{#if slug}<img
		class:small
		src="/renders/people/{slug}.webp"
		alt=""
		width="160"
		height="200"
	/>{:else if SymbolIcon}<span class="stand-in"><SymbolIcon aria-hidden="true" /></span>{/if}

<style>
	img {
		background: var(--surface-portrait);
		object-fit: cover;
		object-position: center top;
		width: var(--size-profile);
		height: 100%;
		position: absolute;
		inset: 0 auto 0 0;
	}
	.stand-in {
		display: grid;
		width: var(--size-profile-small);
		height: var(--size-profile-small-height);
		flex: none;
		place-items: center;
		border-radius: var(--radius-1);
		background: var(--surface-portrait);
		color: var(--text-muted);
	}
	.stand-in :global(svg) {
		width: 50%;
		height: 50%;
	}
	img.small {
		position: static;
		width: var(--size-profile-small);
		height: var(--size-profile-small-height);
		border-radius: var(--radius-1);
		flex: none;
	}
</style>
