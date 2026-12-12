<script lang="ts">
	import { formatNumber } from '#lib/format.js';
	import ScalingChance from './ScalingChance.svelte';
	import type { LevelPicker } from './hero.svelte.js';

	/** The level controls and the rewards of the chosen level as one line along the foot of the creature hero. */
	let { picker }: { picker: LevelPicker } = $props();
	const level = $derived(picker.selected);
</script>

<div class="strip">
	<div class="field">
		<label class="field-label" for="your-level">Your level</label>
		<input
			id="your-level"
			type="number"
			min="1"
			step="1"
			placeholder="1"
			value={picker.playerLevel ?? ''}
			oninput={(event) => {
				const value = event.currentTarget.valueAsNumber;
				picker.playerLevel = Number.isNaN(value) ? undefined : Math.max(1, Math.trunc(value));
				event.currentTarget.value = picker.playerLevel?.toString() ?? '';
			}}
			onblur={() => {
				picker.playerLevel ??= 1;
			}}
		/>
	</div>
	<div class="field">
		<label class="field-label" for="creature-level">Creature level</label>
		<div class="stepper">
			<button
				type="button"
				aria-label="Previous Creature Level"
				disabled={level.level === picker.lowest}
				onclick={() => (picker.chosenLevel = level.level - 1)}
			>
				-
			</button>
			<input
				id="creature-level"
				type="number"
				inputmode="numeric"
				min={picker.lowest}
				max={picker.highest}
				step="1"
				aria-invalid={picker.invalid}
				value={level.level}
				oninput={(event) => {
					const value = event.currentTarget.valueAsNumber;
					picker.invalid =
						!Number.isInteger(value) || value < picker.lowest || value > picker.highest;
					if (!picker.invalid) picker.chosenLevel = value;
				}}
				onblur={(event) => {
					picker.invalid = false;
					event.currentTarget.value = level.level.toString();
				}}
				onkeydown={(event) => {
					if (event.key === 'Enter') event.currentTarget.blur();
				}}
			/>
			<button
				type="button"
				aria-label="Next Creature Level"
				disabled={level.level === picker.highest}
				onclick={() => (picker.chosenLevel = level.level + 1)}
			>
				+
			</button>
		</div>
	</div>
	<p class="muted note" aria-live="polite">
		{#if picker.invalid}
			Enter a creature level from {formatNumber(picker.lowest)} to {formatNumber(picker.highest)}.
		{:else}
			{picker.spawnLine}
			{#if picker.possible.length > 1 && !picker.likeliest.includes(level)}
				<br /><button type="button" class="reset" onclick={() => (picker.chosenLevel = undefined)}>
					Show Most Likely Level
				</button>
			{/if}
		{/if}
	</p>
	<dl class="figures" aria-live="polite">
		<div>
			<dt class="field-label">Experience</dt>
			<dd>{formatNumber(Math.round(level.experience))} <small>per kill</small></dd>
		</div>
		<div>
			<dt class="field-label">Gold</dt>
			<dd>{formatNumber(level.gold)} <small>per kill</small></dd>
		</div>
		{#if picker.possible.length > 1 || level.chance < 1}
			<div>
				<dt class="field-label">Chance of this level</dt>
				<dd><ScalingChance level={level.level} chance={level.chance} id="scaling-selected" /></dd>
			</div>
		{/if}
	</dl>
</div>

<style>
	.strip {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--gap-block) var(--gap-groups);
		padding: var(--inset) var(--inset-loose);
		border-top: var(--border-width) solid var(--border);
	}
	.field {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
	}
	button,
	input {
		min-height: var(--size-control-compact);
		padding-block: 0;
		background: var(--surface);
	}
	#your-level {
		width: var(--size-level-badge);
		text-align: center;
	}
	.stepper {
		display: flex;
	}
	.stepper button {
		width: var(--size-control-compact);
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
		width: var(--size-icon-version);
		padding-inline: 0;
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
	.note {
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	/* The way back to the likeliest level reads as a link, not as a third control. */
	.reset {
		min-height: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--accent);
		font-size: var(--type-meta);
		text-decoration: underline;
		text-underline-offset: var(--underline-offset);
	}
	/* The rewards close the line at its end, each under its label. */
	.figures {
		display: flex;
		gap: var(--gap-groups);
		margin-inline-start: auto;
	}
	.figures > div {
		display: grid;
		gap: var(--gap-line);
	}
	.figures dd {
		font-weight: var(--weight-strong);
		font-variant-numeric: tabular-nums;
		line-height: var(--leading-data);
	}
	.figures small {
		display: inline;
		font-size: var(--type-meta);
		font-weight: var(--weight-regular);
	}
	/* Where the rewards do not fit beside the controls, they take a line of their own from its start. */
	@media (width < 64rem) {
		.figures {
			flex: 1 1 100%;
			margin-inline-start: 0;
		}
	}
	@media (width < 40rem) {
		.strip {
			padding-inline: var(--inset);
		}
		.field {
			flex: 1 1 100%;
			justify-content: space-between;
		}
		.figures {
			flex: 1 1 100%;
			justify-content: space-between;
			margin-inline-start: 0;
		}
	}
</style>
