<script lang="ts">
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Section from '#lib/ui/Section.svelte';
	import Portrait from '#lib/guides/Portrait.svelte';
	import Start from '#lib/guides/Start.svelte';
	import Materials from '#lib/guides/Materials.svelte';
	import { formatNumber } from '#lib/format.js';
	import '#lib/guides/guide.css';
	let { data } = $props();
	const p = $derived(data.person),
		q = $derived(data.quest);
	const first = $derived(p.entity.name.split(' ')[0]);
</script>

<EntityPage
	entity={q.entity}
	kinds={data.kinds}
	title={q.entity.name}
	description={q.summary}
	detail={p.entity.name + ' · ' + p.place.name}
	game
>
	<div class="guide">
		<header class="page-heading">
			<div class="banner" class:scene={data.scene}>
				{#if data.scene}<img
						src="/renders/places/{data.scene}.webp"
						alt=""
						width="1600"
						height="900"
					/>{/if}
				<div>
					<p class="role">Quest</p>
					<h1 data-game>{q.entity.name}</h1>
				</div>
			</div>
			<p class="intro">{q.summary}</p>
		</header>
		<div class="text-layout">
			<Section id="walkthrough" title="Walkthrough" class="text-main">
				<ol class="panel">
					<li>
						<h3>Talk to <EntityLink entity={p.entity} /></h3>
						<p>
							Start in <EntityLink entity={p.place} />. <Start quest={q} />
						</p>
					</li>
					<li>
						<h3>{q.taskHeading}</h3>
						<p>
							{#if q.destination.key !== p.place.key}{q.task + ' in '}<EntityLink
									entity={q.destination}
								/>.{:else}{q.task}{/if}
						</p>
						{#if q.materials.length}<Materials materials={q.materials} />{/if}
					</li>
					<li>
						<h3>Return to {first}</h3>
						<p>Meet {first} in <EntityLink entity={p.place} />. {q.finish}</p>
						{#each data.next as next (next.key)}<p>
								Next quest · <EntityLink entity={next} />
							</p>{/each}
						{#if q.gift}<p>
								Choose <strong data-game>“{q.giftReply}”</strong> for the <EntityLink
									entity={q.gift}
									icon
								/>.
							</p>{/if}
					</li>
				</ol>
			</Section>
			<aside class="sections">
				<Section title="Rewards" id="rewards">
					<table aria-label="Quest rewards">
						<tbody>
							<tr><th scope="row">Quest completion</th><td>{formatNumber(q.gold)} gold</td></tr>
							{#if q.extraGold}<tr>
									<th scope="row">Later in the conversation</th><td>
										{formatNumber(q.extraGold)} gold
									</td>
								</tr><tr class="total">
									<th scope="row">Total</th><td>{formatNumber(q.gold + q.extraGold)} gold</td>
								</tr>{/if}
							<tr><th scope="row">Listed experience</th><td>{q.xp} XP</td></tr>
							{#if q.gift}<tr>
									<th scope="row">Optional</th><td><EntityLink entity={q.gift} icon /></td>
								</tr>{/if}
							{#if q.opensShop}<tr>
									<th scope="row">Unlocks</th><td>
										<EntityLink entity={p.entity}>{first}’s shop</EntityLink>
									</td>
								</tr>{/if}
						</tbody>
					</table>
				</Section>
				<Section title="Quest giver" id="giver">
					<div class="companion">
						<Portrait slug={p.portrait} small />
						<div class="stack">
							<EntityLink entity={p.entity} pictured={!!p.portrait} /><EntityLink
								entity={p.place}
							/>
						</div>
					</div>
				</Section>
			</aside>
		</div>
	</div>
</EntityPage>

<style>
	.banner {
		position: relative;
		isolation: isolate;
		display: grid;
		align-content: end;
	}
	.banner.scene {
		min-height: var(--size-guide-banner);
		overflow: hidden;
		border-radius: var(--radius-2);
	}
	.scene img,
	.scene::after {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: cover;
		z-index: var(--layer-backdrop);
	}
	.scene::after {
		content: '';
		background: linear-gradient(transparent, var(--surface-veil) 65%, var(--surface));
		z-index: var(--layer-shade);
	}
	.scene div {
		padding: var(--inset-loose);
		text-shadow: var(--shadow-text);
	}
	ol.panel {
		padding: 0;
		counter-reset: step;
		list-style: none;
	}
	li {
		display: grid;
		position: relative;
		gap: var(--gap-inline);
		padding: var(--inset-loose);
		padding-left: var(--inset-step);
		counter-increment: step;
	}
	li + li {
		border-top: var(--border-width) solid var(--border);
	}
	li::before {
		content: counter(step);
		position: absolute;
		top: var(--inset-loose);
		left: var(--inset);
		width: var(--size-icon-row);
		height: var(--size-icon-row);
		border-radius: var(--radius-round);
		background: var(--surface-raised);
		color: var(--gold);
		display: grid;
		place-items: center;
	}
	@media (width < 40rem) {
		li {
			padding-right: var(--inset);
		}
		.scene div {
			padding: var(--inset);
		}
	}
</style>
