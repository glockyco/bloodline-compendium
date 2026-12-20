<script lang="ts">
	import GuideTooltip from '#lib/guides/GuideTooltip.svelte';
	import ItemTooltip from '../items/ItemTooltip.svelte';
	import SkillTooltip from '../skills/SkillTooltip.svelte';
	import PassiveTooltip from '../skills/PassiveTooltip.svelte';
	import SpellsongTooltip from '../skills/SpellsongTooltip.svelte';
	import DisciplineTooltip from '../skills/DisciplineTooltip.svelte';
	import SummaryTooltip from './SummaryTooltip.svelte';
	import CreaturePreview from '#lib/creatures/CreaturePreview.svelte';
	import PlacePreview from '#lib/places/PlacePreview.svelte';
	import type { Preview } from './previews.js';
	/**
	 * Shows a preview in its kind's tooltip, as Afallon's presenter picks a tooltip per kind. A preview of a link that
	 * shows the entity's picture leaves the picture out.
	 */
	let { preview, pictured = false }: { preview: Preview; pictured?: boolean } = $props();
</script>

{#if preview.kind === 'item'}<ItemTooltip item={preview} heading="p" />
	{#if preview.route}<p class="route">{preview.route}</p>{/if}
{:else if preview.kind === 'skill'}<SkillTooltip skill={preview} heading="p" />
	{#if preview.route}<p class="route">{preview.route}</p>{/if}
{:else if preview.kind === 'passive'}<PassiveTooltip passive={preview} />
{:else if preview.kind === 'spellsong'}<SpellsongTooltip song={preview} />
	{#if preview.route}<p class="route">{preview.route}</p>{/if}
{:else if preview.kind === 'discipline'}<DisciplineTooltip discipline={preview} />
{:else if preview.kind === 'creature'}<CreaturePreview {preview} />
{:else if preview.kind === 'place'}<PlacePreview {preview} {pictured} />
{:else if preview.kind === 'character' || preview.kind === 'questGuide'}<GuideTooltip
		{preview}
		{pictured}
	/>
{:else}<SummaryTooltip {preview} />{/if}

<style>
	.route {
		margin: var(--gap-block) var(--inset) 0;
		padding-top: var(--inset);
		border-top: var(--border-width) solid var(--border);
		color: var(--text-soft);
		text-wrap: pretty;
	}
</style>
