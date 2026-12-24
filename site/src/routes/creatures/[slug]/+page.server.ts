import { relatedGuides } from '#lib/server/guides.js';
import { readCreature, readCreatures, readSceneSlugs } from '#lib/server/data.js';
import { entityRoute } from '#lib/server/entity-route.js';

export const { entries, load } = entityRoute({
	name: 'Creature',
	index: readCreatures,
	slugs: (index) => index.creatures.map((creature) => creature.slug),
	load: async (slug) => {
		const [creature, places, events, grounds] = await Promise.all([
			readCreature(slug),
			readSceneSlugs('places'),
			readSceneSlugs('events'),
			readSceneSlugs('grounds')
		]);
		return {
			related: await relatedGuides('creature', slug),
			creature,
			sceneSlugs: {
				places: places.filter((slug) => creature.places.some((place) => place.slug === slug)),
				grounds: grounds.filter((slug) => creature.places.some((place) => place.slug === slug)),
				events: events.filter((slug) =>
					creature.events.some((event) => event.page.fragment === slug)
				)
			}
		};
	}
});
