<script lang="ts">
	import type { DetailRow } from './game-card.js';
	import type { Fact, ItemPage } from '../site-data.js';
	import { formatNumber } from '../format.js';
	import Hint from '../ui/Hint.svelte';
	import Table from '../ui/Table.svelte';
	let {
		rows,
		wide = false,
		projectileGroups,
		charged
	}: {
		rows: DetailRow[];
		wide?: boolean;
		projectileGroups?: ItemPage['projectileGroups'];
		/** The damage of a fully charged or drawn shot, labelled as the weapon charges. */
		charged?: Fact;
	} = $props();
</script>

{#if rows.length}<dl class="details" class:wide>
		{#each rows as row (row.key)}<div class:prose={row.prose}>
				<dt>{row.label}</dt>
				{#each row.values as value, index (index)}<dd>
						{#if value.unknown}<Hint
								text="Unknown"
								hint={value.unknown}
								id={'unknown-' + row.key + '-' + index}
								soft
							/>{:else if value.hint}<Hint
								text={value.text}
								hint={value.hint}
								id={'price-' + row.key + '-' + index}
							/>{:else}{value.text}{/if}
					</dd>{/each}
			</div>{/each}
	</dl>{/if}
{#if projectileGroups?.length}
	<Table label="Damage per Projectile">
		<thead>
			<tr>
				<th scope="col">Projectile</th><th scope="col" class="numeric">Body Damage</th><th
					scope="col"
					class="numeric"
				>
					Headshot Damage
				</th>
			</tr>
		</thead>
		<tbody>
			{#each projectileGroups as group, index (index)}
				<tr>
					<td>
						{group.condition ? `${group.condition}: ` : ''}{formatNumber(group.count)}
						{group.condition ? 'extra ' : ''}{group.projectile}
					</td>
					<td class="numeric">
						{group.bodyHitDamage == null
							? 'Unknown'
							: `${formatNumber(group.bodyHitDamage)}${group.count > 1 ? ' each' : ''}`}
					</td>
					<td class="numeric">
						{group.headHitDamage == null
							? 'Unknown'
							: `${formatNumber(group.headHitDamage)}${group.count > 1 ? ' each' : ''}`}
					</td>
				</tr>
			{/each}
		</tbody>
	</Table>
	{#if charged}<p>
			{charged.label}: {charged.number == null ? 'Unknown' : formatNumber(charged.number)} on the body
		</p>{/if}
{/if}

<style>
	.details {
		display: grid;
		gap: var(--gap-line);
		margin: 0;
	}
	/* A label and its value share a row, and a long value wraps in its own track on the right instead of under
	   the label. Several values of one row, such as effects, stack as its lines. */
	.details div {
		display: grid;
		grid-template-columns: max-content minmax(0, 1fr);
		align-items: baseline;
		column-gap: var(--gap-block);
	}
	dt {
		color: var(--text-soft);
	}
	dd {
		grid-column: 2;
		margin: 0;
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	/* A worded value, such as an effect, reads left to right from its own edge instead of hugging the right. */
	.prose dd {
		text-align: left;
	}
	/* In the main column, the labels share one track and every value starts at one edge, as a two-column table
	   reads, so a number does not sit a page width away from its label. */
	.wide {
		grid-template-columns: max-content minmax(0, 1fr);
		column-gap: var(--gap-section);
	}
	.wide div {
		display: contents;
	}
	.wide dt {
		grid-column: 1;
	}
	.wide dd {
		text-align: left;
	}
	/* The values of one row, such as effects, stand closer together than the rows do. */
	.wide dd + dd {
		margin-top: calc(-1 * var(--gap-line));
	}
</style>
