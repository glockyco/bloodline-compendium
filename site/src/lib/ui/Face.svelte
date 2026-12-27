<script lang="ts">
	import { Store, User } from '@lucide/svelte';
	/** The head of a person at the start of a row, or a symbol for a stall or someone the site has no portrait of. */
	let { portrait, stall = false }: { portrait: string | null; stall?: boolean } = $props();
	const Symbol = $derived(stall ? Store : User);
</script>

<span class="face">
	{#if portrait}<img src="/renders/people/{portrait}.webp" alt="" loading="lazy" />{:else}<Symbol
			aria-hidden="true"
		/>{/if}
</span>

<style>
	.face {
		display: grid;
		overflow: hidden;
		place-items: center;
		width: var(--size-icon-list);
		height: var(--size-icon-list);
		border-radius: var(--radius-1);
		background: var(--surface-portrait);
		color: var(--text-soft);
	}
	/* A portrait shows a person from the waist up, and its upper part is the head. */
	img {
		align-self: start;
		width: 170%;
		max-width: none;
	}
</style>
