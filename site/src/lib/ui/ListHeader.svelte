<script lang="ts">
	import type { Snippet } from 'svelte';
	/** The head of a list page: its title and what it lists. The entries below are the pictures. */
	let {
		title,
		actions,
		children
	}: {
		title: string;
		/** Controls of the list as a whole, such as its view switch. */
		actions?: Snippet;
		/** What the list holds, one short line. */
		children?: Snippet;
	} = $props();
</script>

<header>
	<div class="words">
		<h1>{title}</h1>
		{#if children}<p>{@render children()}</p>{/if}
	</div>
	{#if actions}<div>{@render actions()}</div>{/if}
</header>

<style>
	header {
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: var(--gap-block);
		margin-block-end: var(--gap-section);
	}
	.words {
		display: grid;
		gap: var(--gap-line);
	}
	p {
		color: var(--text-muted);
	}
</style>
