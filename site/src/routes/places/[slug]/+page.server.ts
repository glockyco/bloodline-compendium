import { readCreatureReferences, readIndex, readPlace, readPlaces } from '#lib/server/data.js';
import { entityRoute } from '#lib/server/entity-route.js';

export const { entries, load } = entityRoute({
	name: 'Place',
	index: readPlaces,
	slugs: (index) => index.places.map((place) => place.slug),
	// The item categories name the breakdown's kinds in the plural the item list uses, such as Weapons.
	load: async (slug) => {
		const [place, index] = await Promise.all([readPlace(slug), readIndex()]);
		const creatures = new Set<string>();
		for (const group of place.groups)
			for (const { entity } of group.things)
				if (entity.kind === 'creature' && entity.slug) creatures.add(entity.slug);
		return {
			place,
			categories: index.categories.map(({ slug, plural }) => ({ slug, plural })),
			creatureReferences: await readCreatureReferences(creatures)
		};
	}
});
