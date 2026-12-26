import { entityRoute } from '#lib/server/entity-route.js';
import { guideReferences, directory, profileQuests } from '#lib/server/guides.js';
import { readPersonScene } from '#lib/server/pictures.js';
import { readGuides } from '#lib/server/data.js';
export const { entries, load } = entityRoute({
	name: 'Person',
	index: directory,
	slugs: (d) => d.people.map((p) => p.entity.slug!),
	load: async (slug, d) => {
		const person = d.people.find((p) => p.entity.slug === slug)!;
		const { people, quests } = await readGuides();
		const shop = people.find((p) => p.entity.slug === slug)!;
		const examiner = shop.lesson
			? quests.find((q) => q.entity.key === shop.lesson?.admission.key)!.giver
			: null;
		return {
			refs: await guideReferences(slug),
			person,
			scene: await readPersonScene(person),
			shop,
			examiner,
			quests: profileQuests(quests, person.entity.key)
		};
	}
});
