<script lang="ts">
	import { page } from '$app/state';
	import type { EntityReference } from '#lib/site-data.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Hint from '#lib/ui/Hint.svelte';
	import LinkedText from '#lib/ui/LinkedText.svelte';
	import { disciplineTarget } from './fight.js';
	import FightGlyph from './FightGlyph.svelte';
	import type { DefenceRow } from './hero.svelte.js';

	/** One part of a defence row: its label with the rule behind it, its value, or what qualifies the value. */
	let {
		row,
		part,
		id,
		glyph = false
	}: {
		row: DefenceRow;
		part: 'label' | 'value' | 'note';
		id: string;
		/** Whether the label carries the row's pictogram. */
		glyph?: boolean;
	} = $props();
	const links = $derived<Record<string, EntityReference | undefined>>(page.data.links ?? {});
	const glyphKinds: Record<string, string> = {
		'Armor and Guard': 'Armor',
		Resists: 'Magic',
		'Weak to': 'Magic'
	};
</script>

{#snippet names(list: EntityReference[])}
	{#each list as move, index (move.key ?? move.name)}{index
			? index === list.length - 1
				? ' and '
				: ', '
			: ''}<EntityLink entity={move} />{/each}
{/snippet}

{#if part === 'label'}
	{#if glyph}<FightGlyph kind={glyphKinds[row.label] ?? row.label} />{/if}
	{#if row.rule}<Hint
			text={row.label}
			hint={row.rule}
			id="{id}-rule"
			start
		/>{:else}{row.label}{/if}
{:else if part === 'value'}
	{#if row.schools}<span class="schools"
			>{#each row.schools as name (name)}{@const entity =
					links[disciplineTarget(name)]}{#if entity}<EntityLink {entity} icon />{:else}<span
						>{name}</span
					>{/if}{/each}</span
		>{:else if row.valueHint}<Hint
			text={row.value}
			hint={row.valueHint}
			id="{id}-value"
		/>{:else}<LinkedText text={row.value} />{/if}
{:else}
	{#if row.note}<LinkedText text={row.note} />{/if}
	{#if row.moves}
		{@render names(row.moves.by)}
		{row.moves.by.length === 1 ? 'knocks' : 'knock'} it down{#if row.moves.notBy.length},
			{@render names(row.moves.notBy)}
			{row.moves.notBy.length === 1 ? 'does' : 'do'} not{/if}.
	{/if}
{/if}

<style>
	.schools {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-line) var(--gap-block);
	}
	/* The row's label lines up with the discipline's name, not with the bottom of its icon. */
	.schools :global(.with-icon span) {
		align-self: baseline;
	}
</style>
