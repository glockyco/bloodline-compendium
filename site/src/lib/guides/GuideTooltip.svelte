<script lang="ts">
	import GameCard from '#lib/ui/GameCard.svelte';
	import type { GuidePreview } from '#lib/entity/previews.js';
	import Portrait from './Portrait.svelte';
	let {
		preview,
		pictured
	}: { preview: GuidePreview<'character' | 'questGuide'>; pictured: boolean } = $props();
</script>

<div data-ui="tooltip">
	<GameCard name={preview.name} heading="p" icon={null} slot={false} lines={[]} description={null}>
		<div class="body" class:profile={preview.kind === 'character'}>
			{#if preview.picture && !pictured && preview.kind === 'questGuide'}<img
					src="/renders/places/{preview.picture}.webp"
					width="640"
					height="360"
					alt=""
				/>{/if}
			<div>
				{#each preview.lines as line, i (i)}<p>{line}</p>{/each}
			</div>
			{#if !pictured && preview.kind === 'character'}<Portrait slug={preview.picture} small />{/if}
		</div>
	</GameCard>
</div>

<style>
	.body {
		display: grid;
		gap: var(--gap-block);
	}
	.profile {
		display: flex;
		align-items: center;
		justify-content: space-between;
	}
	p {
		margin: 0;
	}
	p + p {
		margin-top: var(--gap-inline);
	}
	img {
		width: 100%;
		height: auto;
		border-radius: var(--radius-1);
	}
</style>
