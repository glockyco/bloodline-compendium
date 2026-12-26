import { readMechanicPicture } from '#lib/server/pictures.js';
import { readMechanics } from '#lib/server/data.js';

export async function load() {
	const { mechanics } = await readMechanics();
	return {
		mechanics: await Promise.all(
			mechanics.map(async ({ key, name, slug }) => ({
				key,
				name,
				slug,
				photo: await readMechanicPicture(slug)
			}))
		)
	};
}
