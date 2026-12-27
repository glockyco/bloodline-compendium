<script lang="ts">
	import ListHeader from '#lib/ui/ListHeader.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import { plural } from '#lib/format.js';
	let { data } = $props();
</script>

<SeoHead
	title="Professions | The Bloodline Compendium"
	description="Weaponsmithing, Cooking and the other professions of The Bloodline: recipes by level, ingredients and experience."
/>
<ListHeader title="Professions">Professions level up as you craft, cook and farm.</ListHeader>
<Gallery items={data.professions} kind="photos" label="Professions" whole>
	{#snippet children({ key, name, slug, count, photo })}<Figure
			entity={{ kind: 'profession', key, name, slug, icon: null }}
			picture={{ shape: 'photo', src: photo }}
			line={plural(count, 'item', 'items')}
		/>{/snippet}
</Gallery>
