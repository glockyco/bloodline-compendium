<script lang="ts">
	import GuideText from '#lib/guides/GuideText.svelte';
	import GuideRole from '#lib/guides/GuideRole.svelte';
	import GuidePhoto from '#lib/guides/GuidePhoto.svelte';
	import Conditions from '#lib/Conditions.svelte';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Figure from '#lib/ui/Figure.svelte';
	import Gallery from '#lib/ui/Gallery.svelte';
	import Section from '#lib/ui/Section.svelte';
	import Lead from '#lib/entity/Lead.svelte';
	import OpenPage from '#lib/entity/OpenPage.svelte';
	import { payPrice } from '#lib/items/acquisition.js';
	import { formatNumber } from '#lib/format.js';
	import '#lib/guides/guide.css';
	let { data } = $props();
	const p = $derived(data.person);
	const unlock = $derived(data.quests.find((quest) => quest.opensShop));
	type Offer = (typeof data.shop.offers)[number];
</script>

{#snippet story()}<p><GuideText text={data.shop.story!} refs={data.refs} /></p>{/snippet}
{#snippet picture()}<img
		class="person"
		src="/renders/people/{p.portrait}.webp"
		alt=""
		width="160"
		height="200"
	/>{/snippet}

<EntityPage
	entity={p.entity}
	kinds={data.kinds}
	title={p.entity.name}
	description={p.entity.name + ' · ' + p.role + ' in ' + p.place.name + '.'}
	detail={p.role + ' · ' + p.place.name}
	game
>
	<div class="guide">
		<Lead
			scene={data.scene}
			picture={p.portrait ? picture : undefined}
			about={data.shop.story ? story : undefined}
		>
			<h1 data-game>{p.entity.name}</h1>
			<p class="identity">
				<GuideRole role={p.role} /><span aria-hidden="true">·</span><wbr /><EntityLink
					entity={p.place}
				/>
			</p>
		</Lead>
		<OpenPage>
			{#if data.shop.lesson}
				<Section title={data.guided ? 'Enrollment' : 'First assignment'} id="lesson">
					{#if !data.guided}
						<h3 data-game>{data.shop.lesson.title}</h3>
						<p><GuideText text={data.shop.lesson.task} refs={data.refs} /></p>{/if}
					<p>
						To enroll, complete <EntityLink entity={data.shop.lesson.admission} /> with <EntityLink
							entity={data.examiner!}
						/>.
					</p>
				</Section>
			{/if}
			{#if data.quests.length}
				<Section title="Quests" id="quests">
					<Gallery items={data.quests} kind="photos" label="Quests of {p.entity.name}">
						{#snippet children({ entity, line, photo }: (typeof data.quests)[number])}<Figure
								{entity}
								picture={{ shape: 'photo', src: photo }}
								{line}
							/>{/snippet}
					</Gallery>
				</Section>
			{/if}
			{#if p.portrait && p.photo}
				<Section title="Where to Find {p.shortName}" id="where">
					<div class="photo">
						<GuidePhoto slug={p.photo} alt="{p.entity.name} in {p.place.name}" />
					</div>
				</Section>
			{/if}
			{#if data.shop.offers.length}
				<Section title="Shop" id="shop" count={data.shop.offers.length}>
					{#if unlock}<p>
							Complete <EntityLink entity={unlock.entity} /> and speak to {p.shortName} again.
							{#if unlock.finisher}
								Finish the welcome conversation, then ask to see the goods.{/if}
						</p>
						{#if data.shop.offers.some((o) => o.price.rule === 'trading')}<p>
								Prices are for 0 respect in the merchant's city. More respect lowers them.
							</p>{/if}
					{:else}<Conditions
							conditions={data.shop.access}
						/>{#if data.shop.offers.some((o) => o.price.rule === 'trading')}<p>
								Prices are for 0 respect in the merchant's city. More respect lowers them.
							</p>{/if}{/if}
					<Gallery items={data.shop.offers} kind="icons" label="Shop">
						{#snippet children({ item, price, conditions }: Offer)}<Figure
								entity={item}
								offer={price.relationId}
								picture={{ shape: 'icon', icon: item.icon ?? null }}
								line={price.currency ? null : `${formatNumber(payPrice(price))} gold`}
							>
								{#snippet more()}
									{#if price.currency}<span>
											{formatNumber(payPrice(price))}
											<EntityLink entity={price.currency} offer={price.relationId} />
										</span>{/if}
									{#if conditions}<Conditions {conditions} />{/if}
								{/snippet}
							</Figure>{/snippet}
					</Gallery>
				</Section>{/if}
		</OpenPage>
	</div>
</EntityPage>

<style>
	.photo {
		max-width: var(--size-hero-search);
	}
</style>
