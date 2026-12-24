<script lang="ts">
	import PlacePage from '#lib/places/PlacePage.svelte';
	let { data } = $props();
</script>

<PlacePage
	guides={data.guides}
	references={data.references}
	place={data.place}
	kinds={data.kinds}
	categories={data.categories}
	portraits={data.portraits}
/>
