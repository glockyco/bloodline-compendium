<script lang="ts">
	import Arch from '#lib/ui/Arch.svelte';
	import type { Door } from './doors.js';
	/** The way into a list: something it holds, over its name. Nothing else, so that the row stays calm. */
	let { href, name, picture, shape }: Door = $props();
</script>

<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the page resolves every address. -->
<a class={shape} {href}>
	{#if shape === 'scene'}<img class="photo" src={picture} alt="" width="1600" height="900" />
	{:else}<Arch>
			<span class="picture"><img src={picture} alt="" /></span>
		</Arch>{/if}
	<span class="name">{name}</span>
</a>

<style>
	a {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		align-content: start;
		gap: var(--gap-block);
		color: var(--text);
		text-align: center;
		text-decoration: none;
	}
	.name {
		font-family: var(--font-heading);
		font-size: var(--type-2);
		line-height: var(--leading-title);
	}
	a:hover .name {
		color: var(--accent-hover);
	}
	.picture {
		display: grid;
		position: relative;
		overflow: hidden;
		aspect-ratio: 19 / 22;
		/* The figure would otherwise ask for a taller row than the arch has. */
		contain: size;
		padding: var(--inset-arch-card);
		clip-path: var(--arch-shape);
	}
	.picture img {
		width: 100%;
		height: 100%;
		min-height: 0;
		object-fit: contain;
		filter: var(--subject-edge);
	}
	/* A person fills the arch from the waist up, so the face is large. */
	.person .picture {
		justify-items: center;
		padding-inline: 0;
		padding-bottom: 0;
	}
	.person img {
		width: auto;
		max-width: none;
		height: 165%;
	}
	.photo {
		display: block;
		width: 100%;
		height: auto;
		border-radius: var(--radius-2);
		aspect-ratio: 16 / 9;
		object-fit: cover;
	}
	@media (width < 40rem) {
		.name {
			font-size: var(--type-1);
		}
	}
</style>
