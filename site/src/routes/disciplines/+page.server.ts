import { readListPicture } from '#lib/server/pictures.js';
import { readDisciplines } from '#lib/server/data.js';

export async function load() {
	return { picture: await readListPicture('disciplines'), index: await readDisciplines() };
}
