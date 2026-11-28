<script lang="ts">
	import { formatNumber, formatOneIn, formatPercent } from '#lib/format.js';
	import Hint from '#lib/ui/Hint.svelte';

	let { level, chance, id }: { level: number; chance: number; id: string } = $props();
	const hint = $derived(formatOneIn(chance, chance));
</script>

{#if hint}<Hint
		text={formatPercent(chance)}
		hint={`This creature spawns at level ${formatNumber(level)} ${hint} times.`}
		{id}
	/>{:else}{formatPercent(chance)}{/if}
