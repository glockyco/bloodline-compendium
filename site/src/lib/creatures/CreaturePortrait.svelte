<script lang="ts">
	import { PawPrint } from '@lucide/svelte';
	import type { CreaturePortrait } from '#lib/site-data.js';
	import { cropBox, type PortraitCrop } from './portrait.js';

	let {
		image,
		crop,
		size,
		alt = '',
		loading = 'lazy',
		class: className
	}: {
		image: CreaturePortrait | null;
		crop: PortraitCrop;
		size: string;
		alt?: string;
		loading?: 'lazy' | 'eager';
		class?: string;
	} = $props();
	const box = $derived(image ? cropBox(image, crop) : null);
</script>

<div class={['portrait', className]} style:width={size} style:height={size}>
	{#if image && box}<img
			src={`/renders/creatures/${image.hash}.webp`}
			{alt}
			{loading}
			style:width={`${(100 * image.width) / box.width}%`}
			style:height={`${(100 * image.height) / box.height}%`}
			style:left={`${(-100 * box.x) / box.width}%`}
			style:top={`${(-100 * box.y) / box.height}%`}
		/>{:else}
		<PawPrint size="var(--size-icon-version)" aria-hidden="true" />
	{/if}
</div>

<style>
	.portrait {
		position: relative;
		display: grid;
		place-items: center;
		color: var(--text-muted);
		flex: none;
		overflow: hidden;
	}
	img {
		position: absolute;
		max-width: none;
	}
</style>
