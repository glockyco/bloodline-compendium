import { placeGuides, guideReferences } from '#lib/server/guides.js';
import {
	readCreatureReferences,
	readIndex,
	readPlace,
	readPlaces,
	readSceneSlugs
} from '#lib/server/data.js';
import { entityRoute } from '#lib/server/entity-route.js';

export const { entries, load } = entityRoute({
	name: 'Place',
	index: readPlaces,
	slugs: (index) => index.places.map((place) => place.slug),
	// The item categories name the breakdown's kinds in the plural the item list uses, such as Weapons.
	load: async (slug) => {
		const [place, index, scenes] = await Promise.all([
			readPlace(slug),
			readIndex(),
			readSceneSlugs('places')
		]);
		const creatures = new Set<string>();
		for (const group of place.groups)
			for (const { entity } of group.things)
				if (entity.kind === 'creature' && entity.slug) creatures.add(entity.slug);
		const guides = await placeGuides(slug);
		const references = await Promise.all(
			guides.jobs.map(async (job) =>
				(await guideReferences(job.entity.slug!)).filter((ref) => job.summary.includes(ref.name))
			)
		);
		return {
			guides,
			references: references.flat(),
			place,
			categories: index.categories.map(({ slug, plural }) => ({ slug, plural })),
			creatureReferences: await readCreatureReferences(creatures),
			sceneSlugs: { places: scenes.filter((scene) => scene === slug), events: [] }
		};
	}
});
