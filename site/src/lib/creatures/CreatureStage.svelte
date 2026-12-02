<script lang="ts">
	import type { CreaturePortraitSet } from '#lib/site-data.js';
	import CreaturePortrait from './CreaturePortrait.svelte';

	/** The picture of a creature on its backing in the creature hero, with its looks to switch between. */
	let {
		name,
		sets,
		hashes
	}: {
		name: string;
		sets: CreaturePortraitSet[];
		hashes?: string[] | null;
	} = $props();
	let selected = $state(0);
	const images = $derived.by(() => {
		const matches = (hash: string) => hashes?.includes(hash);
		const set = hashes?.length
			? sets.find(({ images }) => images.some(({ hash }) => matches(hash)))
			: sets[0];
		const available = hashes?.length
			? set?.images.filter(({ hash }) => matches(hash))
			: set?.images;
		if (set?.varies && hashes?.length)
			return [...new Map(available?.map((image) => [image.hash, image])).values()];
		return available?.slice(0, 1) ?? [];
	});
	const image = $derived(images[selected] ?? null);
</script>

<div class="bed">
	<div class="stage">
		<div class="subject">
			<CreaturePortrait {image} crop="full" size="100%" alt={name} loading="eager" />
		</div>
	</div>
	{#if images.length > 1}
		<div class="looks" role="group" aria-label="Appearances">
			{#each images as look, index (look.hash)}
				<button
					type="button"
					aria-label={`Appearance ${index + 1}`}
					aria-pressed={selected === index}
					onclick={() => (selected = index)}
				>
					<CreaturePortrait image={look} crop="full" size="var(--size-icon-list)" loading="eager" />
				</button>
			{/each}
		</div>
	{/if}
</div>

<style>
	/* What holds the stage draws the backing, so it can run on behind what stands beside the picture. */
	.bed {
		display: grid;
		align-content: center;
	}
	.stage {
		width: min(100%, var(--size-filter-sheet));
		margin-inline: auto;
		padding: var(--inset);
	}
	.subject {
		width: 100%;
		aspect-ratio: 1;
	}
	.looks {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--gap-inline);
		padding: 0 var(--inset) var(--inset);
	}
	.looks button {
		display: grid;
		min-height: 0;
		place-items: center;
		padding: 0;
		border-color: var(--tooltip-frame);
		background: none;
	}
	.looks button:hover,
	.looks button[aria-pressed='true'] {
		border-color: var(--tooltip-ribbon);
	}
	.looks button[aria-pressed='true'] {
		box-shadow: 0 0 0 var(--border-width) var(--tooltip-ribbon);
	}
</style>
