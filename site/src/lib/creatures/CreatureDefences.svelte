<script lang="ts">
	import { page } from '$app/state';
	import { formatPercent } from '#lib/format.js';
	import type { CreaturePortraitSet, CreatureVariant, EntityReference } from '#lib/site-data.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Hint from '#lib/ui/Hint.svelte';
	import LinkedText from '#lib/ui/LinkedText.svelte';
	import Section from '#lib/ui/Section.svelte';
	import { defenceFacts, disciplineTarget, type FightFact } from './fight.js';
	import FightGlyph from './FightGlyph.svelte';

	let { variant, portraits }: { variant: CreatureVariant; portraits: CreaturePortraitSet[] } =
		$props();
	const facts = $derived(defenceFacts(variant, page.data.links ?? {}));
	const guard = $derived(facts.find(({ label }) => label === 'Guard'));
	const shield = $derived(
		guard ? variant.defences.own.find(({ label }) => label === 'Shield') : undefined
	);
	const guardText = $derived(
		guard?.detail
			? [guard.detail, shield?.detail, shield && `${shield.value}.`].filter(Boolean).join(' ')
			: undefined
	);
	const crit = $derived(facts.find(({ label }) => label === 'Crit spots'));
	const magic = $derived(facts.find(({ label }) => label === 'Resists or weak to'));
	const reactions = [
		{ fact: 'Blocks your swings', label: 'Block' },
		{ fact: 'Staggered by a hit', label: 'Stagger' },
		{ fact: 'Knocked down', label: 'Knockdown' },
		{ fact: 'Parry disarms it', label: 'Disarmed by a Parry' },
		{ fact: 'Can be dismembered', label: 'Dismember' },
		{ fact: 'Can be executed', label: 'Execute' }
	] as const;
	const regionNames = [
		['head', 'Head'],
		['torso', 'Body'],
		['arms', 'Arms'],
		['legs', 'Legs']
	] as const;
	const regions = $derived.by(() => {
		const hashes = variant.portraitHashes;
		const images = portraits
			.flatMap(({ images }) => images)
			.filter(({ hash }) => !hashes?.length || hashes.includes(hash));
		return regionNames
			.filter(
				([region]) =>
					variant.defences.critSockets === 'human' ||
					images.some(({ critSpots }) => critSpots[region].length)
			)
			.map(([, label]) => label);
	});
	const armorRule =
		'Each hit comes off armor while any is left, the hit that breaks it too, and only then off health.';
	const matchups = $derived([
		{ label: 'Resists', names: variant.defences.resists ?? [] },
		{ label: 'Weak to', names: variant.defences.weaknesses ?? [] }
	]);

	function verdict(label: string, fact?: FightFact): { mark: string; condition?: string } {
		if (!fact) return { mark: 'Unknown' };
		const { value } = fact;
		if (value === 'No' || value === 'Never') return { mark: 'No' };
		if (value === 'By every knockdown move') return { mark: 'Yes', condition: `${value}.` };
		if (value === 'Yes' || value === 'Always' || fact.moves) return { mark: 'Yes' };
		const chance = /^([\d.,]+%)/.exec(value)?.[1];
		if (chance) {
			const conditional = value.slice(chance.length).replace(/^, /, '');
			return { mark: chance, condition: conditional ? conditional + '.' : undefined };
		}
		if (label === 'Disarmed by a Parry' && variant.defences.disarmChance !== null) {
			return {
				mark: `≈${formatPercent((Math.min(100, variant.defences.disarmChance) + 1) / 101)}`
			};
		}
		if (value === 'Not by any knockdown move') return { mark: 'No', condition: `${value}.` };
		return {
			mark: 'Yes',
			condition:
				value.replace(/^Always, /, '').replace(/^./, (letter) => letter.toUpperCase()) + '.'
		};
	}

	function discipline(name: string): EntityReference | undefined {
		return page.data.links?.[disciplineTarget(name)];
	}
</script>

