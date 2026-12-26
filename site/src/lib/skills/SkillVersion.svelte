<script lang="ts">
	import OpenPage from '../entity/OpenPage.svelte';
	import Section from '../ui/Section.svelte';
	import SourceSections from '../entity/SourceSections.svelte';
	import UnconfirmedSources from '../entity/UnconfirmedSources.svelte';
	import BugsSection from '../entity/BugsSection.svelte';
	import HarvestSection from '../entity/HarvestSection.svelte';
	import { skillStatus } from './describe.js';
	import { skillRowAnchor } from './anchors.js';
	import EntityLink from '../ui/EntityLink.svelte';
	import { formatNumber } from '../format.js';
	import type { SkillPage } from '../site-data.js';
	/** One version of a skill page: how to learn it and what raises its damage. */
	let { skill, idPrefix = '' }: { skill: SkillPage; idPrefix?: string } = $props();
	const status = $derived(skillStatus(skill));
	// A tree source links the skill's own row on its discipline page, not the top of the page.
	const sources = $derived(
		skill.sources.map((source) =>
			source.kind === 'skillTree' && source.entity
				? { ...source, entity: { ...source.entity, fragment: skillRowAnchor(skill.slug) } }
				: source
		)
	);
	// The damage passives' bonuses add up, so the most they give together is the sum of every rank.
	const scaling = $derived(skill.damageScaling);
	const mostBonus = $derived(
		scaling ? scaling.passives.reduce((sum, entry) => sum + entry.perRank * entry.ranks, 0) : 0
	);
</script>

<OpenPage>
	{#if status || skill.spellsong}<Section id={idPrefix + 'how-to-get-it'} title="How to Get It">
			<p>
				{#if status && skill.spellsong}You cannot learn this as a skill.
					<EntityLink entity={skill.spellsong} /> is a spellsong that you play on a lute.
				{:else if skill.spellsong}There is also a spellsong of this name that you play on a lute:
					<EntityLink entity={skill.spellsong} />.
				{:else}{status}{/if}
			</p>
		</Section>{/if}
	<SourceSections
		{sources}
		{idPrefix}
		grouped={status || skill.spellsong ? 'Other Ways to Get It' : 'How to Get It'}
	/>
	{#if scaling}<Section id={idPrefix + 'damage'} title="Damage">
			<p>
				{scaling.discipline.name}'s damage passives raise {skill.name}'s damage:
				{#each scaling.passives as entry, index (entry.passive.key)}{index
						? index === scaling.passives.length - 1
							? ' and '
							: ', '
						: ''}<EntityLink entity={entry.passive} />{/each}. Together they add up to {formatNumber(
					Math.round(mostBonus * 1000) / 10
				)}% more damage at full ranks.
			</p>
		</Section>{/if}
	<HarvestSection harvests={skill.harvests ?? []} {idPrefix} />
	<UnconfirmedSources sources={skill.sources} {idPrefix} />
	<BugsSection notes={skill.notes} facts={skill.facts} name={skill.name} {idPrefix} />
</OpenPage>
