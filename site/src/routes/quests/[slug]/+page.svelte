<script lang="ts">
	import { hasMultipleStages } from '#lib/guides/stages.js';
	import GuideText from '#lib/guides/GuideText.svelte';
	import GuideRole from '#lib/guides/GuideRole.svelte';
	import GuidePhoto from '#lib/guides/GuidePhoto.svelte';
	import EntityPage from '#lib/entity/EntityPage.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Section from '#lib/ui/Section.svelte';
	import Table from '#lib/ui/Table.svelte';
	import Lead from '#lib/entity/Lead.svelte';
	import OpenPage from '#lib/entity/OpenPage.svelte';
	import Start from '#lib/guides/Start.svelte';
	import Materials from '#lib/guides/Materials.svelte';
	import { formatNumber } from '#lib/format.js';
	import '#lib/guides/guide.css';
	let { data } = $props();
	const p = $derived(data.person),
		q = $derived(data.quest);
	const first = $derived(p.shortName);
	const figure = (label: string, text: string) => ({
		key: label,
		label,
		values: [{ text, unknown: null }]
	});
	const gold = (amount: number) => `${formatNumber(amount)} gold`;
	// Everything the quest gives stands beside its name, because it decides whether a reader does it.
	const rewards = $derived([
		figure(hasMultipleStages(q) ? 'All stages' : 'Reward', gold(q.gold)),
		...(q.extraGold
			? [
					figure(
						q.extraGoldChoice ??
							(hasMultipleStages(q) ? 'Final conversation' : 'Later in the conversation'),
						gold(q.extraGold)
					),
					figure(q.extraGoldChoice ? 'Total with purse' : 'Total', gold(q.gold + q.extraGold))
				]
			: []),
		// The amount in the quest's data. Lab hand-ins did not always raise experience by it, so the label promises
		// nothing more.
		figure('Listed experience', `${formatNumber(q.xp)} XP`),
		...(q.gift ? [{ key: 'gift', label: 'Optional', values: [], entity: q.gift }] : []),
		...(q.opensShop
			? [{ key: 'shop', label: `Unlocks ${first}'s shop`, values: [], entity: p.entity }]
			: [])
	]);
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

