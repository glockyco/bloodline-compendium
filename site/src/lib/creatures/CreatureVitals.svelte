<script lang="ts">
	import { formatNumber } from '#lib/format.js';
	import FightGlyph from './FightGlyph.svelte';
	import type { LevelOutcome } from './fight.js';

	let {
		level,
		playerLevel,
		armor,
		guard,
		compact = false
	}: {
		level: Pick<LevelOutcome, 'level' | 'health'>;
		playerLevel: number;
		armor: number | null;
		guard: number | null;
		compact?: boolean;
	} = $props();
	const levelGap = $derived(level.level - playerLevel);
	const levelText = $derived(formatNumber(level.level));
	const protection = $derived(guard ?? armor ?? 0);
	const protectionLabel = $derived(guard === null ? 'Armor' : 'Guard');
</script>

<div class="encounter-vitals" class:compact aria-live={compact ? undefined : 'polite'}>
	<div class="badge" class:danger={levelGap >= 3} class:wide={level.level >= 100}>
		<span aria-hidden="true">{levelText}</span>
		<span class="sr-only">Creature level {levelText}</span>
	</div>
	<dl class="bars">
		<div class="bar health">
			<dt>
				<FightGlyph kind="Max health" size="1em" /> <span class:sr-only={compact}>Max health</span>
			</dt>
			<dd>{formatNumber(level.health)}</dd>
		</div>
		{#if protection > 0}
			<div class="bar protection">
				<dt>
					<FightGlyph kind={protectionLabel} size="1em" />
					<span class:sr-only={compact} data-link-label>{protectionLabel}</span>
				</dt>
				<dd>{formatNumber(protection)}</dd>
			</div>
		{/if}
	</dl>
</div>

<style>
	.encounter-vitals {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		align-items: center;
		gap: var(--gap-inline);
		padding: var(--inset);
		border-top: var(--border-width) solid var(--border-control);
		background: var(--surface-raised);
	}
	.compact {
		gap: var(--gap-line);
		padding: var(--inset-cell) var(--inset-line);
	}
	.compact:has(.badge.wide) {
		padding-block: var(--inset-line);
	}
	.compact .badge {
		width: var(--size-icon-inline);
		font-size: var(--type-meta);
	}
	.compact .badge.wide {
		width: calc(var(--size-icon-inline) + 2 * var(--inset-line));
	}
	.compact .bar {
		min-height: 0;
		padding-inline: var(--inset-line);
	}
	.compact .bar {
		gap: 0;
	}
	.compact .bar dd {
		font-size: var(--type-meta);
		overflow-wrap: normal;
	}
	.badge {
		display: grid;
		width: var(--size-icon-version);
		aspect-ratio: 1;
		place-content: center;
		border: var(--marker-width) solid var(--tooltip-frame);
		border-radius: var(--radius-round);
		background: var(--surface);
		box-shadow: inset 0 0 0 var(--border-width) var(--tooltip-ribbon);
		color: var(--tooltip-ribbon);
		font-family: var(--font-game);
		font-size: var(--type-2);
		font-weight: var(--weight-strong);
		line-height: var(--leading-display);
	}
	.badge.danger {
		color: var(--brand-hover);
	}
	.bars {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: var(--gap-line);
	}
	.bar {
		display: grid;
		grid-template-columns: minmax(min-content, 1fr) minmax(0, max-content);
		align-items: center;
		gap: var(--gap-line);
		min-height: var(--size-icon-row);
		padding-inline: var(--inset-cell);
		border: var(--border-width) solid var(--tooltip-frame);
		border-radius: var(--radius-1);
		line-height: var(--leading-meta);
	}
	.bar dt {
		display: flex;
		align-items: center;
		gap: var(--gap-line);
		font-size: var(--type-meta);
	}
	.bar dt :global(svg) {
		flex: none;
	}
	.bar dd {
		font-size: var(--type-1);
		font-weight: var(--weight-strong);
		font-variant-numeric: tabular-nums;
		overflow-wrap: anywhere;
		text-align: end;
	}
	.health {
		background: var(--brand);
		color: var(--text-on-brand);
	}
	.protection {
		background: var(--tooltip-ribbon);
		color: var(--tooltip-ink);
	}
</style>
