<script lang="ts">
	import ResourcePage from '#lib/resources/ResourcePage.svelte';
	let { data } = $props();
</script>

<ResourcePage
	related={data.related}
	resource={data.resource}
	scene={data.scene}
	kinds={data.kinds}
/>
