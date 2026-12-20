import { entityRoute } from '#lib/server/entity-route.js';
import { directory } from '#lib/server/guides.js';
import { readGuides } from '#lib/server/data.js';
export const { entries, load } = entityRoute({
	name: 'Quest',
	index: directory,
	slugs: (d) => d.quests.map((q) => q.entity.slug!),
	load: async (slug, d) => {
		const { person, scene, finish, detail, photo, approachPhoto, stopPhotos } = d.quests.find(
			(q) => q.entity.slug === slug
		)!;
		const { quests } = await readGuides();
		const quest = quests.find((q) => q.entity.slug === slug)!;
		return {
			person,
			finish,
			detail,
			photo,
			approachPhoto,
			stopPhotos,
			scene,
			quest,
			next: quests.filter((q) => q.previous?.key === quest.entity.key).map((q) => q.entity)
		};
	}
});
