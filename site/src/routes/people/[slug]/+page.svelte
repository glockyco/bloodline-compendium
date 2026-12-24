<script lang="ts">
	import { hasMultipleStages } from '#lib/guides/stages.js';
	import GuideText from '#lib/guides/GuideText.svelte';
	import GuideRole from '#lib/guides/GuideRole.svelte';
	import GuidePhoto from '#lib/guides/GuidePhoto.svelte';
	import Conditions from '#lib/Conditions.svelte';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Section from '#lib/ui/Section.svelte';
	import Portrait from '#lib/guides/Portrait.svelte';
	import Start from '#lib/guides/Start.svelte';
	import Materials from '#lib/guides/Materials.svelte';
	import { payPrice } from '#lib/items/acquisition.js';
	import { formatNumber } from '#lib/format.js';
	import '#lib/guides/guide.css';
	let { data } = $props();
	const p = $derived(data.person);
	const guided = $derived(
		data.quests.some(
			(q) => q.giver.key === p.entity.key && q.entity.key === data.shop.lesson?.stageKey
		)
	);
	const unlock = $derived(data.quests.find((q) => q.opensShop && q.giver.key === p.entity.key));
</script>

<EntityPage
	entity={p.entity}
	kinds={data.kinds}
	title={p.entity.name}
	description={p.entity.name + ' · ' + p.role + ' in ' + p.place.name + '.'}
	detail={p.role + ' · ' + p.place.name}
	game
>
	<div class="guide">
		<header class="panel" class:portrait={p.portrait}>
			<Portrait slug={p.portrait} />
			<div class="stack">
				<p class="role"><GuideRole role={p.role} /></p>
				<h1 data-game>{p.entity.name}</h1>
				<EntityLink entity={p.place} />
			</div>
		</header>
		<div class="text-layout">
			<div class="text-main sections">
				{#if data.shop.lesson}
					<Section title={guided ? 'Enrollment' : 'First assignment'} id="lesson">
						{#if !guided}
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
						{#each data.quests as q (q.entity.key)}
							<table class="quest-role" aria-label="Quest roles">
								<tbody>
									<tr>
										<th scope="row"><EntityLink entity={q.entity} /></th><td>
											{q.autoCompletes
												? 'Start'
												: q.alternativeFinish?.person.key === p.entity.key
													? 'Finish · ' + q.alternativeFinish.eligible
													: q.finisher
														? q.giver.key === p.entity.key
															? 'Start'
															: 'Finish'
														: 'Start and finish'}
										</td>
									</tr>
								</tbody>
							</table>
							<p>
								{#if q.finisher?.key === p.entity.key || q.alternativeFinish?.person.key === p.entity.key}Start
									with <EntityLink entity={q.giver} />. {#if q.stops}{q.summary}{:else}{q.task}
										{q.finish}{/if}
								{:else}<Start quest={q} refs={data.refs} />
									{#if q.finisher}Finish with <EntityLink
											entity={q.finisher}
										/>.{#if q.alternativeFinish}
											{q.alternativeFinish.eligible} can finish with <EntityLink
												entity={q.alternativeFinish.person}
											/> instead.{/if}{/if}{/if}
							</p>
							{#if q.product}
								{#if q.approach}<p>
										<GuideText text={q.approach.directions} refs={data.refs} />
									</p>{/if}
								<p><GuideText text={q.task} refs={data.refs} /></p>
								<Materials materials={q.materials} product={q.product} />
								<p><GuideText text={q.finish} refs={data.refs} /></p>{/if}
							<p>
								{#if hasMultipleStages(q)}All stages · {formatNumber(q.gold + q.extraGold)} gold · {q.xp}
									XP listed.{:else if q.extraGoldChoice}{q.gold} gold and {q.xp} XP listed. {q.extraGoldChoice}
									adds {q.extraGold} gold if accepted.{:else if q.extraGold}Completing the quest
									pays {formatNumber(q.gold)} gold and lists {q.xp}
									XP. Continue the conversation for another {formatNumber(q.extraGold)} gold.{:else}Reward
									· {formatNumber(q.gold)} gold · {q.xp} XP listed.{/if}
							</p>
						{/each}
					</Section>
				{/if}
				{#each data.quests as q (q.entity.key)}
					{#if !q.product && q.materials.length}<Section
							title={q.alternativeStageKey
								? 'Bring one of these'
								: q.materials.some((m) => m.preparation)
									? 'Ingredients provided'
									: 'What to bring'}
							id={'materials-' + q.entity.slug}
						>
							{#if q.materials.some((m) => m.preparation)}<p>
									<GuideText text={q.task} refs={data.refs} />
								</p>{/if}
							<Materials materials={q.materials} choice={!!q.alternativeStageKey} />
							{#if q.alternativeFinish}<p>
									{q.alternativeFinish.eligible} can finish with <EntityLink
										entity={q.alternativeFinish.person}
									/> after the fitting. Everyone else should ask <EntityLink entity={q.finisher!} /> at
									the church.
								</p>
							{:else}<p><GuideText text={q.finish} refs={data.refs} /></p>{/if}
						</Section>{/if}
					{#if q.gift}<Section title="Optional reward" id={'gift-' + q.entity.slug}>
							<p>
								To get the <EntityLink entity={q.gift} icon />, choose
								<strong data-game>“{q.giftReply}”</strong> when the quest ends.
							</p>
						</Section>{/if}
				{/each}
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
						<table aria-label="Shop prices">
							<tbody>
								{#each data.shop.offers as { item, price, conditions } (price.relationId ?? item.key)}
									<tr>
										<th scope="row">
											<EntityLink entity={item} offer={price.relationId} icon />
											{#if conditions}<Conditions {conditions} />{/if}
										</th><td class:price={!price.currency}>
											{formatNumber(payPrice(price))}
											{#if price.currency}<EntityLink
													entity={price.currency}
													offer={price.relationId}
													icon
												/>{:else}gold{/if}
										</td>
									</tr>
								{/each}
							</tbody>
						</table>
					</Section>{/if}
			</div>
			<aside class="sections">
				<Section title="Location" id="location">
					<div class="panel location">
						{#if p.photo}<GuidePhoto
								slug={p.photo}
								alt="{p.entity.name} in {p.place.name}"
							/>{:else if p.scene}<img
								src="/renders/places/{p.scene}.webp"
								width="640"
								height="360"
								alt=""
							/>{/if}
						<p><EntityLink entity={p.place} /></p>
					</div>
				</Section>
				{#if data.shop.story}<Section title="About {p.shortName}" id="about">
						<p><GuideText text={data.shop.story} refs={data.refs} /></p>
					</Section>{/if}
			</aside>
		</div>
	</div>
</EntityPage>

<style>
	.price {
		white-space: nowrap;
	}
	header {
		position: relative;
		overflow: hidden;
		display: grid;
		align-content: center;
	}
	header.portrait {
		min-height: var(--size-profile-height);
		padding-left: var(--inset-profile);
	}
	.quest-role ~ .quest-role {
		margin-block-start: var(--gap-group-extra);
	}
	.location {
		overflow: hidden;
		padding: 0;
	}
	.location img {
		display: block;
		width: 100%;
		height: auto;
	}
	.location p {
		padding: var(--inset);
	}
	@media (width < 40rem) {
		header h1 {
			font-size: var(--type-section);
			overflow-wrap: anywhere;
		}
	}
</style>
