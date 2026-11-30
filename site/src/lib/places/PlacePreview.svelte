<script lang="ts">
	import GameCard from '#lib/ui/GameCard.svelte';
	import type { PlacePreview } from '#lib/entity/previews.js';

	/**
	 * A place's preview in the game's card: its scene across the card under the name, then what is there. A link that
	 * shows the scene itself, such as a place card, previews only what is there.
	 */
	let { preview, pictured = false }: { preview: PlacePreview; pictured?: boolean } = $props();
	const scene = $derived(
		preview.scene && !pictured ? `/renders/places/${encodeURIComponent(preview.scene)}.webp` : null
	);
</script>

<div data-ui="tooltip">
	<GameCard name={preview.name} heading="p" icon={null} slot={false} lines={[]} description={null}>
		<div class="body">
			{#if scene}<img src={scene} alt="" width="1600" height="900" loading="eager" />{/if}
			<div class="lines">
				{#each preview.lines as line (line)}<p>{line}</p>{/each}
			</div>
		</div>
	</GameCard>
</div>

<style>
	.body {
		display: grid;
		gap: var(--gap-block);
	}
	/* The scene runs from frame to frame under the name, as a place card shows it, out of the inset the card gives
	   what stands under its name. */
	img {
		display: block;
		width: calc(100% + 2 * var(--inset-loose));
		height: auto;
		margin: calc(-1 * var(--gap-block)) calc(-1 * var(--inset-loose)) 0;
		aspect-ratio: 16 / 9;
		object-fit: cover;
	}
	.lines {
		display: grid;
		gap: var(--gap-line);
		font-family: var(--font-body);
		font-size: var(--type-1);
	}
	.lines p {
		line-height: var(--leading-data);
	}
</style>
