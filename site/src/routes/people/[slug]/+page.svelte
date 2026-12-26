<script lang="ts">
	import { hasMultipleStages } from '#lib/guides/stages.js';
	import GuideText from '#lib/guides/GuideText.svelte';
	import GuideRole from '#lib/guides/GuideRole.svelte';
	import GuidePhoto from '#lib/guides/GuidePhoto.svelte';
	import Conditions from '#lib/Conditions.svelte';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Section from '#lib/ui/Section.svelte';
	import Lead from '#lib/entity/Lead.svelte';
	import OpenPage from '#lib/entity/OpenPage.svelte';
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
						<article class="quest">
							<h3>
								<EntityLink entity={q.entity} />
								<small>
									{q.autoCompletes
										? 'Start'
										: q.alternativeFinish?.person.key === p.entity.key
											? 'Finish · ' + q.alternativeFinish.eligible
											: q.finisher
												? q.giver.key === p.entity.key
													? 'Start'
													: 'Finish'
												: 'Start and finish'}
								</small>
							</h3>
							<p>
								{#if q.finisher?.key === p.entity.key || q.alternativeFinish?.person.key === p.entity.key}Start
									with <EntityLink entity={q.giver} />. {#if q.stops}{q.summary}{:else}{q.task}
										{q.finish}{/if}
								{:else}<Start quest={q} refs={data.refs} />
									{#if q.finisher}Finish with <EntityLink
											entity={q.finisher}
										/>.{#if q.alternativeFinish}{' ' + q.alternativeFinish.eligible} can finish with
											<EntityLink entity={q.alternativeFinish.person} /> instead.{/if}{/if}{/if}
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
							{#if !q.product && q.materials.length}<h4>
									{q.alternativeStageKey
										? 'Bring one of these'
										: q.materials.some((m) => m.preparation)
											? 'Ingredients provided'
											: 'What to bring'}
								</h4>
								{#if q.materials.some((m) => m.preparation)}<p>
										<GuideText text={q.task} refs={data.refs} />
									</p>{/if}
								<Materials materials={q.materials} choice={!!q.alternativeStageKey} />
								{#if q.alternativeFinish}<p>
										{q.alternativeFinish.eligible} can finish with <EntityLink
											entity={q.alternativeFinish.person}
										/> after the fitting. Everyone else should ask <EntityLink
											entity={q.finisher!}
										/> at the church.
									</p>
								{:else}<p><GuideText text={q.finish} refs={data.refs} /></p>{/if}
							{/if}
							{#if q.gift}<h4>Optional reward</h4>
								<p>
									To get the <EntityLink entity={q.gift} icon />, choose
									<strong data-game>“{q.giftReply}”</strong> when the quest ends.
								</p>
							{/if}
						</article>
					{/each}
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
		</OpenPage>
	</div>
</EntityPage>

<style>
	.photo {
		max-width: var(--size-hero-search);
	}
	.price {
		white-space: nowrap;
	}
	.quest {
		display: grid;
		gap: var(--gap-inline);
		max-width: var(--size-measure);
	}
	.quest + .quest {
		margin-top: var(--gap-section);
	}
	h3 small {
		display: inline;
		margin-left: var(--gap-inline);
		color: var(--text-muted);
		font-family: var(--font-body);
		font-size: var(--type-meta);
		font-weight: var(--weight-regular);
	}
	h4 {
		margin: var(--gap-inline) 0 0;
		color: var(--gold);
		font-family: var(--font-body);
		font-size: var(--type-meta);
	}
</style>
