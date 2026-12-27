import { readPortraits, relatedGuides } from '#lib/server/guides.js';
import { itemUseRow } from '#lib/items/acquisition.js';
import {
	compare,
	comparisonPreview,
	itemKind,
	itemRows,
	partKind,
	partRows,
	startLevel,
	weaponsWith,
	type ComparisonKind,
	type ComparisonRow
} from '#lib/items/comparison.js';
import {
	readCrafting,
	readCreatureSourceReferences,
	readIndex,
	readItem,
	readSharedMerchantNames
} from '#lib/server/data.js';
import { readItemScene } from '#lib/server/pictures.js';
import { entityRoute } from '#lib/server/entity-route.js';
import type { ItemPage } from '#lib/site-data.js';

function comparison(kind: ComparisonKind, rows: ComparisonRow[], key: string, profession?: string) {
	const own = rows.find((row) => row.key === key);
	if (!own || rows.length < 2) return null;
	const start = kind.byLevel ? startLevel(own, rows) : 0;
	return {
		own,
		kind,
		profession,
		start,
		first: compare(own, rows, kind, start, comparisonPreview)
	};
}

/** How each version of the page compares with others of its kind and, for a part, the weapons it goes into. */
async function comparisons(versions: ItemPage[]) {
	const [{ parts, weapons }, { items }] = await Promise.all([readCrafting(), readIndex()]);
	return Object.fromEntries(
		versions.map((version) => {
			const part = parts.find((entry) => entry.item.key === version.key);
			if (part) {
				// Every part of a kind needs the same profession, which one without a recipe does not name.
				const profession = parts.find((entry) => entry.kind === part.kind && entry.profession)
					?.profession?.name;
				return [
					version.key,
					{
						weapons: weaponsWith(part.kind, weapons),
						comparison: comparison(
							partKind(part.kind),
							partRows(parts, part.kind),
							version.key,
							profession
						)
					}
				];
			}
			const listed = items.find((item) => item.key === version.key);
			const kind = listed && itemKind(listed);
			return [
				version.key,
				{
					weapons: [],
					comparison: kind
						? comparison(kind, itemRows(items, kind, version.key), version.key)
						: null
				}
			];
		})
	);
}

/**
 * An ingot has hundreds of uses in a handful of professions. The uses share one object per profession, which the page
 * data then carries once instead of once per use.
 */
function pageVersion(item: ItemPage) {
	const professions = new Map<string | null, ItemPage['uses'][number]['profession']>();
	const uses = item.uses.map((use) => {
		const row = itemUseRow(use);
		if (!row.profession) return row;
		if (!professions.has(row.profession.key)) professions.set(row.profession.key, row.profession);
		return { ...row, profession: professions.get(row.profession.key) };
	});
	return { ...item, relations: [], uses };
}

export const { entries, load } = entityRoute({
	name: 'Item',
	index: readIndex,
	slugs: (index) => index.items.map((item) => item.slug),
	load: async (slug) => {
		// The page renders every relation from its sources and uses, so the relation list stays out of its data.
		const item = await readItem(slug);
		const versions = [item, ...item.versions];
		const [shared, creatureReferences] = await Promise.all([
			readSharedMerchantNames(),
			readCreatureSourceReferences(versions)
		]);
		const names = new Set(
			versions.flatMap((version) => version.sources.map((source) => source.name))
		);
		return {
			related: await relatedGuides('item', slug),
			item: {
				...pageVersion(item),
				versions: item.versions.map(pageVersion)
			},
			comparisons: await comparisons(versions),
			scenes: Object.fromEntries(
				await Promise.all(
					versions.map(async (version) => [version.key, await readItemScene(version)] as const)
				)
			),
			creatureReferences,
			portraits: await readPortraits(
				versions.flatMap((version) => version.sources.map((source) => source.entity))
			),
			// Only the names this page's sources use, so the page data stays small.
			sharedMerchantNames: shared.filter((name) => names.has(name))
		};
	}
});