{#snippet summary()}<p><GuideText text={q.summary} refs={data.refs} /></p>{/snippet}
{#snippet picture()}<img
		class="person"
		src="/renders/people/{p.portrait}.webp"
		alt=""
		width="160"
		height="200"
	/>{/snippet}

<EntityPage
	entity={q.entity}
	kinds={data.kinds}
	title={q.entity.name}
	description={q.summary}
	detail={data.detail}
	game
>
	<div class="guide">
		<Lead
			scene={data.scene}
			picture={p.portrait ? picture : undefined}
			figures={rewards}
			about={summary}
		>
			<h1 data-game>{q.entity.name}</h1>
			<p class="giver">
				Quest from <EntityLink entity={p.entity} /> in <EntityLink
					entity={p.place}
				/>{#if data.finish}. It ends with <EntityLink
						entity={data.finish.entity}
					/>{#if data.finish.place.key !== p.place.key}&nbsp;in <EntityLink
							entity={data.finish.place}
						/>{/if}.{/if}
			</p>
		</Lead>
		<OpenPage>
			<Section id="walkthrough" title="Walkthrough">
				<ol>
					<li>
						<h3>Talk to <EntityLink entity={p.entity} /></h3>
						<p>
							Start in <EntityLink entity={p.place} />. <Start quest={q} refs={data.refs} />
						</p>
						{#if data.photo && q.startPhotoAlt}<div class="media">
								<GuidePhoto slug={data.photo} alt={q.startPhotoAlt} />
							</div>{:else if p.photo}<div class="media">
								<GuidePhoto slug={p.photo} alt="{p.entity.name} in {p.place.name}" />
							</div>{/if}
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
							{#if data.approachPhoto || data.interfaces.approach}<div class="media">
									{#if data.approachPhoto}<GuidePhoto
											slug={data.approachPhoto}
											alt={q.approach.heading}
										/>{/if}
									{@render controls('approach')}
								</div>{/if}
						</li>
					{/if}
					<li>
						<h3><GuideText text={q.taskHeading} refs={data.refs} /></h3>
						<p>
							{#if !q.approach && q.destination.key !== p.place.key}{q.task + ' in '}<EntityLink
									entity={q.destination}
								/>.{:else}<GuideText text={q.task} refs={data.refs} />{/if}
						</p>
						{#if q.materials.length}<Materials
								choice={!!q.alternativeStageKey}
								materials={q.materials}
								product={q.product}
							/>{/if}
						{#if (data.photo && !q.startPhotoAlt) || data.interfaces.task}<div class="media">
								{#if data.photo && !q.startPhotoAlt}<GuidePhoto
										slug={data.photo}
										alt={q.taskHeading}
									/>{/if}
								{@render controls('task')}
							</div>{/if}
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
							{#if photo || data.interfaces[stop.slug]}<div class="media">
									{#if photo}<GuidePhoto slug={photo} alt={stop.heading} />{/if}
									{@render controls(stop.slug)}
								</div>{/if}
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
						{#if q.alternativeFinish}<p>
								{q.alternativeFinish.eligible} can finish with <EntityLink
									entity={q.alternativeFinish.person}
								/> instead.
							</p>{/if}
						{#if data.interfaces.finish}<div class="media">{@render controls('finish')}</div>{/if}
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
					<div class="board">
						{#if data.boardPhoto}<GuidePhoto
								slug={data.boardPhoto}
								alt="{q.board.subject} assignment board"
							/>{/if}
						{@render controls('board')}
					</div>
				{/if}
				{#if data.teachers.length}
					<h3>Choose a teacher</h3>
					<Table label="College teachers">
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
					</Table>
				{/if}
			</Section>
		</OpenPage>
	</div>
</EntityPage>

<style>
	.giver {
		color: var(--text-muted);
	}
	/* Leave a full group break after the walkthrough while keeping the heading with its directions. */
	ol ~ h3 {
		margin-block-start: var(--gap-group-extra);
	}
	ol {
		padding: 0;
		counter-reset: step;
		list-style: none;
	}
	/* The board and what it shows stand beside each other, at the size of the pictures of the steps. */
	.board :global(img) {
		width: 100%;
	}
	.board {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-items: start;
		gap: var(--gap-block) var(--gap-page);
	}
	/* A step's words and its pictures stand side by side, so the next step is never far below. */
	li {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		grid-auto-rows: max-content;
		position: relative;
		gap: var(--gap-inline) var(--gap-page);
		padding: var(--inset-loose) 0 var(--inset-loose) var(--inset-step);
		counter-increment: step;
	}
	li > :global(*) {
		grid-column: 1;
	}
	li > .media {
		grid-column: 2;
		grid-row: 1 / span 12;
		display: grid;
		gap: var(--gap-block);
	}
	li:not(:has(> .media)) {
		grid-template-columns: minmax(0, var(--size-measure));
	}
	li + li {
		border-top: var(--border-width) solid var(--border);
	}
	li::before {
		content: counter(step);
		position: absolute;
		top: var(--inset-loose);
		left: 0;
		width: var(--size-icon-row);
		height: var(--size-icon-row);
		border-radius: var(--radius-round);
		background: var(--surface-raised);
		color: var(--gold);
		display: grid;
		place-items: center;
	}
	@media (width < 40rem) {
		.board {
			grid-template-columns: minmax(0, 1fr);
		}
		li,
		li:not(:has(> .media)) {
			grid-template-columns: minmax(0, 1fr);
		}
		li > .media {
			grid-column: 1;
			grid-row: auto;
		}
	}
</style>
