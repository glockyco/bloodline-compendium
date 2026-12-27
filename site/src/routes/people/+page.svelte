<script lang="ts">
	import ListHeader from '#lib/ui/ListHeader.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import { entityPath } from '#lib/entities.js';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import Section from '#lib/ui/Section.svelte';
	import { User } from '@lucide/svelte';
	import { byTown } from '#lib/guides/order.js';
	const intro = 'Teachers, quest givers and merchants of The Bloodline.';
	let { data } = $props();
	const towns = $derived(byTown(data.entries, ({ place }) => place));
</script>

<SeoHead title="People | The Bloodline Compendium" description={intro} />
<ListHeader title="People">{intro}</ListHeader>
<div class="groups">
	{#each towns as { town, members } (town)}<Section
			id={members[0].place.slug!}
			title={town}
			href={entityPath(members[0].place, data.kinds) ?? undefined}
			count={members.length}
		>
			<Gallery items={members} kind="figures" label="People in {town}" whole>
				{#snippet children({ entity, portrait, role })}<Figure
						{entity}
						picture={portrait
							? { shape: 'person', src: `/renders/people/${portrait}.webp` }
							: { shape: 'symbol', symbol: User }}
						line={role}
					/>{/snippet}
			</Gallery>
		</Section>{/each}
</div>
