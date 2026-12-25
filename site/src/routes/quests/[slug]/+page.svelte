<script lang="ts">
	import { hasMultipleStages } from '#lib/guides/stages.js';
	import GuideText from '#lib/guides/GuideText.svelte';
	import GuideRole from '#lib/guides/GuideRole.svelte';
	import GuidePhoto from '#lib/guides/GuidePhoto.svelte';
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
	const first = $derived(p.shortName);
</script>

{#snippet controls(step: string)}
	{@const image = data.interfaces[step]}
	{#if image}<GuidePhoto
			slug={image.name}
			alt={image.alt}
			width={image.width}
			height={image.height}
			mobile={image.mobile}
			refs={data.refs}
			caption={image.caption}
		/>{/if}
{/snippet}

<EntityPage
	entity={q.entity}
	kinds={data.kinds}
	title={q.entity.name}
	description={q.summary}
	detail={data.detail}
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
			<p class="intro"><GuideText text={q.summary} refs={data.refs} /></p>
		</header>
		{#snippet contactSection(contact: typeof p, title: string, id: string)}
			<Section {title} {id} class={id}>
				<div class="companion">
					<Portrait slug={contact.portrait} small />
					<div class="stack">
						<EntityLink entity={contact.entity} pictured={!!contact.portrait} /><EntityLink
							entity={contact.place}
						/>
					</div>
				</div>
				{#if id === 'finish' && q.alternativeFinish}<p>
						{q.alternativeFinish.eligible} can finish with <EntityLink
							entity={q.alternativeFinish.person}
						/> instead.
					</p>{/if}
			</Section>
		{/snippet}
		<div class="text-layout quest-layout" class:handoff={!!data.finish}>
			{@render contactSection(p, data.finish ? 'Start' : 'Quest giver', 'giver')}
			<Section title="Rewards" id="rewards" class="quest-rewards">
				<table aria-label="Quest rewards">
					<tbody>
						<tr>
							<th scope="row">{hasMultipleStages(q) ? 'All stages' : 'Quest completion'}</th><td>
								{formatNumber(q.gold)} gold
							</td>
						</tr>
						{#if q.extraGold}<tr>
								<th scope="row">
									{q.extraGoldChoice ??
										(hasMultipleStages(q) ? 'Final conversation' : 'Later in the conversation')}
								</th><td>
									{formatNumber(q.extraGold)} gold
								</td>
							</tr><tr class="total">
								<th scope="row">{q.extraGoldChoice ? 'Total with purse' : 'Total'}</th><td>
									{formatNumber(q.gold + q.extraGold)} gold
								</td>
							</tr>{/if}
						<!-- The amount in the quest's data. Lab hand-ins did not always raise experience by it, so the label promises
						     nothing more. -->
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
			<Section id="walkthrough" title="Walkthrough" class="text-main">
				<ol class="panel">
					<li>
						<h3>Talk to <EntityLink entity={p.entity} /></h3>
						<p>
							Start in <EntityLink entity={p.place} />. <Start quest={q} refs={data.refs} />
						</p>
						{#if data.photo && q.startPhotoAlt}<GuidePhoto
								slug={data.photo}
								alt={q.startPhotoAlt}
							/>{:else if p.photo && !data.photo && !data.approachPhoto && !data.boardPhoto && !data.stopPhotos.some(Boolean)}
							<GuidePhoto slug={p.photo} alt="{p.entity.name} in {p.place.name}" />
						{/if}
					</li>
					{#if q.approach}
						<li>
							<h3><GuideText text={q.approach.heading} refs={data.refs} /></h3>
							<p>
								<EntityLink entity={q.destination} /> · <GuideText
									text={q.approach.directions}
									refs={data.refs}
								/>
							</p>
							{#if data.approachPhoto}<GuidePhoto
									slug={data.approachPhoto}
									alt={q.approach.heading}
								/>{/if}
							{@render controls('approach')}
						</li>
					{/if}
					<li>
						<h3><GuideText text={q.taskHeading} refs={data.refs} /></h3>
						<p>
							{#if !q.approach && q.destination.key !== p.place.key}{q.task + ' in '}<EntityLink
									entity={q.destination}
								/>.{:else}<GuideText text={q.task} refs={data.refs} />{/if}
						</p>
						{#if data.photo && !q.startPhotoAlt}<GuidePhoto
								slug={data.photo}
								alt={q.taskHeading}
							/>{/if}
						{#if q.materials.length}<Materials
								choice={!!q.alternativeStageKey}
								materials={q.materials}
								product={q.product}
							/>{/if}
						{@render controls('task')}
					</li>
					{#each q.stops ?? [] as stop, i (stop.slug)}
						{@const photo = data.stopPhotos[i]}
						<li id={stop.slug}>
							<h3><GuideText text={stop.heading} refs={data.refs} /></h3>
							<p>
								{#if stop.destination.key !== (i === 0 ? q.destination.key : q.stops![i - 1].destination.key)}<EntityLink
										entity={stop.destination}
									/> ·
								{/if}<GuideText text={stop.directions} refs={data.refs} />
							</p>
							{#if stop.received}<p>Received · <EntityLink entity={stop.received} icon /></p>{/if}
							{#if photo}<GuidePhoto slug={photo} alt={stop.heading} />{/if}
							{@render controls(stop.slug)}
						</li>
					{/each}
					<li id="hand-in">
						{#if q.autoCompletes}
							<h3>Automatic completion</h3>
							<p><GuideText text={q.finish} refs={data.refs} /></p>
						{:else if data.finish}<h3>
								{q.alternativeFinish ? 'Or finish with' : 'Finish with'}
								<EntityLink entity={data.finish.entity} />
							</h3>
							<p><GuideText text={q.finish} refs={data.refs} /></p>{:else}<h3>
								Return to <EntityLink entity={p.entity}>{first}</EntityLink>
							</h3>
							<p>
								<EntityLink entity={p.place} /> · <GuideText text={q.finish} refs={data.refs} />
							</p>{/if}
						{@render controls('finish')}
						{#each data.next as next (next.key)}<p>
								{data.next.length > 1 ? 'Available job' : 'Next quest'} · <EntityLink
									entity={next}
								/>
							</p>{/each}
						{#if q.gift}<p>
								Choose <strong data-game>“{q.giftReply}”</strong> for the <EntityLink
									entity={q.gift}
									icon
								/>.
							</p>{/if}
					</li>
				</ol>
				<!-- The board opens after the quest is finished, so it follows the numbered steps instead of adding one. -->
				{#if q.board}
					<h3 id="assignments">
						<GuideText text={q.board.subject} refs={data.refs} /> assignments
					</h3>
					<p><GuideText text={q.board.directions} refs={data.refs} /></p>
					{#if data.boardPhoto}<GuidePhoto
							slug={data.boardPhoto}
							alt="{q.board.subject} assignment board"
						/>{/if}
					{@render controls('board')}
				{/if}
				{#if data.teachers.length}
					<h3>Choose a teacher</h3>
					<table aria-label="College teachers">
						<tbody>
							{#each data.teachers as teacher (teacher.entity.key)}
								<tr>
									<th scope="row">
										<EntityLink entity={teacher.entity} /><br /><GuideRole role={teacher.role} />
									</th><td>
										{#if teacher.route}<EntityLink entity={teacher.route} />{:else}<span data-game>
												{teacher.title}
											</span>{/if}
									</td>
								</tr>
							{/each}
						</tbody>
					</table>
				{/if}
			</Section>
			{#if data.finish}{@render contactSection(data.finish, 'Finish', 'finish')}{/if}
		</div>
	</div>
</EntityPage>

<style>
	@media (width >= 64rem) {
		.quest-layout {
			grid-template-areas: 'steps giver' 'steps rewards';
			grid-template-rows: auto 1fr;
		}
		.quest-layout.handoff {
			grid-template-areas: 'steps giver' 'steps finish' 'steps rewards';
			grid-template-rows: auto auto 1fr;
		}
		.quest-layout > :global(.text-main) {
			grid-area: steps;
		}
		.quest-layout > :global(.giver) {
			grid-area: giver;
		}
		.quest-layout > :global(.finish) {
			grid-area: finish;
		}
		.quest-layout > :global(.quest-rewards) {
			grid-area: rewards;
		}
	}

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
	/* Leave a full group break after the walkthrough while keeping the heading with its directions. */
	ol.panel ~ h3 {
		margin-block-start: var(--gap-group-extra);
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
