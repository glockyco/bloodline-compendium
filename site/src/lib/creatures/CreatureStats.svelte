<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatNumber } from '#lib/format.js';
	import Section from '#lib/ui/Section.svelte';
	import Hint from '#lib/ui/Hint.svelte';
	import ScalingChance from './ScalingChance.svelte';
	import { levelOutcomes, type LevelOutcome } from './fight.js';
	import type { CreatureLevels } from '#lib/site-data.js';

	/**
	 * A creature's figures at one level: the reader enters their own level, which picks the likeliest creature level,
	 * or steps the creature level to the one on its health bar.
	 */
	let {
		levels,
		armor,
		guard,
		scope,
		onlevel
	}: {
		levels: CreatureLevels;
		/** Its armor, or null for a shield user, whose guard stands in its place. */
		armor: number | null;
		/** The stamina a shield user's guard holds, which its health bar shows in place of armor. */
		guard: number | null;
		/** A line below the figures, such as which of the name's creatures they describe. */
		scope?: Snippet;
		/** Called with the chosen level's row, which other sections read so every figure on the page is for one level. */
		onlevel?: (level: LevelOutcome) => void;
	} = $props();
	const armorHint = $derived(
		guard !== null
			? 'Blows on its shield drain the guard, which refills over time.'
			: armor
				? 'Each hit comes off armor while any is left, the hit that breaks it too, and only then off health.'
				: undefined
	);
	let playerLevel = $state<number | undefined>(1);
	let chosenLevel = $state<number>();
	let invalidLevel = $state(false);
	const { outcomes, likeliest } = $derived(levelOutcomes(levels, playerLevel));
	const selected = $derived(outcomes.find((row) => row.level === chosenLevel) ?? likeliest[0]);
	const tied = $derived(likeliest.map(({ level }) => formatNumber(level)).join(' or '));
	const lowest = $derived(outcomes[0].level);
	const highest = $derived(outcomes.at(-1)!.level);
	const possible = $derived(outcomes.filter((row) => row.chance > 0));
	$effect(() => {
		onlevel?.(selected);
	});
</script>

