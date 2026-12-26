<script lang="ts">
	import ListHeader from '#lib/ui/ListHeader.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	let { data } = $props();
</script>

<SeoHead
	title="Mechanics | The Bloodline Compendium"
	description="Discipline levels, skill and proficiency points, Blood Levels, and world map and calendar events in The Bloodline."
/>
<ListHeader title="Mechanics">
	Rules for leveling, points, armor and Blood Levels, and the events on the world map and calendar.
</ListHeader>
<Gallery items={data.mechanics} kind="photos" label="Mechanics" whole>
	{#snippet children({ key, name, slug, photo })}<Figure
			entity={{ kind: 'mechanic', key, name, slug, icon: null }}
			picture={{ shape: 'photo', src: photo }}
		/>{/snippet}
</Gallery>
