<script lang="ts">
	import { PawPrint } from '@lucide/svelte';
	import { cropBox, type BustPortrait } from './portrait.js';

	let {
		image,
		size = '3rem',
		loading = 'lazy'
	}: { image: BustPortrait | null; size?: string; loading?: 'lazy' | 'eager' } = $props();

	function bust(portrait: BustPortrait) {
		const { head, bounds } = portrait;
		if (!head) return cropBox(portrait, 'bust');

		const side = Math.min(bounds.height * 0.46, portrait.width);
		const x = head.x - side / 2;
		const y = Math.min(head.y - side * 0.36, bounds.y + bounds.height * 0.09);
		return {
			x: Math.max(0, Math.min(portrait.width - side, x)),
			y: Math.max(0, Math.min(portrait.height - side, y)),
			width: side,
			height: side
		};
	}
	const box = $derived(image ? bust(image) : null);
</script>

<span class="bestiary-bust" style:width={size} style:height={size}>
	{#if image && box}
		<img
			src={`/renders/creatures/${image.hash}.webp`}
			alt=""
			{loading}
			style:width={`${(100 * image.width) / box.width}%`}
			style:height={`${(100 * image.height) / box.height}%`}
			style:left={`${(-100 * box.x) / box.width}%`}
			style:top={`${(-100 * box.y) / box.height}%`}
		/>
	{:else}<PawPrint aria-hidden="true" />{/if}
</span>

<style>
	.bestiary-bust {
		position: relative;
		display: block;
		flex: none;
		overflow: hidden;
		border: var(--border-width) solid var(--tooltip-frame);
		border-radius: var(--radius-round);
		background: radial-gradient(ellipse at 50% 43%, var(--text-soft), var(--tooltip-muted));
	}
	.bestiary-bust > :global(svg) {
		display: block;
		width: 50%;
		height: 100%;
		margin-inline: auto;
		color: var(--surface-panel);
	}
	img {
		position: absolute;
		max-width: none;
	}
</style>
