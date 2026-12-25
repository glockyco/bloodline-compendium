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
	 * leads. That damage is shown at the level the stats show. A column no attack fills is left out.
	 */
	let { variant, level, name }: { variant: CreatureVariant; level?: LevelOutcome; name: string } =
		$props();
	type Row = CreatureAttack & { unknown?: boolean };
	/** The page's first render has no chosen level yet, so it shows the lowest one. */
	const shown = $derived(level ?? variant.levels?.rows[0]);
	const ordinary = { damage: null, notes: [], takesDamage: true, ignoresArmor: false };
	const rows = $derived<Row[]>([
		...(variant.ordinaryHit === 'none'
			? []
			: variant.ordinaryHit === 'touch'
				? [{ ...ordinary, name: 'Touch', reach: 'On contact' }]
				: [
						{
							...ordinary,
							name: 'Ordinary Hit',
							reach: 'Melee',
							unknown: variant.ordinaryHit === 'unknown'
						}
					]),
		...variant.attacks
	]);
	const damage = (row: Row) =>
		!row.takesDamage
			? (row.damage ?? '')
			: !row.unknown && shown?.damage != null
				? `${formatNumber(shown.damage)} at level ${formatNumber(shown.level)}`
				: 'Unknown';
	const notes = (row: Row) =>
		row.ignoresArmor ? [...row.notes, 'Armor does not reduce it'] : row.notes;
	const columns = $derived(
		[
			{ label: 'Damage', value: damage, numeric: true },
			{ label: 'Range', value: (row: Row) => row.reach ?? '', numeric: false }
		].filter((column) => rows.some((row) => column.value(row)))
	);
	const none = (value: string) => value || 'None';
	const growing = $derived(
		new Set(variant.levels?.rows.map((row) => row.damage)).size > 1
			? rows.filter((row) => row.takesDamage && !row.unknown)
			: []
	);
	const fixed = $derived(rows.every((row) => !row.takesDamage));
	const line = $derived(
		rows.some(damage)
			? [
					rows.every((row) => row.ignoresArmor)
						? 'The health each attack takes.'
						: 'Damage before your armor reduces it.',
					growing.length === 1 && rows.length > 1
						? `Only its ${growing[0].name.toLowerCase()} grows with its level.`
						: fixed && 'It is the same at every level.'
				]
					.filter(Boolean)
					.join(' ')
			: undefined
	);
</script>

{#if rows.length}<Section id="attacks" title="Attacks" count={rows.length} {line}>
		<RelationTable
			items={rows}
			label="Attacks of {name}"
			headings={['Attack', ...columns.map(({ label }) => label)]}
			numeric={columns.map(({ numeric }) => numeric)}
			collapse={false}
		>
			{#snippet row(attack, index)}<tr>
					<td>
						{attack.name}{#if notes(attack).length}<p class="source-places">
								<LinkedText text={notes(attack).join('. ') + '.'} />
							</p>{/if}
					</td>{#each columns as column (column.label)}<td
							class="value"
							class:numeric={column.numeric}
						>
							{#if attack.unknown && column.label === 'Damage'}<Hint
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
