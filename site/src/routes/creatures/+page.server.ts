import { readListPicture } from '#lib/server/pictures.js';
import { creatureCardData } from '#lib/creatures/creature-card.js';
import { creatureLevels } from '#lib/creatures/levels.js';
import { readCreature, readCreatures } from '#lib/server/data.js';

export async function load() {
	const index = await readCreatures();
	const knownPlaces = new Set<string>();
	const creatures = await Promise.all(
		index.creatures.map(async (creature) => {
			const { places, fight } = await readCreature(creature.slug);
			const placeNames = new Set<string>();
			for (const { key, name } of places) {
				knownPlaces.add(key ?? name);
				placeNames.add(name);
			}
			return {
				...creatureCardData(creature, fight),
				unconfirmed: Boolean(creature.unconfirmed),
				drops: creature.drops,
				placeNames: [...placeNames],
				levels: creatureLevels(fight)
			};
		})
	);
	return { picture: await readListPicture('creatures'), creatures, placeCount: knownPlaces.size };
}
