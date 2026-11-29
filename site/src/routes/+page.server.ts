import { creatureCardData } from '#lib/creatures/creature-card.js';
import {
	readCreatures,
	readDisciplines,
	readIndex,
	readKinds,
	readPlaces,
	readResources,
	readSceneSlugs,
	readSkills
} from '#lib/server/data.js';
import { homeActions, homeSections } from '#lib/entity/home.js';
import { itemHomeSection } from '#lib/items/home.js';
import { disciplineHomeSection, homeSkills } from '#lib/skills/home.js';
import { sampleCreatures, samplePlaces, sampleResources } from './home-world.js';
import type { PageServerLoad } from './$types';

export const load = (async () => {
	const [kinds, index, disciplines, skills, creatures, places, resources, picturedPlaces] =
		await Promise.all([
			readKinds(),
			readIndex(),
			readDisciplines(),
			readSkills(),
			readCreatures(),
			readPlaces(),
			readResources(),
			readSceneSlugs('places')
		]);
	const skillCount = homeSkills(disciplines, skills).known;
	const featuredPlaces = samplePlaces(places.places, picturedPlaces);
	return {
		// The intro promises the skills the site shows a way to get, as the skill list counts them.
		skillCount,
		actions: homeActions(kinds, ['item', 'skill']),
		sections: homeSections(kinds, {
			item: (kinds) => itemHomeSection(index, kinds),
			discipline: (kinds) => disciplineHomeSection(disciplines, skills, kinds)
		}),
		sceneSlugs: { places: featuredPlaces.map(({ slug }) => slug), events: [] },
		world: {
			creatures: sampleCreatures(creatures.creatures).map((creature) => creatureCardData(creature)),
			places: featuredPlaces,
			resources: sampleResources(resources.resources),
			counts: {
				creature: creatures.creatures.length,
				place: places.places.length,
				resource: resources.resources.length
			}
		}
	};
}) satisfies PageServerLoad;
