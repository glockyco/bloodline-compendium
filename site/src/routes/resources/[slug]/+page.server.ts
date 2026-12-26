import { relatedGuides } from '#lib/server/guides.js';
import { readResource, readResources, readSceneSlugs } from '#lib/server/data.js';
import { entityRoute } from '#lib/server/entity-route.js';

export const { entries, load } = entityRoute({
	name: 'Resource',
	index: readResources,
	slugs: (index) => index.resources.map((resource) => resource.slug),
	load: async (slug) => {
		const [related, resource, scenes] = await Promise.all([
			relatedGuides('resource', slug),
			readResource(slug),
			readSceneSlugs('places')
		]);
		const scene =
			resource.places
				.map(({ place }) => place.slug)
				.find((place) => place && scenes.includes(place)) ?? null;
		return { related, resource, scene, sceneSlugs: { places: scene ? [scene] : [], events: [] } };
	}
});
