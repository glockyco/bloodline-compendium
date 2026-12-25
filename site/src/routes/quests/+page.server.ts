import { readListPicture } from '#lib/server/pictures.js';
import { directory } from '#lib/server/guides.js';
export async function load() {
	return { picture: await readListPicture('quests'), entries: (await directory()).quests };
}
