import { guideLinks } from '#lib/server/guides.js';
import { readGuides } from '#lib/server/data.js';
import { readBuild, readKinds, readLinks } from '#lib/server/data.js';

export async function load() {
	const [build, kinds, links] = await Promise.all([readBuild(), readKinds(), readLinks()]);
	return { guideLinks: guideLinks(await readGuides()), release: build.release, kinds, links };
}
