import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { recipeKinds } from '../items/acquisition.js';
import type { ItemPage, SkillPage } from '../site-data.js';
import { dataDirectory } from './data.js';

/** A photograph beside the site data, and how far down its subject stands, for a frame lower than the picture. */
export interface Picture {
	src: string;
	focus: string;
}

/** The place in the game that opens each list. */
const lists = {
	items: ['guides/restoring-the-smithy-blade', '46%'],
	skills: ['guides/foundations-of-flame', '40%'],
	places: ['places/elderglen', '50%'],
	creatures: ['places/elderglen-woods', '50%'],
	resources: ['places/ravens-reach', '50%'],
	disciplines: ['places/the-mage-s-college-main-hall', '45%'],
	professions: ['guides/the-basics-of-cooking-2', '45%'],
	people: ['guides/an-honest-mistake', '45%'],
	quests: ['guides/the-forest-grave-board', '22%'],
	mechanics: ['places/harbinger-stronghold', '45%']
} as const;

/** What each mechanic is about, by its slug. A mechanic without a picture keeps its text alone. */
const mechanics: Record<string, string> = {
	'discipline-levels': 'places/the-mage-s-college',
	'skill-points': 'guides/focus-fundamentals',
	'proficiency-points': 'guides/basic-theory',
	armor: 'places/harbingers-arena',
	'blood-levels': 'events/lionsmane-battle-small',
	'world-map-events': 'events/merchant-caravan',
	'calendar-events': 'events/hallowed-bellkeeper'
};

/** A photograph's address, or null in a build that lacks it, as the fixtures do. */
async function address(name: string): Promise<string | null> {
	return access(resolve(dataDirectory, '../renders', `${name}.webp`)).then(
		() => `/renders/${name}.webp`,
		() => null
	);
}

export async function readListPicture(list: keyof typeof lists): Promise<Picture | null> {
	const [name, focus] = lists[list];
	const src = await address(name);
	return src ? { src, focus } : null;
}

export async function readMechanicPicture(slug: string): Promise<string | null> {
	return mechanics[slug] ? address(mechanics[slug]) : null;
}

/** Where each profession works, by its slug. */
const workshops: Record<string, [string, string]> = {
	weaponsmithing: ['guides/restoring-the-smithy-blade', '50% 40%'],
	smelting: ['guides/restoring-the-smithy-ingots', '60% 50%'],
	'focus-crafting': ['guides/focus-fundamentals', '50% 45%'],
	engineering: ['guides/an-explosive-start', '50% 50%'],
	cooking: ['guides/the-basics-of-cooking', '50% 45%'],
	farming: ['places/ravens-reach', '50% 55%']
};

/** Where each school of magic is taught or worked on, by its slug. */
const classrooms: Record<string, [string, string]> = {
	pyromancy: ['guides/foundations-of-flame-approach', '50% 60%'],
	cryomancy: ['guides/a-lesson-in-cold-precision-board', '50% 45%'],
	geomancy: ['guides/stonework-study', '50% 50%'],
	electromancy: ['guides/celestial-current', '60% 45%'],
	necromancy: ['guides/studies-in-spirit-essence-board', '50% 45%']
};

async function scene([name, focus]: [string, string]): Promise<Picture | null> {
	const src = await address(name);
	return src ? { src, focus } : null;
}

/** The first scene that this build has. */
async function firstScene(names: [string, string][]): Promise<Picture | null> {
	for (const name of names) {
		const found = await scene(name);
		if (found) return found;
	}
	return null;
}

/** A place as someone standing there sees it, or else its overview. */
export async function readPlaceScene(
	slugs: (string | null | undefined)[]
): Promise<Picture | null> {
	const known = [...new Set(slugs)].filter((slug) => slug != null);
	return firstScene([
		...known.map((slug): [string, string] => [`grounds/${slug}`, '50% 50%']),
		...known.map((slug): [string, string] => [`places/${slug}`, '50% 50%'])
	]);
}

/** Where a player makes the item, or else where they get it. One without a known way has no scene. */
export async function readItemScene(item: Pick<ItemPage, 'sources'>): Promise<Picture | null> {
	const sources = item.sources.filter((source) => !source.unconfirmed);
	const professions = sources
		.filter((source) => recipeKinds.has(source.kind))
		.flatMap((source) => [
			...source.conditions.map((condition) => condition.entity),
			// A dish that needs no level names no profession.
			...(source.kind === 'cooking' ? [{ kind: 'profession', slug: 'cooking' }] : [])
		])
		.flatMap((entity) => (entity?.kind === 'profession' && entity.slug ? [entity.slug] : []));
	return (
		(await firstScene(professions.flatMap((slug) => (workshops[slug] ? [workshops[slug]] : [])))) ??
		(await readPlaceScene(sources.flatMap((source) => source.places.map((place) => place.slug))))
	);
}

/** Where a skill's discipline is taught. A skill that no discipline teaches has no scene. */
export async function readSkillScene(
	skill: Pick<SkillPage, 'sources'>,
	category: string
): Promise<Picture | null> {
	const slugs = skill.sources.flatMap((source) =>
		source.kind === 'skillTree' && source.entity?.slug ? [source.entity.slug] : []
	);
	return slugs.length ? readDisciplineScene(slugs, category) : null;
}

/** Where a discipline is taught, or else the college for magic and the arena for weapons. */
export async function readDisciplineScene(
	slugs: string[],
	category: string
): Promise<Picture | null> {
	return firstScene([
		...slugs.flatMap((slug) => (classrooms[slug] ? [classrooms[slug]] : [])),
		category === 'magic'
			? ['places/the-mage-s-college-main-hall', '50% 45%']
			: ['grounds/harbingers-arena', '50% 45%']
	]);
}

export async function readProfessionScene(slug: string): Promise<Picture | null> {
	return workshops[slug] ? scene(workshops[slug]) : null;
}

export async function readMechanicScene(slug: string): Promise<Picture | null> {
	return mechanics[slug] ? scene([mechanics[slug], '50% 45%']) : null;
}

/** The person where a player meets them, or else their place. */
export async function readPersonScene(person: {
	photo?: string | null;
	scene?: string | null;
}): Promise<Picture | null> {
	return (
		(person.photo ? await scene([`guides/${person.photo}`, '50% 25%']) : null) ??
		readPlaceScene([person.scene])
	);
}
