<script lang="ts">
	import type { Fact, ItemPage } from '../site-data.js';
	import { cardLines, detailRows } from './game-card.js';
	import ItemDetails from './ItemDetails.svelte';
	import OnHitEffects from './OnHitEffects.svelte';
	import GameCard from '../ui/GameCard.svelte';

	interface TooltipItem {
		name: string;
		icon: string | null;
		description: string | null;
		facts: Fact[];
		projectileGroups?: ItemPage['projectileGroups'];
		onHitEffects?: ItemPage['onHitEffects'];
	}
	let {
		item,
		heading = 'h2'
	}: {
		item: TooltipItem;
		heading?: 'h2' | 'p';
	} = $props();

	const lines = $derived(cardLines(item.facts));
	const rows = $derived(detailRows(item.facts, item.projectileGroups));
</script>

<div class="tooltip" data-ui="tooltip">
	<GameCard
		name={item.name}
		icon={item.icon}
		description={item.description}
		{heading}
		lines={[
			...(lines.first ? [{ text: lines.first.text, size: 'large' as const }] : []),
			...(lines.second ? [{ text: lines.second.text, size: 'small' as const }] : [])
		]}
	/>
	{#if rows.length || item.projectileGroups?.length}<ItemDetails
			{rows}
			projectileGroups={item.projectileGroups}
			charged={item.facts.find((fact) => fact.stat === 'chargedBodyHitDamage')}
		/>{/if}
	<OnHitEffects effects={item.onHitEffects} />
</div>

<style>
	.tooltip {
		display: grid;
		gap: var(--gap-block);
	}
</style>
