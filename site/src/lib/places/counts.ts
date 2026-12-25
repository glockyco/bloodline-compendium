import { placeSections } from '#lib/labels.js';
import type { PlacePage } from '#lib/site-data.js';

/**
 * What a place holds, counted as its page counts it: each thing once per section however many ways it gives items,
 * so a vendor who also gives items in dialogue is one person.
 */
export function placeCounts(
	place: Pick<PlacePage, 'groups' | 'lessons'>,
	residents: { entity: { key: string | null; name: string } }[] = []
) {
	const kinds = new Map<string, string>();
	for (const group of place.groups)
		for (const { entity } of group.things) kinds.set(entity.key ?? entity.name, entity.kind);
	for (const { entity } of residents) kinds.set(entity.key ?? entity.name, 'person');
	return {
		sections: placeSections.map((section) => ({
			...section,
			count: [...kinds.values()].filter((kind) => (section.kinds as string[]).includes(kind)).length
		})),
		lessons: place.lessons.length
	};
}
