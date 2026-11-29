<script lang="ts">
	import type { CreaturePortraitSet } from '#lib/site-data.js';
	import CreaturePortrait from './CreaturePortrait.svelte';
	import CreatureVitals from './CreatureVitals.svelte';
	import type { LevelOutcome } from './fight.js';

	let {
		name,
		sets,
		hashes,
		level,
		playerLevel,
		armor,
		guard
	}: {
		name: string;
		sets: CreaturePortraitSet[];
		hashes?: string[] | null;
		level?: LevelOutcome;
		playerLevel?: number;
		armor: number | null;
		guard: number | null;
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
</script>

<aside aria-label={`${name} Portrait`}>
	<div class="frame">
		<div class="stage">
			<div class="subject">
				<CreaturePortrait
					image={images[selected] ?? null}
					crop="full"
					size="100%"
					alt={name}
					loading="eager"
				/>
			</div>
		</div>
		{#if level && playerLevel != null}
			<CreatureVitals {level} {playerLevel} {armor} {guard} />
		{/if}
		{#if images.length > 1}
			<div class="looks" role="group" aria-label="Appearances">
				{#each images as image, index (image.hash)}
					<button
						type="button"
						aria-label={`Appearance ${index + 1}`}
						aria-pressed={selected === index}
						onclick={() => (selected = index)}
					>
						<CreaturePortrait {image} crop="full" size="var(--size-icon-version)" loading="eager" />
					</button>
				{/each}
			</div>
		{/if}
	</div>
</aside>

<style>
	aside {
		min-width: 0;
	}
	.frame {
		overflow: hidden;
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-2);
		background: var(--surface-panel);
	}
	.stage,
	button {
		background: var(--surface-portrait);
	}
	.stage {
		width: 100%;
		aspect-ratio: 5 / 4;
		padding: var(--inset);
	}
	.subject {
		height: 100%;
		aspect-ratio: 1;
		margin-inline: auto;
	}
	.looks {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--gap-inline);
		padding: var(--inset);
	}
	button {
		display: grid;
		place-items: center;
		padding: 0;
		border-color: var(--tooltip-frame);
	}
	button:hover,
	button[aria-pressed='true'] {
		border-color: var(--tooltip-ribbon);
	}
	button[aria-pressed='true'] {
		box-shadow: 0 0 0 var(--border-width) var(--tooltip-ribbon);
	}
</style>
