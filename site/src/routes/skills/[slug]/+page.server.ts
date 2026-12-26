import { readCreatureSourceReferences, readSkill, readSkills } from '#lib/server/data.js';
import { readSkillScene } from '#lib/server/pictures.js';
import { entityRoute } from '#lib/server/entity-route.js';

export const { entries, load } = entityRoute({
	name: 'Skill',
	index: readSkills,
	slugs: (index) => index.skills.map((skill) => skill.slug),
	load: async (slug, index) => {
		const row = index.skills.find((skill) => skill.slug === slug)!;
		// The heading links the skill's category in the list, as an item's heading links its own.
		const category = index.categories.find((category) => category.slug === row.category)!;
		// The page renders its sources, so the relation list stays out of its data.
		const skill = await readSkill(slug);
		return {
			skill: { ...skill, relations: [] },
			creatureReferences: await readCreatureSourceReferences([skill, ...skill.versions], true),
			category: { slug: category.slug, name: category.name },
			scene: await readSkillScene(skill, category.slug)
		};
	}
});
