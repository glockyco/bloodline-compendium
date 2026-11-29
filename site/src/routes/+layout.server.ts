import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { lowestLevel } from '#lib/creatures/levels.js';
import { firstPortrait } from '#lib/creatures/portrait.js';
import { readBuild, readCreatures, readKinds, readLinks } from '#lib/server/data.js';
import type { CreaturePortrait } from '#lib/site-data.js';

async function sceneSlugs(kind: 'places' | 'events') {
	const data = process.env.BLOODLINE_SITE_DATA;
	if (!data) return [];
	try {
		return (await readdir(resolve(data, `../renders/${kind}`), { withFileTypes: true }))
			.filter((entry) => entry.isFile() && entry.name.endsWith('.webp'))
			.map((entry) => entry.name.slice(0, -5));
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
		return [];
	}
}

export async function load() {
	const [build, kinds, links, creatures, places, events] = await Promise.all([
		readBuild(),
		readKinds(),
		readLinks(),
		readCreatures(),
		sceneSlugs('places'),
		sceneSlugs('events')
	]);
	const creaturePortraits: Record<string, CreaturePortrait | null> = Object.fromEntries(
		creatures.creatures.map((creature) => [creature.slug, firstPortrait(creature)])
	);
	const creatureLevels: Record<string, number> = {};
	for (const creature of creatures.creatures) {
		const level = lowestLevel(creature.fight)?.level;
		if (level != null) creatureLevels[creature.slug] = level;
	}
	return {
		release: build.release,
		kinds,
		links,
		creaturePortraits,
		creatureLevels,
		sceneSlugs: { places, events }
	};
}
