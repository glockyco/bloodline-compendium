<script lang="ts">
	import PlacePage from '#lib/places/PlacePage.svelte';
	let { data } = $props();
</script>

<PlacePage
	scene={data.scene}
	guides={data.guides}
	place={data.place}
	kinds={data.kinds}
	categories={data.categories}
	portraits={data.portraits}
	resourceIcons={data.resourceIcons}
/>
