<script lang="ts">
	import { alignSide } from '#lib/ui/align-side.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Section from '#lib/ui/Section.svelte';
	import LinkedText from '#lib/ui/LinkedText.svelte';
	import ExpandableList from '#lib/ExpandableList.svelte';
	import SeoHead from '#lib/SeoHead.svelte';
	import { formatNumber } from '#lib/format.js';
	import { kindCount } from '#lib/entities.js';
	let { data } = $props();
	const builds = (ids: number[]) =>
		ids
			.map((id) =>
				id === data.buildId && data.release ? `${data.release.title} (build ${id})` : `build ${id}`
			)
			.join(', ');
</script>

<SeoHead
	title="Known Issues | The Bloodline Compendium"
	description="Bugs in The Bloodline, each confirmed in the game, with what it affects and steps to reproduce it."
/>
<div data-pagefind-body>
	<header class="page-heading">
		<h1 data-pagefind-meta="title">Known Issues</h1>
		<p class="intro">
			Bugs in The Bloodline, each confirmed in the game, with what it affects and steps to reproduce
			it.
		</p>
	</header>
	<div class="text-layout" use:alignSide>
		{#if data.issues.length}<nav
				class="issue-index text-side panel"
				data-side
				aria-labelledby="issue-index"
			>
				<h2 id="issue-index">On This Page</h2>
				<ol>
					{#each data.issues as { issue } (issue.id)}<li>
							<a href={'#' + issue.id} title={issue.title}>{issue.title}</a>
						</li>{/each}
				</ol>
			</nav>{/if}
		<div class="sections text-main" data-main>
			{#each data.issues as { issue, affected } (issue.id)}
				<!-- Entity pages link the whole issue, so the anchor holds its heading and its surface. -->
				<div class="issue-anchor" id={issue.id}>
					<Section id={issue.id + '-title'} title={issue.title}>
						<div class="surface issue">
							<div class="field effect">
								{#if issue.effect}<p><LinkedText text={issue.effect} /></p>{/if}
								{#each issue.effectDetails ?? [] as detail (detail.label)}
									<p>
										<strong><LinkedText text={detail.label} />:</strong>
										<LinkedText text={detail.text} />
									</p>
								{/each}
							</div>
							{#if issue.workaround}<div class="field">
									<h3 class="field-label">Workaround</h3>
									<p><LinkedText text={issue.workaround} /></p>
								</div>{/if}
							{#if affected.length}<div class="field">
									<h3 class="field-label">
										Affected <span class="muted">{formatNumber(affected.length)}</span>
									</h3>
									<ExpandableList
										items={affected}
										initial={9}
										noun={kindCount(affected, data.kinds).many}
										label={issue.title}
										className="affected-list"
									>
										{#snippet row(entity)}<EntityLink {entity} icon />{/snippet}
									</ExpandableList>
								</div>{/if}
							<details class="disclosure">
								<summary>Steps to Reproduce</summary>
								<ol class="steps">
									{#each issue.steps as step, index (index)}<li>
											<LinkedText text={step.action} />
											<span class="step-result muted"><LinkedText text={step.result} /></span>
										</li>{/each}
								</ol>
							</details>
							<details class="disclosure" data-developer>
								<summary>For Developers</summary>
								<dl>
									<div class="field">
										<dt class="field-label">Cause</dt>
										<dd><LinkedText text={issue.cause} /></dd>
									</div>
									<div class="field">
										<dt class="field-label">Functions</dt>
										<dd>
											<ul class="citations">
												{#each issue.citations as citation (citation)}<li>
														<code>
															{#each citation.split(/(?<=[/:.])/) as part, index (index)}{part}<wbr
																/>{/each}
														</code>
													</li>{/each}
											</ul>
										</dd>
									</div>
									<div class="field">
										<dt class="field-label">Confirmed on</dt>
										<dd>{builds(issue.builds)}</dd>
									</div>
									{#if issue.reportUrl}<div class="field">
											<dt class="field-label">Report</dt>
											<dd><a href={issue.reportUrl}>Bug report</a></dd>
										</div>{/if}
								</dl>
							</details>
						</div>
					</Section>
				</div>
			{:else}
				<p>No known issues are recorded for this game release.</p>
			{/each}
		</div>
	</div>
</div>

<style>
	/* Each issue is one surface whose parts are labelled fields, spaced apart more than a label is from its
	   content. */
	.issue-index ol {
		display: grid;
		gap: var(--gap-inline);
		margin: 0;
		padding: 0;
		list-style: none;
	}
	/* Each title keeps one line in the side column and ends in an ellipsis where it is longer, with the whole
	   title on hover. Each issue shows its count under Affected. */
	.issue-index li {
		min-width: 0;
	}
	.issue-index a {
		display: block;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
	.text-layout {
		margin-top: var(--gap-section);
	}
	.issue {
		display: grid;
		gap: var(--gap-groups);
	}
	.field {
		display: grid;
		align-content: start;
		gap: var(--gap-line);
	}
	.field :is(p, dd, ol, ul) {
		margin: 0;
	}
	.step-result {
		display: block;
	}
	.steps {
		padding-left: var(--inset-loose);
	}
	/* Items sit in columns without bullets, each icon beside its name. */
	.issue :global(.affected-list) {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(var(--size-card-narrow), 1fr));
		gap: var(--gap-line) var(--gap-block);
		padding: 0;
		list-style: none;
	}
	.issue :global(.more-toggle) {
		display: block;
		padding-inline: 0;
	}
	dd {
		color: var(--text-soft);
	}
	.steps {
		margin: var(--gap-block) 0 0;
	}
	.disclosure dl {
		display: grid;
		gap: var(--gap-block);
		margin: var(--gap-block) 0 0;
	}
	/* A function path breaks after a slash, colon or dot, where each part of it ends, and inside a part that is wider
	   than a phone. */
	.citations {
		padding-left: var(--inset);
		overflow-wrap: anywhere;
	}
</style>
