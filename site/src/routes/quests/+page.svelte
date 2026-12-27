<script lang="ts">
	import ListHeader from '#lib/ui/ListHeader.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import { entityPath } from '#lib/entities.js';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import Section from '#lib/ui/Section.svelte';
	import { byTown, inQuestOrder } from '#lib/guides/order.js';
	let { data } = $props();
	const intro = $derived(`Walkthroughs for ${data.entries.length} quests in The Bloodline.`);
	const towns = $derived(byTown(data.entries, ({ town }) => town));
</script>

<SeoHead title="Quests | The Bloodline Compendium" description={intro} />
<ListHeader title="Quests">{intro}</ListHeader>
<div class="groups">
	{#each towns as { town, members } (town)}<Section
			id={members[0].town.slug!}
			title={town}
			href={entityPath(members[0].town, data.kinds) ?? undefined}
			count={members.length}
		>
			<Gallery items={inQuestOrder(members)} kind="photos" label="Quests in {town}" whole>
				{#snippet children({ entity, giver, photo })}<Figure
						{entity}
						picture={{ shape: 'photo', src: photo }}
						line={giver}
					/>{/snippet}
			</Gallery>
		</Section>{/each}
</div>
