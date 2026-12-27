import { entityRoute } from '#lib/server/entity-route.js';
import { guideReferences, directory, profileQuests, questPhoto } from '#lib/server/guides.js';
import { readPersonScene } from '#lib/server/pictures.js';
import { readGuides } from '#lib/server/data.js';
import type { GuideIndex } from '#lib/site-data.js';

/** What a person does in a quest. */
function questPart(quest: GuideIndex['quests'][number], key: string | null): string {
	if (quest.giver.key === key)
		return quest.finisher || quest.autoCompletes ? 'Starts here' : 'Starts and ends here';
	return quest.alternativeFinish?.person.key === key
		? `Ends here for ${quest.alternativeFinish.eligible.toLowerCase()}`
		: 'Ends here';
}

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
			quests: await Promise.all(
				profileQuests(quests, person.entity.key).map(async (quest) => ({
					entity: quest.entity,
					line: questPart(quest, person.entity.key),
					photo: await questPhoto(d.quests.find((entry) => entry.entity.key === quest.entity.key)!),
					opensShop: quest.opensShop && quest.giver.key === person.entity.key,
					finisher: quest.finisher
				}))
			),
			// The first lesson that a quest of this teacher teaches needs no text of its own here.
			guided: quests.some(
				(quest) =>
					quest.giver.key === person.entity.key && quest.entity.key === shop.lesson?.stageKey
			)
		};
	}
});
