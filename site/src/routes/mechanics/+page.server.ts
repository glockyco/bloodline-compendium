import { readListPicture, readMechanicPicture } from '#lib/server/pictures.js';
import { readMechanics } from '#lib/server/data.js';

export async function load() {
	const index = await readMechanics();
	const pictures = await Promise.all(index.mechanics.map(({ slug }) => readMechanicPicture(slug)));
	return { picture: await readListPicture('mechanics'), pictures, index };
}
