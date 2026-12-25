<script lang="ts">
	import { page } from '$app/state';
	import Conditions from '#lib/Conditions.svelte';
	import { formatNumber, plural } from '#lib/format.js';
	import { formatAmount } from '#lib/items/acquisition.js';
	import type { Source } from '#lib/site-data.js';
	import Chance from '#lib/ui/Chance.svelte';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Hint from '#lib/ui/Hint.svelte';
	import LinkedText from '#lib/ui/LinkedText.svelte';
	import CreatureBust from '#lib/creatures/CreatureBust.svelte';

	let {
		rows,
		preview
	}: {
		rows: { source: Source; id: string; relationIds?: string[]; reasons?: string[] }[];
		preview?: { limit: number; shown: boolean };
	} = $props();
	const visible = $derived(preview && !preview.shown ? rows.slice(0, preview.limit) : rows);
</script>

<ul class="sources" aria-label="Creature sources and chances">
	{#each visible as { source, id, relationIds, reasons }, index (id)}
		{@const places = [...new Map(source.places.map((place) => [place.name, place])).values()]}
		{@const events = source.events ?? []}
		{@const locations = [
			places.length ? plural(places.length, 'place', 'places') : '',
			events.length ? plural(events.length, 'event', 'events') : ''
		]
			.filter(Boolean)
			.join(' and ')}
		{@const creature = page.data.creatureReferences?.[source.entity.slug ?? '']}
		{@const level = creature?.level}
		<li
			{id}
			class:more={preview !== undefined && index >= preview.limit}
			data-relation-id={relationIds?.[0] ?? source.relationId}
			data-relation-direction="incoming"
		>
			{#each relationIds?.slice(1) ?? [] as relationId (relationId)}<span
					data-relation-id={relationId}
					data-relation-direction="incoming"
				></span>{/each}
			<div class="source">
				<CreatureBust image={creature?.portrait ?? null} size="var(--size-icon-list)" />
				<div class="identity">
					<EntityLink entity={source.entity} />
					<div class="metadata">
						<!-- A civilian's level changes nothing about its pocket. -->
						{#if source.kind !== 'pickpocketing'}
							{#if level != null}<span>Level {formatNumber(level)}+</span>{:else}<span>
									Level unknown
								</span>{/if}
							<span aria-hidden="true">&nbsp;·&nbsp;</span>
						{/if}
						{#if !locations}<span>Location unknown</span>{:else}
							<details>
								<summary>in {locations}</summary>
								<div class="place-links">
									{#each places as place (place.name)}<EntityLink entity={place} />{/each}
									{#each events as event (event.name)}<EntityLink entity={event.page}>
											{event.name}
										</EntityLink>{/each}
								</div>
							</details>
						{/if}
					</div>
					{#each source.triggers ?? [] as trigger (trigger)}<p class="trigger">
							<LinkedText text={trigger} />
						</p>{/each}
					{#if source.conditions.length || source.notes.length || reasons?.length}
						<details class="extra">
							<summary>Details <span class="sr-only">for {source.entity.name}</span></summary>
							<div class="place-links">
								<Conditions conditions={source.conditions} />
								{#each [...new Set([...(reasons ?? []), ...source.notes])] as note (note)}<p>
										{note}
									</p>{/each}
							</div>
						</details>
					{/if}
				</div>
				<div class="chance">
					{#if source.odds?.chance != null}<Chance
							min={source.odds.chance}
							max={source.odds.highestChance ?? source.odds.chance}
							id={`${id}-odds`}
						/>
					{:else if source.odds?.unknown}<Hint
							text="Unknown"
							hint={source.odds.unknown}
							id={`${id}-odds`}
							soft
						/>
					{:else}Unknown{/if}
					{#if source.amount && (source.amount.min !== 1 || source.amount.max !== 1)}<small>
							{formatAmount(source.amount)} items
						</small>{/if}
				</div>
			</div>
		</li>
	{/each}
</ul>

<style>
	.sources {
		margin: 0;
		padding: 0;
		list-style: none;
		border: var(--border-width) solid var(--border);
		border-radius: var(--radius-2);
		background: var(--surface-panel);
	}
	li {
		padding: var(--inset-cell) var(--inset);
	}
	li + li {
		border-top: var(--border-width) solid var(--border);
	}
	.source {
		display: grid;
		grid-template-columns: auto minmax(0, 1fr) auto;
		gap: var(--gap-inline);
		align-items: center;
	}
	.identity {
		position: relative;
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		column-gap: var(--gap-inline);
	}
	.metadata,
	.extra,
	.chance small {
		color: var(--text-muted);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.trigger {
		flex-basis: 100%;
		margin: 0;
		color: var(--text-muted);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.metadata details {
		display: inline;
	}
	summary {
		cursor: pointer;
	}
	.metadata summary {
		display: inline;
		text-decoration: underline dotted;
		text-underline-offset: var(--underline-offset);
	}
	.place-links {
		position: absolute;
		top: var(--position-below);
		left: 0;
		z-index: var(--layer-tooltip);
		display: grid;
		justify-items: start;
		gap: var(--gap-line);
		width: max-content;
		max-width: var(--size-card-narrow);
		max-height: var(--size-facet-values);
		overflow: auto;
		padding: var(--inset-cell);
		border: var(--border-width) solid var(--border-control);
		border-radius: var(--radius-2);
		background: var(--surface-raised);
		box-shadow: var(--shadow-raised);
	}
	.chance {
		text-align: right;
		white-space: nowrap;
		font-weight: var(--weight-strong);
		font-variant-numeric: tabular-nums;
	}
	.chance small {
		margin: 0;
	}
	.extra p {
		margin: var(--gap-line) 0 0;
	}
	@media (width < 40rem) {
		.identity {
			display: grid;
			justify-items: start;
			overflow-wrap: anywhere;
		}
	}
</style>
