import { readListPicture } from '#lib/server/pictures.js';
import { placeGuides } from '#lib/server/guides.js';
import { placeCounts } from '#lib/places/counts.js';
import { readPlace, readPlaces, readSceneSlugs } from '#lib/server/data.js';

export async function load() {
	const [index, scenes, grounds] = await Promise.all([
		readPlaces(),
		readSceneSlugs('places'),
		readSceneSlugs('grounds')
	]);
	const places = await Promise.all(
		index.places.map(async ({ key, name, slug }) => {
			const place = await readPlace(slug);
			const { sections, lessons } = placeCounts(place, (await placeGuides(slug)).residents);
			return {
				key,
				name,
				slug,
				counts: Object.fromEntries(sections.map(({ id, count }) => [id, count])),
				lessons,
				events: place.events.length
			};
		})
	);
	return {
		picture: await readListPicture('places'),
		places,
		sceneSlugs: { places: scenes, grounds, events: [] as string[] }
	};
}
