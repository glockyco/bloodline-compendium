<script lang="ts">
	import { page } from '$app/state';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	let { role }: { role: string } = $props();
	const subject = $derived(
		role.endsWith(' teacher')
			? page.data.links?.['discipline:' + role.slice(0, -8).toLowerCase()]
			: null
	);
</script>

{#if subject}<EntityLink entity={subject} /> teacher{:else}{role}{/if}
