import { relatedGuides } from '#lib/server/guides.js';
import { itemUseRow } from '#lib/items/acquisition.js';
import {
	readCreatureSourceReferences,
	readIndex,
	readItem,
	readSharedMerchantNames
} from '#lib/server/data.js';
import { entityRoute } from '#lib/server/entity-route.js';
import type { ItemPage } from '#lib/site-data.js';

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
			creatureReferences,
			// Only the names this page's sources use, so the page data stays small.
			sharedMerchantNames: shared.filter((name) => names.has(name))
		};
	}
});
