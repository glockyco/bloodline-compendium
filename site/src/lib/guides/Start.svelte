<script lang="ts">
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import type { QuestGuide } from '#lib/site-data.js';
	let { quest }: { quest: QuestGuide } = $props();
</script>

{#if quest.previous}Turn in <EntityLink entity={quest.previous} />{'. ' +
		quest.start}{:else}{quest.start}{/if}
