<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatNumber } from '#lib/format.js';
	import Section from '#lib/ui/Section.svelte';
	import ScalingChance from './ScalingChance.svelte';
	import { levelOutcomes, type LevelOutcome } from './fight.js';
	import type { CreatureLevels } from '#lib/site-data.js';

	/**
	 * A creature's figures at one level: the reader enters their own level, which picks the likeliest creature level,
	 * or steps the creature level to the one on its health bar.
	 */
	let {
		levels,
		scope,
		onlevel
	}: {
		levels: CreatureLevels;
		/** A line below the figures, such as which of the name's creatures they describe. */
		scope?: Snippet;
		/** Keeps the portrait and attacks in step with the creature level the reader chooses. */
		onlevel: (level: LevelOutcome, playerLevel?: number) => void;
	} = $props();
	let playerLevel = $state<number | undefined>(1);
	let chosenLevel = $state<number>();
	let invalidLevel = $state(false);
	const { outcomes, likeliest } = $derived(levelOutcomes(levels, playerLevel));
	const selected = $derived(outcomes.find((row) => row.level === chosenLevel) ?? likeliest[0]);
	const tied = $derived(likeliest.map(({ level }) => formatNumber(level)).join(' or '));
	const lowest = $derived(outcomes[0].level);
	const highest = $derived(outcomes.at(-1)!.level);
	const possible = $derived(outcomes.filter((row) => row.chance > 0));
	$effect(() => onlevel(selected, invalidLevel ? undefined : (playerLevel ?? 1)));
</script>

<Section id="stats" title="Combat Stats" class="combat-stats">
	<div class="surface picker">
		<div class="controls">
			<div class="control">
				<label class="field-label" for="stats-your-level">Your level</label>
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
				<label class="field-label" for="stats-creature-level">Creature level</label>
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
			{@render likelyLevel()}
		</div>
		{#if invalidLevel}
			<p class="muted detail" aria-live="polite">
				Enter a creature level from {formatNumber(lowest)} to {formatNumber(highest)}.
			</p>
		{:else}
			<dl class="results" aria-live="polite">
				<!-- The game adds a kill's experience to a whole-number total, so each kill gives it rounded. -->
				<div>
					<dt class="field-label">Experience</dt>
					<dd>{formatNumber(Math.round(selected.experience))} <small>per kill</small></dd>
				</div>
				<div>
					<dt class="field-label">Gold</dt>
					<dd>{formatNumber(selected.gold)} <small>per kill</small></dd>
				</div>
				<div>
					<dt class="field-label">Chance of this level</dt>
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

{#snippet likelyLevel()}
	{#if !invalidLevel}
		{#if chosenLevel === undefined}
			<p class="muted likely">
				{likeliest.length === 1 ? 'Most likely at your level' : `Most likely levels: ${tied}`}
			</p>
		{:else}
			<button type="button" onclick={() => (chosenLevel = undefined)}>Show Most Likely Level</button
			>
			{#if likeliest.length > 1}<p class="muted likely">Most likely levels: {tied}</p>{/if}
		{/if}
	{/if}
{/snippet}

<style>
	:global(.combat-stats) {
		grid-template-rows: auto minmax(0, 1fr);
	}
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
	.likely,
	.detail {
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.results {
		position: relative;
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr)) max-content;
		gap: var(--gap-line) var(--gap-inline);
		margin: 0;
		padding-block-start: var(--inset);
		border-top: var(--border-width) solid var(--border);
	}
	.results > div {
		display: grid;
		grid-template-rows: subgrid;
		grid-row: span 2;
		align-items: center;
	}
	.results dd {
		align-self: baseline;
	}
	.results :global(.hinted) {
		position: static;
	}
	.results :global(.hint) {
		max-width: min(100%, var(--size-tooltip));
	}
	dd {
		font-size: var(--type-1);
		font-weight: var(--weight-strong);
		line-height: var(--leading-data);
	}
	dd small {
		display: inline;
		white-space: nowrap;
		font-size: var(--type-meta);
		font-weight: var(--weight-regular);
		line-height: var(--leading-meta);
	}
	.detail {
		text-wrap: balance;
	}
	@container (width < 40rem) {
		.control {
			display: grid;
			grid-template-columns: calc(var(--size-relation-number) + var(--gap-block)) 1fr;
		}
	}
	@container (width < 24rem) {
		.results {
			grid-template-columns: repeat(2, minmax(min-content, 1fr)) max-content;
		}
		.results dt {
			align-self: start;
		}
	}
</style>
