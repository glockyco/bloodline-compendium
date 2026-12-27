import { readProfessions } from '#lib/server/data.js';
import { readProfessionScene } from '#lib/server/pictures.js';

export async function load() {
	const { professions } = await readProfessions();
	return {
		professions: await Promise.all(
			professions.map(async ({ key, name, slug, count }) => ({
				key,
				name,
				slug,
				count,
				photo: (await readProfessionScene(slug))?.src ?? null
			}))
		)
	};
}
