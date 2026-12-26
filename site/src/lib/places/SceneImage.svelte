<script lang="ts">
	import { page } from '$app/state';
	let { kind, slug }: { kind: 'places' | 'events' | 'grounds'; slug?: string | null } = $props();
	// A place shows as someone standing there sees it, and from above only where no such photo exists.
	const folder = $derived(
		(kind === 'places' ? (['grounds', 'places'] as const) : [kind]).find(
			(name) => slug && page.data.sceneSlugs?.[name]?.includes(slug)
		)
	);
	const url = $derived(folder ? `/renders/${folder}/${encodeURIComponent(slug!)}.webp` : null);
	let missing = $state<string | null>(null);
</script>

{#if url && missing !== url}
	{#key url}
		<img
			src={url}
			alt=""
			width="1600"
			height="900"
			loading="lazy"
			onerror={() => (missing = url)}
		/>
	{/key}
{/if}

<style>
	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 9;
		object-fit: cover;
	}
</style>
