<script lang="ts">
	import ListHeader from '#lib/ui/ListHeader.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import { plural } from '#lib/format.js';
	import type { DisciplineSummary } from '#lib/site-data.js';
	let { data } = $props();
	const disciplines = $derived(data.index.disciplines);
	const content = ({ skills, spellsongs }: DisciplineSummary) =>
		spellsongs ? plural(spellsongs, 'spellsong', 'spellsongs') : plural(skills, 'skill', 'skills');
</script>

<SeoHead
	title="Disciplines | The Bloodline Compendium"
	description="The disciplines of The Bloodline: skills by level, passives and their cost per rank."
/>
<ListHeader title="Disciplines">
	The {disciplines.length} disciplines of the skill window.
</ListHeader>
<!-- In the order of the skill window: melee, ranged, magic and the rest. -->
<Gallery items={disciplines} kind="icons" label="Disciplines" whole>
	{#snippet children(discipline: DisciplineSummary)}<Figure
			entity={{
				kind: 'discipline',
				key: discipline.key,
				name: discipline.name,
				slug: discipline.slug,
				icon: null
			}}
			picture={{ shape: 'icon', icon: discipline.icon ?? null }}
			line={content(discipline)}
		/>{/snippet}
</Gallery>