{#snippet names(list: EntityReference[])}
	{#each list as move, index (move.key ?? move.name)}{index
			? index === list.length - 1
				? ' and '
				: ', '
			: ''}<EntityLink entity={move} />{/each}
{/snippet}

{#snippet reaction({ label, fact: factLabel }: (typeof reactions)[number])}
	{@const fact = facts.find(({ label }) => label === factLabel)}
	{@const { mark, condition } = verdict(label, fact)}
	<div class="reaction">
		<dt class="field-label">
			<FightGlyph kind={label} />
			{label}
		</dt>
		<dd class="value">{mark}</dd>
		{#if condition}<dd class="muted"><LinkedText text={condition} /></dd>{/if}
		{#if fact?.detail}<dd class="muted"><LinkedText text={fact.detail} /></dd>{/if}
		{#if fact?.moves}<dd class="muted">
				{@render names(fact.moves.by)}
				{fact.moves.by.length === 1 ? 'knocks' : 'knock'} it down,
				{@render names(fact.moves.notBy)}
				{fact.moves.notBy.length === 1 ? 'does' : 'do'} not.
			</dd>{/if}
	</div>
{/snippet}

<Section id="defences" title="Defences">
	<div class="panels">
		<section class="surface armor" aria-labelledby="bestiary-armor">
			<h3 id="bestiary-armor">
				<FightGlyph kind={guard ? 'Guard' : 'Armor'} />
				<span data-link-label>Armor and Guard</span>
			</h3>
			{#if guardText}
				<p class="muted"><LinkedText text={guardText} /></p>
			{:else if variant.armor}
				<p class="muted">{armorRule}</p>
			{:else if variant.armor === 0}
				<p class="value" data-link-label>No Armor or Guard</p>
			{:else}
				<p class="value">Unknown</p>
			{/if}
			{#each variant.defences.own.filter((own) => own !== shield) as own (own.label)}
				<div class="rule">
					<p class="field-label"><FightGlyph kind={own.label} />{own.label}</p>
					<p class="value"><LinkedText text={own.value} /></p>
					{#if own.detail}<p class="muted"><LinkedText text={own.detail} /></p>{/if}
				</div>
			{/each}
		</section>

		<section class="surface reactions" aria-labelledby="bestiary-reactions">
			<h3 id="bestiary-reactions">
				<FightGlyph kind="Combat Reactions" />
				Combat Reactions
			</h3>
			<dl>
				{#each reactions as entry (entry.label)}
					{@render reaction(entry)}
				{/each}
			</dl>
		</section>

		<section class="surface crit" aria-labelledby="bestiary-crit">
			<h3 id="bestiary-crit">
				<FightGlyph kind="Crit Spots" />
				Crit Spots
			</h3>
			{#if crit?.hint}
				<p class="value"><Hint text={crit.value} hint={crit.hint} id="bestiary-crit-hint" /></p>
			{:else if crit?.detail}
				<p class="muted">A crit spot can appear during a fight.</p>
				<ul class="chips" aria-label="Crit spot regions">
					{#each regions.length ? regions : [crit.value] as region (region)}
						<li class="value">{region}</li>
					{/each}
				</ul>
				<p class="muted"><LinkedText text={crit.detail} /></p>
			{:else}
				<p class="value">{crit?.value ?? 'Unknown'}</p>
			{/if}
		</section>

		<section class="surface magic" aria-labelledby="bestiary-magic">
			<h3 id="bestiary-magic">
				<FightGlyph kind="Magic" />
				Magic
			</h3>
			{#if !magic?.detail}<p class="value">
					{magic ? 'No resistances or weaknesses' : 'Unknown'}
				</p>{:else}
				<dl class="matchups">
					{#each matchups as { label, names } (label)}
						{#if names.length}<div>
								<dt class="field-label">{label}</dt>
								<dd class="schools value">
									{#each names as name (name)}
										{@const entity = discipline(name)}
										{#if entity}<EntityLink {entity} icon />{:else}<span>{name}</span>{/if}
									{/each}
								</dd>
							</div>{/if}
					{/each}
				</dl>
				<p class="muted">
					{#if matchups[0].names.length}It takes 25% of the usual damage from magic it resists.
					{/if}
					{#if matchups[1].names.length}It takes 125% of the usual damage from magic it is weak to.{/if}
				</p>
			{/if}
		</section>
	</div>
</Section>

<style>
	.panels {
		display: grid;
		grid-template-areas: 'armor reactions' 'crit reactions' 'magic reactions';
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--gap-block);
	}
	.panels > section {
		display: grid;
		align-content: start;
		gap: var(--gap-block);
	}
	.armor {
		grid-area: armor;
	}
	.reactions {
		grid-area: reactions;
		align-self: start;
	}
	.crit {
		grid-area: crit;
	}
	.magic {
		grid-area: magic;
	}
	h3,
	.rule .field-label {
		display: flex;
		align-items: center;
		gap: var(--gap-inline);
	}
	h3 :global(svg),
	.field-label :global(svg) {
		flex: none;
		color: var(--gold);
	}
	.value {
		font-size: var(--type-1);
		font-weight: var(--weight-strong);
		line-height: var(--leading-data);
	}
	.reaction,
	.rule {
		display: grid;
		gap: var(--gap-line) var(--gap-inline);
		border-top: var(--border-width) solid var(--border);
		padding-block: var(--inset-cell);
	}
	.reaction {
		grid-template-columns: var(--size-icon-inline) minmax(0, 1fr) auto;
		align-items: center;
	}
	.reaction dt {
		display: grid;
		grid-column: span 2;
		grid-template-columns: subgrid;
		align-items: center;
	}
	.reaction .value {
		text-align: end;
		font-variant-numeric: tabular-nums;
	}
	.reaction:last-child,
	.rule:last-child {
		padding-block-end: 0;
	}
	.reaction .muted {
		grid-column: 2 / -1;
	}
	.chips,
	.schools {
		display: flex;
		flex-wrap: wrap;
		gap: var(--gap-inline);
	}
	.chips {
		padding: 0;
		list-style: none;
		column-gap: var(--gap-block);
	}
	.matchups {
		display: grid;
		gap: var(--gap-inline);
	}
	.matchups > div {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: var(--gap-line) var(--gap-inline);
	}
	.muted {
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.crit {
		position: relative;
	}
	.crit :global(.hinted) {
		position: static;
	}
	.crit :global(.hint) {
		inset-inline-start: var(--inset);
		max-width: calc(100% - 2 * var(--inset));
	}
	@media (width < 40rem) {
		.panels {
			grid-template: 'armor' 'reactions' 'crit' 'magic' / minmax(0, 1fr);
		}
	}
</style>
