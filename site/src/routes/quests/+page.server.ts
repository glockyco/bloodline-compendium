import { readListPicture, readPlaceScene } from '#lib/server/pictures.js';
import { directory } from '#lib/server/guides.js';
export async function load() {
	const { quests } = await directory();
	return {
		picture: await readListPicture('quests'),
		entries: await Promise.all(
			quests.map(async (quest) => ({
				...quest,
				scene: (await readPlaceScene([quest.scene]))?.src ?? null
			}))
		)
	};
}
