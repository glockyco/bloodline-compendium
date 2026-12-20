<script lang="ts">
	import Related from '#lib/guides/Related.svelte';
	import PlacePage from '#lib/places/PlacePage.svelte';
	let { data } = $props();
</script>

<PlacePage place={data.place} kinds={data.kinds} categories={data.categories} />
<Related links={data.related} />
