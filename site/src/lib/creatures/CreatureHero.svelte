<script lang="ts">
	import { page } from '$app/state';
	import { pluralName } from '#lib/items/acquisition.js';
	import type { CreaturePage, CreatureVariant, EntityReference } from '#lib/site-data.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Hint from '#lib/ui/Hint.svelte';
	import CreatureStage from './CreatureStage.svelte';
	import CreatureVitals from './CreatureVitals.svelte';
	import SceneImage from '#lib/places/SceneImage.svelte';
	import DefenceCell from './DefenceCell.svelte';
	import FightGlyph from './FightGlyph.svelte';
	import { disciplineTarget, type LevelOutcome } from './fight.js';
	import LevelStrip from './LevelStrip.svelte';
	import { defenceRows, LevelPicker, type DefenceRow } from './hero.svelte.js';

	/**
	 * The top of a creature page: the creature on its picture's backing across the page, the
	 * picture in the middle with the game's badge and bars under it, every defence once as a tile on both sides, a
	 * label over its value and what qualifies the value under it, and the level controls with experience and gold
	 * along the foot. A creature's own defences stand in Behaviour.
	 */
	let {
		creature,
		variant,
		shared,
		onlevel
	}: {
		creature: CreaturePage;
		variant?: CreatureVariant;
		/** Whether creatures of this name differ, so the page says which ones it describes. */
		shared: boolean;
		onlevel: (level: LevelOutcome, playerLevel?: number) => void;
	} = $props();
	const picker = $derived(variant?.levels ? new LevelPicker(() => variant!.levels!) : null);
	$effect(() => {
		if (picker) onlevel(picker.selected, picker.invalid ? undefined : (picker.playerLevel ?? 1));
	});
	const rows = $derived(
		variant ? defenceRows(variant, creature.portraits ?? [], page.data.links ?? {}) : []
	);
	/**
	 * A place the creature lives in that has an eye-level photo, which it stands in front of. Its name picks among
	 * them, because the first by name would put most creatures in the same few places.
	 */
	const scenes = $derived(
		(variant?.places ?? creature.places).filter(
			({ slug }) => slug && page.data.sceneSlugs?.grounds?.includes(slug)
		)
	);
	const scene = $derived(
		scenes[
			[...creature.slug].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % scenes.length
		]
	);
	const links = $derived<Record<string, EntityReference | undefined>>(page.data.links ?? {});

	/** One fact of the hero: a pictogram, its label, a short value and what qualifies it. */
	interface Fact {
		kind: string;
		label: string;
		value: string;
		quiet?: boolean;
		hint?: string;
		schools?: string[];
		row: DefenceRow;
		/** Whether the value already says what the note would. */
		complete?: boolean;
	}
	const fact = (row: DefenceRow, kind = row.label): Fact => {
		// A creature that only a leg crit knocks down says so in its value, which would mislead as "Yes".
		const legCrit = row.label === 'Knockdown' && row.note === 'Only by a leg crit.';
		return {
			kind,
			label: row.label,
			value: legCrit ? 'Leg crit' : row.value,
			quiet: row.quiet,
			hint: row.valueHint,
			schools: row.schools,
			row,
			complete: legCrit
		};
	};
	const glance = $derived.by((): Fact[][] => {
		if (!variant) return [];
		const all = (...labels: string[]) =>
			labels.flatMap((label) => rows.filter((row) => row.label === label).map((row) => fact(row)));
		const magic = (label: string) =>
			rows.filter((row) => row.label === label).map((row) => fact(row, 'Magic'));
		const start = all('Block', 'Stagger', 'Knockdown', 'Disarmed by a Parry');
		const end = [
			...all('Crit Spots', 'Dismember', 'Execute'),
			...magic('Resists'),
			...magic('Weak to'),
			...magic('Magic')
		];
		return [start, end];
	});
</script>

