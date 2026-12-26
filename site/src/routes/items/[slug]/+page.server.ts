import { relatedGuides } from '#lib/server/guides.js';
import { itemUseRow } from '#lib/items/acquisition.js';
import { compareParts, partPreview, partRows, startLevel, weaponsWith } from '#lib/items/parts.js';
import {
	readCrafting,
	readCreatureSourceReferences,
	readIndex,
	readItem,
	readSharedMerchantNames
} from '#lib/server/data.js';
import { entityRoute } from '#lib/server/entity-route.js';
import type { ItemPage } from '#lib/site-data.js';

/** The weapons a part goes into and how its figures compare, by the key of the page's version that is the part. */
async function partData(versions: ItemPage[]) {
	const { parts, weapons } = await readCrafting();
	return Object.fromEntries(
		versions.flatMap((version) => {
			const part = parts.find((entry) => entry.item.key === version.key);
			if (!part) return [];
			const rows = partRows(parts, part.kind);
			const own = rows.find((row) => row.key === version.key);
			return [
				[
					version.key,
					{
						kind: part.kind,
						// Every part of a kind needs the same profession, which one without a recipe does not name.
						profession:
							parts.find((entry) => entry.kind === part.kind && entry.profession)?.profession
								?.name ?? null,
						weapons: weaponsWith(part.kind, weapons),
						own: own ?? null,
						level: own ? startLevel(own, rows) : null,
						comparison: own ? compareParts(own, rows, startLevel(own, rows), partPreview) : null
					}
				]
			];
		})
	);
}

function pageVersion(item: ItemPage) {
	return { ...item, relations: [], uses: item.uses.map(itemUseRow) };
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
			parts: await partData(versions),
			creatureReferences,
			// Only the names this page's sources use, so the page data stays small.
			sharedMerchantNames: shared.filter((name) => names.has(name))
		};
	}
});
