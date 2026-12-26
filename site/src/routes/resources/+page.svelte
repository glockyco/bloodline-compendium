<script lang="ts">
	import ListHeader from '#lib/ui/ListHeader.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import Section from '#lib/ui/Section.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import { formatNumber } from '#lib/format.js';
	let { data } = $props();
	// Categories in the order a player levels them, the gathering professions first.
	const order = ['Woodcutting', 'Mining', 'Foraging', 'Farming', 'Gathering'];
	const groups = $derived(
		order
			.map((category) => ({
				category,
				// Each group runs from the lowest level it needs to the highest, as a player unlocks them.
				resources: data.index.resources
					.filter((resource) => resource.category === category)
					.toSorted((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name, 'en'))
			}))
			.filter((group) => group.resources.length)
	);
	const titles: Record<string, string> = {
		Woodcutting: 'Trees',
		Mining: 'Deposits',
		Foraging: 'Mushrooms and Herbs',
		Farming: 'Seeds You Plant',
		Gathering: 'Bushes and Other Spots'
	};
</script>

<SeoHead
	title="Resources | The Bloodline Compendium"
	description="Trees, deposits, mushrooms, herbs and crops in The Bloodline: items, required levels and places."
/>
<ListHeader title="Resources">
	Trees, deposits, mushrooms, herbs and crops you can gather.
</ListHeader>
<div class="groups">
	{#each groups as { category, resources } (category)}<Section
			id={category.toLowerCase()}
			title={titles[category]}
			count={resources.length}
		>
			<Gallery items={resources} kind="icons" label={titles[category]} whole>
				{#snippet children(resource)}<Figure
						entity={{
							kind: 'resource',
							key: resource.key,
							name: resource.name,
							slug: resource.slug,
							icon: null
						}}
						picture={{ shape: 'icon', icon: resource.icon ?? null }}
						line={resource.level ? `Level ${formatNumber(resource.level)}` : null}
					/>{/snippet}
			</Gallery>
		</Section>{/each}
</div>
