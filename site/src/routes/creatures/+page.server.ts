import { creatureCardData } from '#lib/creatures/creature-card.js';
import { creatureLevels } from '#lib/creatures/levels.js';
import { readCreature, readCreatures } from '#lib/server/data.js';

export async function load() {
	const index = await readCreatures();
	const creatures = await Promise.all(
		index.creatures.map(async (creature) => {
			const { places, fight } = await readCreature(creature.slug);
			return {
				...creatureCardData(creature, fight),
				unconfirmed: Boolean(creature.unconfirmed),
				drops: creature.drops,
				placeNames: [...new Set(places.map(({ name }) => name))],
				levels: creatureLevels(fight)
			};
		})
	);
	return { creatures };
}
