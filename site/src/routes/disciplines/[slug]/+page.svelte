<script lang="ts">
	import Lead from '#lib/entity/Lead.svelte';
	import OpenPage from '#lib/entity/OpenPage.svelte';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import DisciplineTables from '#lib/skills/DisciplineTables.svelte';
	import BugsSection from '#lib/entity/BugsSection.svelte';
	import LinkedText from '#lib/ui/LinkedText.svelte';
	import CharacterCue from '#lib/planner/CharacterCue.svelte';
	import { kindPath } from '#lib/entities.js';
	import { disciplineContents, disciplineIntro } from '#lib/skills/describe.js';
	let { data } = $props();
	const discipline = $derived(data.discipline);
	const contents = $derived(
		disciplineContents({
			skills: discipline.skillRows.reduce((sum, row) => sum + row.slots.length, 0),
			passives: discipline.passiveRows.reduce((sum, row) => sum + row.passives.length, 0),
			spellsongs: discipline.spellsongs.length
		})
	);
	// Names such as Focuses are plural, so the sentence makes "discipline" its subject.
	const description = $derived(
		`The ${discipline.name} discipline is one of the ${discipline.category.name.toLowerCase()} disciplines in The Bloodline.` +
			(contents ? ` It has ${contents}.` : '')
	);
	const reference = $derived({
		kind: discipline.kind,
		key: discipline.key,
		name: discipline.name,
		slug: discipline.slug,
		icon: null
	});
</script>

{#snippet picture()}<img
		class="icon"
		src={`/icons/${discipline.icon}-160.webp`}
		alt=""
		width="160"
		height="160"
	/>{/snippet}

<EntityPage
	entity={reference}
	kinds={data.kinds}
	title={discipline.name + ' Discipline'}
	{description}
	game
	icon={discipline.icon ?? null}
	detail={discipline.category.name}
>
	<Lead scene={data.scene} picture={discipline.icon ? picture : undefined}>
		<h1 data-game>{discipline.name}</h1>
		<p class="identity">
			<a href={kindPath(discipline.kind, data.kinds, '#' + discipline.category.slug)!}>
				{discipline.category.name}
			</a>
		</p>
		<p class="intro">
			<LinkedText text={disciplineIntro(discipline)} />
		</p>
		<CharacterCue
			discipline={{
				key: discipline.key,
				name: discipline.name,
				skills: discipline.skillRows.flatMap((row) =>
					row.slots.flatMap((slot) => slot.skill.key ?? [])
				)
			}}
		/>
	</Lead>
	<OpenPage>
		<DisciplineTables {discipline} skillFacts={data.skillFacts} />
		<BugsSection notes={discipline.notes} name={discipline.name} />
	</OpenPage>
</EntityPage>

<style>
	.intro {
		margin-top: var(--gap-block);
	}
</style>
