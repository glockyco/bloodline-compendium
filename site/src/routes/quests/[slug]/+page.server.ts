import { readPlaceScene } from '#lib/server/pictures.js';
import { entityRoute } from '#lib/server/entity-route.js';
import { guideReferences, directory } from '#lib/server/guides.js';
import { guideInterfaces, readGuides } from '#lib/server/data.js';
export const { entries, load } = entityRoute({
	name: 'Quest',
	index: directory,
	slugs: (d) => d.quests.map((q) => q.entity.slug!),
	load: async (slug, d) => {
		const { person, scene, finish, detail, photo, boardPhoto, approachPhoto, stopPhotos } =
			d.quests.find((q) => q.entity.slug === slug)!;
		const { quests, people } = await readGuides();
		const quest = quests.find((q) => q.entity.slug === slug)!;
		return {
			refs: await guideReferences(slug),
			interfaces: await guideInterfaces(quest),
			person,
			finish,
			detail,
			photo,
			boardPhoto,
			approachPhoto,
			stopPhotos,
			scene: await readPlaceScene([scene]),
			quest,
			teachers: people
				.flatMap(({ entity, role, lesson }) =>
					lesson?.admission.key === quest.entity.key
						? [
								{
									entity,
									role,
									title: lesson.title,
									route: quests.find(
										(q) => q.entity.key === lesson.stageKey && q.giver.key === entity.key
									)?.entity
								}
							]
						: []
				)
				.sort((a, b) => a.role.localeCompare(b.role)),
			next: quests.filter((q) => q.previous?.key === quest.entity.key).map((q) => q.entity)
		};
	}
});