<div class="top">
	<header class="page-heading">
		<h1 data-game>{creature.name}</h1>
		{#if creature.unconfirmed}<p class="muted">
				No creature of this kind is placed anywhere in the world, so what it drops is not confirmed.
			</p>{/if}
		<nav aria-label="Creature page sections">
			<a href="#where">Where to Find It</a>
			{#if creature.drops.length}<a href="#drops">
					{creature.drops.every(({ odds }) => odds?.event === 'pickpocket')
						? 'Pickpocket'
						: 'Drops'}
				</a>{/if}
		</nav>
	</header>
	<section class="hero" class:lone={!variant} aria-label="{creature.name} at a Glance">
		{#if scene}<div class="scene" aria-hidden="true">
				<SceneImage kind="grounds" slug={scene.slug} />
			</div>{/if}
		<div class="figure">
			<CreatureStage
				name={creature.name}
				sets={creature.portraits ?? []}
				hashes={variant?.portraitHashes}
			/>
			{#if picker}
				<div class="plaque">
					<CreatureVitals
						level={picker.selected}
						playerLevel={picker.invalid ? picker.selected.level : (picker.playerLevel ?? 1)}
						armor={variant?.armor ?? null}
						guard={variant?.guard ?? null}
					/>
				</div>
			{/if}
		</div>
		{#each glance as lane, side (side)}
			<dl
				class={['lane', side ? 'end' : 'start']}
				style:--rows={Math.max(...glance.map(({ length }) => length))}
			>
				{#each lane as fact, index (fact.label)}
					{@const school =
						fact.schools?.length === 1 ? links[disciplineTarget(fact.schools[0])] : undefined}
					<div class:quiet={fact.quiet} class:long={fact.value.length > 20}>
						<span class="tile">
							{#if school?.icon}<img
									src="/icons/{school.icon}-48.webp"
									alt=""
									width="24"
									height="24"
									loading="lazy"
								/>
							{:else}<FightGlyph kind={fact.kind} />{/if}
						</span>
						<dt><DefenceCell row={fact.row} part="label" id="glance-{side}-{index}" /></dt>
						<dd>
							{#if fact.schools}
								<!-- The pictogram stands for magic, so a discipline shows its name alone. -->
								{#each fact.schools as name, at (name)}{at ? ', ' : ''}{@const entity =
										links[disciplineTarget(name)]}{#if entity}<EntityLink
											{entity}
										/>{:else}{name}{/if}{/each}
							{:else if fact.hint}<Hint
									text={fact.value}
									hint={fact.hint}
									id="glance-{side}-{index}-value"
								/>{:else}{fact.value}{/if}
						</dd>
						{#if !fact.complete && (fact.row.note || fact.row.moves)}<dd class="note">
								<DefenceCell row={fact.row} part="note" id="glance-{side}-{index}" />
							</dd>{/if}
					</div>
				{/each}
			</dl>
		{/each}
		{#if picker}
			<div class="foot">
				<LevelStrip {picker} />
				{#if shared}<p class="muted scope">
						Some {pluralName(creature.name)} hit and take hits differently. These figures are for the
						ones in the most places.
					</p>{/if}
			</div>
		{/if}
	</section>
</div>

<style>
	.top {
		display: grid;
		gap: var(--gap-groups);
		margin-block-end: var(--gap-section);
	}
	nav {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-line) var(--gap-block);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	/* The picture's backing runs across the frame, behind the picture and the facts beside it. */
	.hero {
		display: grid;
		grid-template-columns:
			minmax(0, 1fr) minmax(var(--size-card-narrow), min(var(--size-filter-sheet), 30%))
			minmax(0, 1fr);
		grid-template-areas: 'start figure end' 'foot foot foot';
		position: relative;
		isolation: isolate;
		overflow: hidden;
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-2);
		background: var(--surface-portrait);
	}
	/* A place the creature lives in stands behind it, and the plain backing shows where no photograph exists. */
	.scene {
		position: absolute;
		inset: 0;
		z-index: var(--layer-backdrop);
	}
	.scene::after {
		content: '';
		position: absolute;
		inset: 0;
		background: var(--scene-shade);
	}
	.scene :global(img) {
		height: 100%;
		aspect-ratio: auto;
		filter: var(--scene-focus);
		scale: var(--scene-overscan);
	}
	.scene + .figure :global(.subject) {
		position: relative;
		isolation: isolate;
	}
	.scene + .figure :global(.subject img) {
		filter: var(--figure-lift);
	}
	.scene + .figure :global(.subject::before) {
		content: '';
		position: absolute;
		z-index: var(--layer-shade);
		inset: var(--position-figure-ground);
		height: var(--size-figure-ground);
		border-radius: var(--radius-round);
		background: var(--figure-ground);
	}
	/* A creature without combat facts shows its picture alone. */
	.hero.lone {
		grid-template-columns: minmax(0, var(--size-filter-sheet));
		grid-template-areas: 'figure';
		justify-content: center;
	}
	.figure {
		display: grid;
		grid-area: figure;
		grid-template-rows: minmax(0, 1fr);
		grid-auto-rows: auto;
		padding-block-start: var(--inset-loose);
	}
	/* The game's badge and bars stand under the picture as a plaque of their own. */
	.plaque {
		padding: 0 var(--inset-loose) var(--inset);
	}
	.plaque :global(.encounter-vitals) {
		border: var(--border-width) solid var(--border-control);
		border-radius: var(--radius-1);
	}
	.foot {
		grid-area: foot;
		background: var(--surface-panel);
	}
	.scope {
		padding: 0 var(--inset-loose) var(--inset);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	/* The facts on each side share the picture's height and stand on the same rows, so a side with one fact less
	   leaves its last row open. Each is a pictogram on a dark tile, its label, its value under the label, and what
	   qualifies the value under that. */
	.lane {
		display: grid;
		grid-template-rows: repeat(var(--rows), minmax(0, 1fr));
		align-items: center;
		gap: var(--gap-block);
		min-width: 0;
		padding: var(--inset-loose);
	}
	.start {
		grid-area: start;
	}
	.end {
		grid-area: end;
	}
	.lane > div {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr);
		grid-template-areas: 'tile label' 'tile value' 'tile note';
		align-items: center;
		column-gap: var(--gap-block);
	}
	.tile {
		display: grid;
		grid-area: tile;
		width: var(--size-control-large);
		aspect-ratio: 1;
		place-items: center;
		border: var(--border-width) solid var(--slot-edge);
		border-radius: var(--radius-1);
		background: var(--surface-veil);
		color: var(--gold);
	}
	.tile img,
	.tile :global(svg) {
		width: var(--size-icon-row);
		height: var(--size-icon-row);
		object-fit: contain;
	}
	.lane dt {
		grid-area: label;
		align-self: end;
		color: var(--text-soft);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
		text-wrap: balance;
	}
	.lane dd {
		grid-area: value;
		align-self: start;
		font-size: var(--type-2);
		font-weight: var(--weight-strong);
		font-variant-numeric: tabular-nums;
		line-height: var(--leading-title);
		text-wrap: balance;
	}
	.lane dd.note {
		grid-area: note;
		color: var(--text-soft);
		font-size: var(--type-meta);
		font-weight: var(--weight-regular);
		line-height: var(--leading-meta);
	}
	.lane .quiet dd,
	.lane .long dd {
		font-weight: var(--weight-regular);
	}
	.lane .quiet dd {
		color: var(--text-soft);
	}
	.lane .long dd:not(.note) {
		font-size: var(--type-1);
		line-height: var(--leading-snug);
	}
	.lane .quiet .tile {
		color: var(--text-muted);
	}
	.lane :global(a) {
		color: inherit;
	}
	/* The second lane mirrors the first, so both keep their pictograms outward. */
	.end > div {
		grid-template-columns: minmax(0, 1fr) auto;
		grid-template-areas: 'label tile' 'value tile' 'note tile';
		text-align: end;
	}

	.note {
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
		text-wrap: pretty;
	}

	/* Below desktop width the picture heads the frame and the facts stand under it in one column, so a note has
	   the frame's width and the facts read as one list. */
	@media (width < 64rem) {
		.hero:has(> .scene) {
			background: var(--surface-panel);
		}
		/* The photo covers the figure alone, because the whole tall frame would show only a blurred strip of it. */
		.scene {
			position: relative;
			inset: auto;
			grid-area: figure;
			overflow: hidden;
		}
		.scene :global(img) {
			position: absolute;
			inset: 0;
		}
		.scene::after {
			background: var(--scene-shade-stacked);
		}
		.hero {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			grid-template-areas: 'figure figure' 'start end' 'foot foot';
		}
		.end > div {
			grid-template-columns: auto minmax(0, 1fr);
			grid-template-areas: 'tile label' 'tile value' 'tile note';
			text-align: start;
		}
	}
	@media (width < 40rem) {
		.hero {
			grid-template-columns: minmax(0, 1fr);
			grid-template-areas: 'figure' 'start' 'end' 'foot';
		}
		.lane {
			grid-template-rows: none;
			padding: var(--inset);
		}
		.plaque,
		.scope {
			padding-inline: var(--inset);
		}
		.start {
			padding-block-end: 0;
		}
		.lane > div {
			column-gap: var(--gap-inline);
		}
		.tile {
			width: var(--size-icon-list);
		}
		.tile img,
		.tile :global(svg) {
			width: var(--size-icon-inline);
			height: var(--size-icon-inline);
		}
		.lane dd:not(.note) {
			font-size: var(--type-1);
		}
	}
</style>