<Section id="stats" title="Combat Stats">
	<div class="surface picker">
		<div class="controls">
			<div class="control">
				<label for="stats-your-level">Your level</label>
				<input
					id="stats-your-level"
					type="number"
					min="1"
					step="1"
					placeholder="1"
					value={playerLevel ?? ''}
					oninput={(event) => {
						const value = event.currentTarget.valueAsNumber;
						playerLevel = Number.isNaN(value) ? undefined : Math.max(1, Math.trunc(value));
						event.currentTarget.value = playerLevel?.toString() ?? '';
					}}
					onblur={() => {
						playerLevel ??= 1;
					}}
				/>
			</div>
			<div class="control">
				<label for="stats-creature-level">Creature level</label>
				<div class="stepper">
					<button
						type="button"
						aria-label="Previous Creature Level"
						disabled={selected.level === lowest}
						onclick={() => (chosenLevel = selected.level - 1)}>-</button
					>
					<input
						id="stats-creature-level"
						type="number"
						inputmode="numeric"
						min={lowest}
						max={highest}
						step="1"
						aria-invalid={invalidLevel}
						value={selected.level}
						oninput={(event) => {
							const value = event.currentTarget.valueAsNumber;
							invalidLevel = !Number.isInteger(value) || value < lowest || value > highest;
							if (!invalidLevel) chosenLevel = value;
						}}
						onblur={(event) => {
							invalidLevel = false;
							event.currentTarget.value = selected.level.toString();
						}}
						onkeydown={(event) => {
							if (event.key === 'Enter') event.currentTarget.blur();
						}}
					/>
					<button
						type="button"
						aria-label="Next Creature Level"
						disabled={selected.level === highest}
						onclick={() => (chosenLevel = selected.level + 1)}>+</button
					>
				</div>
			</div>
			{#if !invalidLevel}
				{#if chosenLevel === undefined}
					<p class="muted likely">
						{likeliest.length === 1 ? 'Most likely at your level' : `Most likely levels: ${tied}`}
					</p>
				{:else}
					<button type="button" onclick={() => (chosenLevel = undefined)}
						>Show Most Likely Level</button
					>
					{#if likeliest.length > 1}<p class="muted likely">Most likely levels: {tied}</p>{/if}
				{/if}
			{/if}
		</div>
		{#if invalidLevel}
			<p class="muted detail" aria-live="polite">
				Enter a creature level from {formatNumber(lowest)} to {formatNumber(highest)}.
			</p>
		{:else}
			<dl class="results" aria-live="polite">
				<div>
					<dt>Max health</dt>
					<dd>{formatNumber(selected.health)}</dd>
				</div>
				<div>
					<dt>{guard === null ? 'Armor' : 'Guard'}</dt>
					<dd>
						{#if armorHint}<Hint
								text={formatNumber(guard ?? armor ?? 0)}
								hint={armorHint}
								id="scaling-armor"
							/>{:else}{formatNumber(armor ?? 0)}{/if}
					</dd>
				</div>
				<!-- The game adds a kill's experience to a whole-number total, so each kill gives it rounded. -->
				<div>
					<dt>Experience</dt>
					<dd>{formatNumber(Math.round(selected.experience))} <small>per kill</small></dd>
				</div>
				<div>
					<dt>Gold</dt>
					<dd>{formatNumber(selected.gold)} <small>per kill</small></dd>
				</div>
				<div>
					<dt>Chance of this level</dt>
					<dd>
						<ScalingChance level={selected.level} chance={selected.chance} id="scaling-selected" />
					</dd>
				</div>
			</dl>
			<p class="muted detail">
				{#if possible.length === 1}
					At your level, it spawns at level {formatNumber(possible[0].level)}.
				{:else}
					At your level, it can spawn at levels {formatNumber(possible[0].level)} to {formatNumber(
						possible.at(-1)!.level
					)}.
				{/if}
			</p>
		{/if}
		{@render scope?.()}
	</div>
</Section>

<style>
	.picker {
		container-type: inline-size;
		display: grid;
		gap: var(--gap-block);
	}
	.controls {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--gap-inline) var(--gap-groups);
	}
	.control {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
	}
	#stats-your-level {
		width: var(--size-relation-number);
	}
	.stepper {
		display: flex;
	}
	.stepper button {
		width: var(--size-control);
		padding: 0;
	}
	.stepper button:first-child {
		border-start-end-radius: 0;
		border-end-end-radius: 0;
	}
	.stepper button:last-child {
		border-start-start-radius: 0;
		border-end-start-radius: 0;
	}
	.stepper button:disabled {
		color: var(--text-muted);
		cursor: default;
	}
	.stepper input {
		width: var(--size-level-badge);
		border-inline: 0;
		border-radius: 0;
		text-align: center;
		appearance: textfield;
	}
	.stepper input::-webkit-inner-spin-button,
	.stepper input::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}
	.stepper :focus-visible {
		position: relative;
		z-index: var(--layer-table-heading);
	}
	.likely {
		margin: 0;
		font-size: var(--type-meta);
	}
	.results {
		position: relative;
		display: grid;
		grid-template-columns: repeat(5, minmax(0, 1fr));
		gap: var(--gap-inline);
		margin: 0;
		padding-block: var(--inset) 0;
		border-top: var(--border-width) solid var(--border);
	}
	.results :global(.hinted) {
		position: static;
	}
	.results :global(.hint) {
		max-width: min(100%, var(--size-tooltip));
	}
	dt {
		color: var(--text-muted);
		font-size: var(--type-meta);
	}
	dd {
		margin: 0;
		font-size: var(--type-2);
		font-weight: var(--weight-strong);
	}
	dd small {
		display: inline;
		white-space: nowrap;
		font-size: var(--type-meta);
		font-weight: var(--weight-regular);
	}
	.detail {
		font-size: var(--type-meta);
		margin: 0;
		text-wrap: balance;
	}
	/* Five results stay on one line, or two to a line with the chance alone across the last. */
	@container (width < 40rem) {
		.results {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			row-gap: var(--gap-block);
		}
		.results > :last-child {
			grid-column: 1 / -1;
		}
		.control {
			display: grid;
			grid-template-columns: calc(var(--size-relation-number) + var(--gap-block)) 1fr;
		}
	}
</style>
