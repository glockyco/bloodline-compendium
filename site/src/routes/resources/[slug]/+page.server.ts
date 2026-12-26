import { relatedGuides } from '#lib/server/guides.js';
import { readResource, readResources } from '#lib/server/data.js';
import { readResourceScene } from '#lib/server/pictures.js';
import { entityRoute } from '#lib/server/entity-route.js';

export const { entries, load } = entityRoute({
	name: 'Resource',
	index: readResources,
	slugs: (index) => index.resources.map((resource) => resource.slug),
	load: async (slug) => {
		const [related, resource] = await Promise.all([
			relatedGuides('resource', slug),
			readResource(slug)
		]);
		return {
			related,
			resource,
			scene: await readResourceScene(resource.places.map(({ place }) => place.slug))
		};
	}
});
