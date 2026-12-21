<script lang="ts">
	import CreaturePage from '#lib/creatures/CreaturePage.svelte';
	let { data } = $props();
</script>

<CreaturePage related={data.related} creature={data.creature} kinds={data.kinds} />
