import { lowestLevel } from '#lib/creatures/levels.js';
import { firstPortrait } from '#lib/creatures/portrait.js';
import type { CreatureSummary, PlaceSummary, ResourceSummary } from '#lib/site-data.js';

export function sampleCreatures(creatures: CreatureSummary[]): CreatureSummary[] {
	const starts = [1, 5, 10, 20, 30, 50];
	const groups = new Map<number, CreatureSummary[]>();
	for (const creature of creatures) {
		if (creature.unconfirmed || !creature.places || !firstPortrait(creature)) continue;
		const level = lowestLevel(creature.fight)?.level;
		if (level == null) continue;
		const band = starts.findLast((min) => level >= min);
		if (band == null) continue;
		const group = groups.get(band);
		if (group) group.push(creature);
		else groups.set(band, [creature]);
	}
	const ranked = starts.flatMap((band) => {
		const group = groups.get(band);
		return group
			? [group.sort((a, b) => b.places - a.places || a.name.localeCompare(b.name, 'en'))]
			: [];
	});
	return selectFromGroups(ranked);
}

// Lead with different destinations: hills, town, woods, fjord, arena, mine, crag and camp.
const featuredPlaces = new Map(
	[
		'the-glennheim-hills',
		'arema',
		'elderglen-woods',
		'drakthul-fjord',
		'harbingers-arena',
		'the-mines-of-monlodir',
		'the-molten-crag',
		'snowy-cliffside-camp'
	].map((slug, index) => [slug, index])
);

export function samplePlaces(places: PlaceSummary[], picturedSlugs: string[]): PlaceSummary[] {
	const pictured = new Set(picturedSlugs);
	const ranked = places
		.filter(({ slug }) => pictured.has(slug))
		.sort(
			(a, b) =>
				(featuredPlaces.get(a.slug) ?? featuredPlaces.size) -
					(featuredPlaces.get(b.slug) ?? featuredPlaces.size) ||
				b.things - a.things ||
				a.name.localeCompare(b.name, 'en')
		);
	const names = new Set(places.map(({ name }) => name));
	const represented = new Set<string>();
	const sample: PlaceSummary[] = [];
	for (const place of ranked) {
		// Sub-areas can follow either a colon or a parent name, as in Ancient Mines: Mine and Arema Sewers.
		let family = place.name.split(':', 1)[0];
		for (let at = family.lastIndexOf(' '); at > 0; at = family.lastIndexOf(' ', at - 1)) {
			const parent = family.slice(0, at);
			if (names.has(parent)) family = parent;
		}
		if (represented.has(family)) continue;
		represented.add(family);
		sample.push(place);
		if (sample.length === featuredPlaces.size) break;
	}
	return sample;
}

export function sampleResources(resources: ResourceSummary[]): ResourceSummary[] {
	const illustrated = resources
		.filter(({ icon, loot }) => icon && loot)
		.sort(
			(a, b) => (a.level ?? Infinity) - (b.level ?? Infinity) || a.name.localeCompare(b.name, 'en')
		);
	const groups = [...Map.groupBy(illustrated, ({ category }) => category).values()];
	return selectFromGroups(groups);
}

// Lead with scenes that look unlike each other, and with people of different trades.
const featuredQuests = [
	'the-spellweaver',
	'echoes-in-the-halls',
	'celestial-current',
	'the-chamber-of-dissolution'
];
const featuredPeople = [
	'esophi',
	'korfil-silvergrog',
	'alina-crowe',
	'master-dorn',
	'bomith-gearbeard',
	'silas-quill'
];

function sampleFeatured<T extends { entity: { slug?: string | null } }>(
	entries: T[],
	featured: string[],
	pictured: (entry: T) => boolean
): T[] {
	const rank = (entry: T) => {
		const at = featured.indexOf(entry.entity.slug ?? '');
		return at < 0 ? featured.length : at;
	};
	return entries
		.toSorted((a, b) => Number(pictured(b)) - Number(pictured(a)) || rank(a) - rank(b))
		.slice(0, featured.length);
}

export function sampleQuests<T extends { entity: { slug?: string | null }; photo?: string | null }>(
	quests: T[]
): T[] {
	return sampleFeatured(quests, featuredQuests, ({ photo }) => !!photo);
}

export function samplePeople<
	T extends { entity: { slug?: string | null }; portrait?: string | null }
>(people: T[]): T[] {
	return sampleFeatured(people, featuredPeople, ({ portrait }) => !!portrait);
}

function selectFromGroups<T>(groups: T[][]): T[] {
	const sample: T[] = [];
	const depth = Math.max(0, ...groups.map((group) => group.length));
	for (let i = 0; i < depth; i++) {
		for (const group of groups) {
			if (i < group.length) sample.push(group[i]);
			if (sample.length === 12) return sample;
		}
	}
	return sample;
}
