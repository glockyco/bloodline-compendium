<script lang="ts">
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Hint from '#lib/ui/Hint.svelte';
	import LinkedText from '#lib/ui/LinkedText.svelte';
	import Section from '#lib/ui/Section.svelte';
	import type { FightFact } from './fight.js';

	/** Labelled facts of a creature in one surface, such as its defences or behaviour. */
	let { id, title, facts }: { id: string; title: string; facts: FightFact[] } = $props();
</script>

{#snippet names(list: FightFact['moves'] & {}, which: 'by' | 'notBy')}
	{#each list[which] as move, index (move.key ?? move.name)}{index
			? index === list[which].length - 1
				? ' and '
				: ', '
			: ''}<EntityLink entity={move} />{/each}
{/snippet}

{#if facts.length}<Section {id} {title}>
		<dl class="surface facts">
			{#each facts as fact, index (fact.label)}<div>
					<dt>{fact.label}</dt>
					<dd>
						{#if fact.hint}<Hint
								text={fact.value}
								hint={fact.hint}
								id="{id}-{index}"
							/>{:else}<LinkedText text={fact.value} />{/if}
					</dd>
					{#if fact.detail}<dd class="detail"><LinkedText text={fact.detail} /></dd>{/if}
					{#if fact.moves}<dd class="detail">
							{@render names(fact.moves, 'by')}
							{fact.moves.by.length === 1 ? 'knocks' : 'knock'} it down,
							{@render names(fact.moves, 'notBy')}
							{fact.moves.notBy.length === 1 ? 'does' : 'do'} not.
						</dd>{/if}
				</div>{/each}
		</dl>
	</Section>{/if}

<style>
	/* Facts line up in rows, as Combat Stats does, so a reader scans across as well as down. */
	.facts {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, var(--size-card-narrow)), 1fr));
		gap: var(--gap-block) var(--gap-groups);
		margin: 0;
	}
	.facts > div {
		position: relative;
	}
	.facts :global(.hinted) {
		position: static;
	}
	.facts :global(.hint) {
		max-width: min(100%, var(--size-tooltip));
	}
	dt {
		color: var(--text-muted);
		font-size: var(--type-meta);
	}
	dd {
		margin: 0;
		font-weight: var(--weight-strong);
		text-wrap: pretty;
	}
	.detail {
		color: var(--text-muted);
		font-size: var(--type-meta);
		font-weight: var(--weight-regular);
	}
</style>
