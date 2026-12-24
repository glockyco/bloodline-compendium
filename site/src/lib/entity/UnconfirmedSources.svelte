<script lang="ts">
	import { creatureKinds } from '#lib/items/acquisition.js';
	import RelationTable from '#lib/RelationTable.svelte';
	import Conditions from '#lib/Conditions.svelte';
	import Ingredients from '#lib/items/Ingredients.svelte';
	import { sourceHeadings } from '#lib/labels.js';
	import EntityLink from '#lib/ui/EntityLink.svelte';
	import Section from '#lib/ui/Section.svelte';
	import type { Source } from '#lib/site-data.js';
	import { scopeReasons } from './reason-scope.js';
	import CreatureSources from './CreatureSources.svelte';
	import SourcePreview from './SourcePreview.svelte';
	/** The ways to get an entity that only the game files name, each with the reason it is not a way in the world. */
	let {
		sources,
		idPrefix = '',
		itemPage = false
	}: { sources: Source[]; idPrefix?: string; itemPage?: boolean } = $props();
	// How much a spot gives before it regrows is no reason, unless it gives nothing.
	const reasonsOf = (source: Source) => [
		...source.notes.filter((note) => !/^Gives up to [1-9]/.test(note)),
		...source.conditions
			.filter((condition) => condition.kind === 'unknown')
			.map((condition) => condition.label + '.')
	];
	const requirements = (source: Source) =>
		source.conditions.filter((condition) => condition.kind !== 'unknown');
	// Sources that read the same share a row, which keeps each source's relation.
	const scoped = $derived.by(() => {
		const rows: { key: string; source: Source; relationIds: string[] }[] = [];
		for (const source of sources) {
			if (!source.unconfirmed) continue;
			const key = JSON.stringify([
				source.kind,
				source.name,
				source.places.map((place) => place.name),
				requirements(source),
				reasonsOf(source)
			]);
			const row = rows.find((other) => other.key === key);
			if (row) row.relationIds.push(source.relationId);
			else rows.push({ key, source, relationIds: [source.relationId] });
		}
		return scopeReasons(rows, ({ source }) => reasonsOf(source));
	});
	const layouts = $derived.by(() => {
		const creatures: {
			source: Source;
			id: string;
			relationIds: string[];
			reasons: string[];
		}[] = [];
		const table: ((typeof scoped.rows)[number] & { id: string })[] = [];
		let band: string[] | null = null;
		let needsHeading = false;
		for (const [index, entry] of scoped.rows.entries()) {
			const id = `${idPrefix}unconfirmed-source-${index + 1}`;
			if (entry.band) {
				band = entry.band;
				needsHeading = true;
			}
			const { source, relationIds } = entry.row;
			if (creatureKinds.has(source.kind) && source.entity?.kind === 'creature') {
				creatures.push({
					source,
					id,
					relationIds,
					reasons: entry.reasons.length ? entry.reasons : (band ?? [])
				});
			} else {
				table.push({ ...entry, id, band: needsHeading ? band : null });
				needsHeading = false;
			}
		}
		return { creatures, table };
	});
</script>

{#if scoped.rows.length}<Section
		id={idPrefix + 'only-in-game-files'}
		title="Only in the Game Files"
		count={scoped.rows.length}
		line={scoped.lines.join(' ')}
	>
		<SourcePreview label="Only in the Game Files" count={scoped.rows.length} enabled={itemPage}>
			{#snippet children(preview)}
				{@const tablePreview = preview && {
					...preview,
					limit: Math.max(0, preview.limit - layouts.creatures.length)
				}}
				{#if layouts.creatures.length}
					<CreatureSources rows={layouts.creatures} {preview} />
				{/if}
				{#if layouts.table.length && (!tablePreview || tablePreview.limit || tablePreview.shown)}
					<RelationTable
						items={layouts.table}
						label="Only in the Game Files"
						headings={['Interaction']}
						numeric={false}
						embeddedPreview={tablePreview}
					>
						{#snippet row({ row: { source, relationIds }, reasons, band, id })}{#if band}<tr
									class="group-heading"
								>
									<th scope="colgroup">
										{#each band as reason (reason)}<span class="band-reason">{reason}</span>{/each}
									</th>
								</tr>{/if}<tr
								{id}
								data-relation-id={relationIds.join(' ')}
								data-relation-direction="incoming"
							>
								<td>
									<p class="method">{sourceHeadings[source.kind]}</p>
									<span class="relation-name">
										<EntityLink entity={source.entity}>{source.name}</EntityLink>
									</span>
									<Conditions conditions={requirements(source)} />
									<!-- Nobody has tried a recipe that its station does not list, so its ingredients let a reader try. -->
									{#if source.inputs.length}<Ingredients inputs={source.inputs} inline />{/if}
									{#if source.places.length}<p class="source-places">
											{#each source.places as place, index (index)}{index ? ', ' : ''}<EntityLink
													entity={place}
												/>{/each}
										</p>{/if}{#each reasons as reason (reason)}<p class="source-places">
											{reason}
										</p>{/each}
								</td>
							</tr>{/snippet}
					</RelationTable>
				{/if}
			{/snippet}
		</SourcePreview>
	</Section>{/if}

<style>
	.method {
		margin: 0;
		color: var(--text-muted);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.band-reason {
		display: block;
	}
</style>
