<script lang="ts">
	import { formatNumber } from '#lib/format.js';
	import RelationTable from '#lib/RelationTable.svelte';
	import Hint from '#lib/ui/Hint.svelte';
	import LinkedText from '#lib/ui/LinkedText.svelte';
	import Section from '#lib/ui/Section.svelte';
	import type { CreatureAttack, CreatureVariant } from '#lib/site-data.js';
	import type { LevelOutcome } from './fight.js';

	/**
	 * A creature's attacks, one row each. Its ordinary hit, where the game deals the creature's damage at its level,
	 * leads with the damage at the level the stats show. A column no attack fills is left out.
	 */
	let { variant, level, name }: { variant: CreatureVariant; level?: LevelOutcome; name: string } =
		$props();
	/** The page's first render has no chosen level yet, so it shows the lowest one. */
	const shown = $derived(level ?? variant.levels?.rows[0]);
	type Row = CreatureAttack & { ordinary?: boolean };
	const rows = $derived<Row[]>([
		...(variant.ordinaryHit === 'none'
			? []
			: [{ name: 'Ordinary Hit', damage: null, reach: 'Melee', notes: [], ordinary: true }]),
		...variant.attacks
	]);
	const damage = (row: Row) =>
		row.ordinary
			? variant.ordinaryHit === 'damage' && shown?.damage != null
				? `${formatNumber(shown.damage)} at level ${formatNumber(shown.level)}`
				: 'Unknown'
			: (row.damage ?? '');
	const columns = $derived(
		[
			{ label: 'Damage', value: damage, numeric: true },
			{ label: 'Range', value: (row: Row) => row.reach ?? '', numeric: false }
		].filter((column) => rows.some((row) => column.value(row)))
	);
	const none = (value: string) => value || 'None';
	const scales = $derived(variant.attacks.some((attack) => attack.damage?.includes('level')));
	const rises = $derived(
		variant.ordinaryHit === 'damage' &&
			!scales &&
			new Set(variant.levels?.rows.map((row) => row.damage)).size > 1
	);
</script>

{#if rows.length}<Section
		id="attacks"
		title="Attacks"
		count={rows.length}
		line={rises
			? 'Damage before your armor reduces it. Only its ordinary hit grows with its level.'
			: variant.ordinaryHit === 'none' && !scales
				? 'Damage before your armor reduces it. It is the same at every level.'
				: 'Damage before your armor reduces it.'}
	>
		<RelationTable
			items={rows}
			label="Attacks of {name}"
			headings={['Attack', ...columns.map(({ label }) => label)]}
			numeric={columns.map(({ numeric }) => numeric)}
			collapse={false}
		>
			{#snippet row(attack, index)}<tr>
					<td>
						{attack.name}{#if attack.notes.length}<p class="source-places">
								<LinkedText text={attack.notes.join('. ') + '.'} />
							</p>{/if}
					</td>{#each columns as column (column.label)}<td
							class="value"
							class:numeric={column.numeric}
						>
							{#if attack.ordinary && column.label === 'Damage' && variant.ordinaryHit === 'unknown'}<Hint
									text="Unknown"
									hint="Its ordinary hits have not been measured yet."
									id="attack-{index}-damage"
								/>{:else}{none(column.value(attack))}{/if}
						</td>{/each}
				</tr>{/snippet}
		</RelationTable>
	</Section>{/if}

<style>
	/* A value stays on one line beside the attack's name, which wraps instead. */
	td.value {
		white-space: nowrap;
	}
</style>
