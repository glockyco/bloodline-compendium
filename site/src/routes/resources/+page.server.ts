import { readListPicture } from '#lib/server/pictures.js';
import { readResources } from '#lib/server/data.js';

export async function load() {
	return { picture: await readListPicture('resources'), index: await readResources() };
}
