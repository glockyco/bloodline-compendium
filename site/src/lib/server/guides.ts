import { readGuides, readSceneSlugs } from './data.js';
import type { EntityReference, GuideIndex } from '../site-data.js';

export function guideLinks({ people, quests }: GuideIndex) {
	const links: Record<string, EntityReference> = {};
	for (const { entity } of people) {
		links['person:' + entity.key] = entity;
		links['merchant:' + entity.key] = entity;
	}
	for (const { entity } of quests) links['quest:' + entity.key] = entity;
	return links;
}

export async function directory() {
	const [{ people, quests }, portraits, scenes] = await Promise.all([
		readGuides(),
		readSceneSlugs('people'),
		readSceneSlugs('places')
	]);
	const profiles = people.map(({ entity, place, role }) => ({
		entity,
		place,
		role,
		portrait: portraits.includes(entity.slug!) ? entity.slug : null,
		scene: scenes.includes(place.slug!) ? place.slug : null
	}));
	return {
		people: profiles,
		quests: quests.map(({ entity, summary, giver, destination }) => ({
			entity,
			summary,
			person: profiles.find((p) => p.entity.key === giver.key)!,
			scene: scenes.includes(destination.slug!) ? destination.slug : null
		}))
	};
}
export async function relatedGuides(kind: 'place' | 'item', slug: string) {
	const { people, quests } = await readGuides();
	const residents = people.filter((p) => kind === 'place' && p.place.slug === slug);
	return [
		...residents.map((p) => ({ entity: p.entity, label: p.role })),
		...quests.flatMap((q) => {
			const material = q.materials.find((m) => m.item.slug === slug);
			const label =
				kind === 'place'
					? residents.some((p) => p.entity.key === q.giver.key)
						? 'Start and finish'
						: q.destination.slug === slug
							? 'Objective'
							: null
					: q.gift?.slug === slug
						? 'Optional reward · Accept the gift after handing in the quest'
						: material?.preparation
							? 'Supplied ingredient · ' + material.preparation
							: material
								? 'Required material'
								: null;
			return label ? [{ entity: q.entity, label }] : [];
		})
	];
}
