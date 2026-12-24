import { readListPicture } from '#lib/server/pictures.js';
import { readProfessions } from '#lib/server/data.js';

export async function load() {
	return { picture: await readListPicture('professions'), index: await readProfessions() };
}
