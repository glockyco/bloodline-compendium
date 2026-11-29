import type { CreatureLevel, CreaturePortrait, CreatureSummary } from '#lib/site-data.js';
import { lowestLevel } from './levels.js';
import { firstPortrait } from './portrait.js';

export interface CreatureCardData {
	key: string;
	slug: string;
	name: string;
	places: number;
	image: CreaturePortrait | null;
	vitals: { level: CreatureLevel; armor: number | null; guard: number | null } | null;
}

export function creatureCardData(
	creature: CreatureSummary,
	fight = creature.fight
): CreatureCardData {
	const level = lowestLevel(fight);
	const variant = level && fight?.variants.find(({ levels }) => levels?.rows[0] === level);
	return {
		key: creature.key,
		slug: creature.slug,
		name: creature.name,
		places: creature.places,
		image: firstPortrait(creature),
		vitals: level && variant ? { level, armor: variant.armor, guard: variant.guard } : null
	};
}
