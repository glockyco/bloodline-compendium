<script lang="ts">
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import GuideText from './GuideText.svelte';
	import type { EntityReference, QuestGuide } from '#lib/site-data.js';
	let { quest, refs }: { quest: QuestGuide; refs: EntityReference[] } = $props();
</script>

{#if quest.previous}Turn in <EntityLink entity={quest.previous} />{/if}<GuideText
	text={quest.previous ? '. ' + quest.start : quest.start}
	{refs}
/>
