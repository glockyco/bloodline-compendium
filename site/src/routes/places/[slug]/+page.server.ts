import { placeGuides, readPortraits } from '#lib/server/guides.js';
import {
	readCreatureReferences,
	readIndex,
	readPlace,
	readPlaces,
	readResources
} from '#lib/server/data.js';
import { readPlaceScene } from '#lib/server/pictures.js';
import { entityRoute } from '#lib/server/entity-route.js';

export const { entries, load } = entityRoute({
	name: 'Place',
	index: readPlaces,
	slugs: (index) => index.places.map((place) => place.slug),
	// The item categories name the breakdown's kinds in the plural the item list uses, such as Weapons.
	load: async (slug) => {
		const [place, index, { resources }] = await Promise.all([
			readPlace(slug),
			readIndex(),
			readResources()
		]);
		const creatures = new Set<string>();
		for (const group of place.groups)
			for (const { entity } of group.things)
				if (entity.kind === 'creature' && entity.slug) creatures.add(entity.slug);
		const guides = await placeGuides(slug);
		return {
			guides,
			place,
			categories: index.categories.map(({ slug, plural }) => ({ slug, plural })),
			portraits: await readPortraits(
				place.groups.flatMap((group) => group.things.map(({ entity }) => entity))
			),
			resourceIcons: Object.fromEntries(
				place.groups
					.flatMap((group) => group.things)
					.flatMap(({ entity }) => {
						const icon = resources.find((resource) => resource.key === entity.key)?.icon;
						return icon ? [[entity.key, icon]] : [];
					})
			),
			creatureReferences: await readCreatureReferences(creatures, true),
			scene: await readPlaceScene([slug])
		};
	}
});
