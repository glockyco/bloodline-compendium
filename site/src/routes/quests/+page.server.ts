import { directory } from '#lib/server/guides.js';
export async function load() {
	return { entries: (await directory()).quests };
}
