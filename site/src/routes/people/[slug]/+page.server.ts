import { entityRoute } from '#lib/server/entity-route.js';
import { directory } from '#lib/server/guides.js';
import { readGuides } from '#lib/server/data.js';
export const { entries, load } = entityRoute({
	name: 'Person',
	index: directory,
	slugs: (d) => d.people.map((p) => p.entity.slug!),
	load: async (slug, d) => {
		const person = d.people.find((p) => p.entity.slug === slug)!;
		const { people, quests } = await readGuides();
		return {
			person,
			shop: people.find((p) => p.entity.slug === slug)!,
			quests: quests.filter(
				(q) => q.giver.key === person.entity.key || q.finisher?.key === person.entity.key
			)
		};
	}
});
