<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Picture } from '#lib/server/pictures.js';

	/** The head of a list page: its title and what it lists, on a photograph of a place that belongs to it. */
	let {
		title,
		picture = null,
		actions,
		children
	}: {
		title: string;
		picture?: Picture | null;
		/** Controls of the list as a whole, such as its view switch. */
		actions?: Snippet;
		/** What the list holds, one short line. */
		children?: Snippet;
	} = $props();
</script>

<header class:pictured={picture}>
	{#if picture}<img
			src={picture.src}
			style:object-position={`50% ${picture.focus}`}
			alt=""
			width="1600"
			height="900"
		/>{/if}
	<div class="words">
		<h1>{title}</h1>
		{#if children}<p>{@render children()}</p>{/if}
	</div>
	{#if actions}<div class="actions">{@render actions()}</div>{/if}
</header>

<style>
	header {
		position: relative;
		isolation: isolate;
		display: flex;
		flex-wrap: wrap;
		align-items: end;
		justify-content: space-between;
		gap: var(--gap-block);
		margin-block-end: var(--gap-groups);
	}
	.pictured {
		min-height: var(--size-list-banner);
		overflow: hidden;
		padding: var(--inset-loose);
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-2);
	}
	img,
	.pictured::after {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
	}
	img {
		z-index: var(--layer-backdrop);
		object-fit: cover;
	}
	.pictured::after {
		content: '';
		z-index: var(--layer-shade);
		background: var(--list-banner-shade);
	}
	.words {
		display: grid;
		gap: var(--gap-line);
		max-width: var(--size-list-words);
	}
	p {
		color: var(--text-soft);
		font-size: var(--type-intro);
		line-height: var(--leading-intro);
		text-wrap: pretty;
	}
</style>
