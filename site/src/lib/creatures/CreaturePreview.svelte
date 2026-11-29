<script lang="ts">
	import GameCard from '#lib/ui/GameCard.svelte';
	import CreatureBust from '#lib/creatures/CreatureBust.svelte';
	import type { CreaturePreview } from '#lib/entity/previews.js';

	let { preview }: { preview: CreaturePreview } = $props();
</script>

<div data-ui="tooltip">
	<GameCard name={preview.name} heading="p" icon={null} slot={false} lines={[]} description={null}>
		<div class="body">
			<CreatureBust image={preview.portrait} size="var(--size-icon-title)" loading="eager" />
			<div class="lines">
				{#each preview.lines as line (line)}<p>{line}</p>{/each}
			</div>
		</div>
	</GameCard>
</div>

<style>
	.body {
		display: flex;
		align-items: center;
		gap: var(--gap-block);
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
