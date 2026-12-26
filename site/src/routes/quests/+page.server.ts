import { directory, questPhoto } from '#lib/server/guides.js';

export async function load() {
	const { quests } = await directory();
	return {
		entries: await Promise.all(
			quests.map(async (quest) => ({
				entity: quest.entity,
				previous: quest.previous,
				giver: quest.person.entity.name,
				town: quest.person.place,
				photo: await questPhoto(quest)
			}))
		)
	};
}
