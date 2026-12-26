<script lang="ts">
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { tick } from 'svelte';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import EntityVersions from '#lib/entity/EntityVersions.svelte';
	import ItemVersion from '#lib/items/ItemVersion.svelte';
	import ItemLead from '#lib/items/ItemLead.svelte';
	import { isOpenLayout } from '#lib/items/layout.js';
	import { kindPath } from '#lib/entities.js';
	import { titleCase } from '#lib/labels.js';
	import { describeItem } from '#lib/items/describe.js';
	const offer = $derived(typeof window !== 'undefined' ? page.url.searchParams.get('offer') : null);

	// Version panels follow the fragment. Wait for the selected panel before positioning the row. Back and Forward restore
	// the reader's own scroll position, so only a followed link or a reload moves to the offer.
	afterNavigate(async ({ type }) => {
		if (!offer || type === 'popstate') return;
		await tick();
		const row = document.querySelector<HTMLElement>(`tr[data-offer="${CSS.escape(offer)}"]`);
		if (!row || row.closest('[hidden]')) return;
		row.focus({ preventScroll: true });
		row.scrollIntoView({ block: 'center' });
	});

	let { data } = $props();
	const versions = $derived([data.item, ...(data.item.versions ?? [])]);
	let selected = $state(0);
	const item = $derived(versions[selected] ?? data.item);
	const description = $derived(
		describeItem(
			item,
			item.sources.filter((source) => !source.unconfirmed),
			new Set(data.sharedMerchantNames)
		)
	);
	const showType = $derived(
		item.type.toLocaleLowerCase('en') !== item.category.name.toLocaleLowerCase('en')
	);
</script>

{#snippet name()}
	<h1 data-game>{item.name}</h1>
	<p class="identity">
		<a
			href={kindPath(item.kind, data.kinds, `?category=${encodeURIComponent(item.category.slug)}`)!}
		>
			{titleCase(item.category.name)}
		</a>{#if showType}<span aria-hidden="true">·</span><span data-game>
				{titleCase(item.type)}
			</span>{/if}
	</p>
{/snippet}

<EntityPage
	entity={{ kind: item.kind, key: item.key, name: item.name, slug: item.slug, icon: item.icon }}
	kinds={data.kinds}
	title={item.name}
	{description}
	render={item.renders[0]?.hash}
	game
	searchName={data.item.name}
	icon={data.item.icon}
	detail={titleCase(data.item.category.name) +
		(data.item.type.toLocaleLowerCase('en') !== data.item.category.name.toLocaleLowerCase('en')
			? ' · ' + titleCase(data.item.type)
			: '')}
>
	<EntityVersions {versions} name={item.name} bind:selected>
		{#snippet heading()}
			{#if isOpenLayout(item)}<ItemLead {item}>
					{@render name()}
				</ItemLead>{:else}{@render name()}{/if}
		{/snippet}
		{#snippet panel(version, idPrefix)}<ItemVersion
				related={data.related}
				{offer}
				item={version}
				part={data.parts[version.key]}
				{idPrefix}
			/>{/snippet}
	</EntityVersions>
</EntityPage>
