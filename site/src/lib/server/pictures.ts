import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
import { recipeKinds } from '../items/acquisition.js';
import type { ItemPage, SkillPage } from '../site-data.js';
import { dataDirectory } from './data.js';

/** A photograph beside the site data, and how far down its subject stands, for a frame lower than the picture. */
export interface Picture {
	src: string;
	focus: string;
	/** How much larger the picture is than its frame, which cuts off its left side. */
	zoom?: number;
}

/** The place in the game that opens each list. */
const lists = {
	items: ['guides/restoring-the-smithy-blade', '46%'],
	skills: ['guides/foundations-of-flame', '40%'],
	places: ['grounds/khenmoore', '40%'],
	creatures: ['grounds/elderglen-woods', '45%'],
	resources: ['grounds/ravens-reach', '55%'],
	disciplines: ['places/the-mage-s-college-main-hall', '45%'],
	professions: ['guides/the-basics-of-cooking-2', '45%'],
	people: ['guides/an-honest-mistake', '45%'],
	quests: ['guides/the-forest-grave-board', '22%'],
	mechanics: ['grounds/harbinger-stronghold', '45%']
} as const;

/** What each mechanic is about, by its slug. A mechanic without a picture keeps its text alone. */
const mechanics: Record<string, string> = {
	'discipline-levels': 'grounds/the-mage-s-college',
	'skill-points': 'guides/focus-fundamentals',
	'proficiency-points': 'guides/basic-theory',
	armor: 'grounds/harbingers-arena',
	'blood-levels': 'events/lionsmane-battle-small',
	'world-map-events': 'events/merchant-caravan',
	'calendar-events': 'events/moonstone-meteorite'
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

/** A photograph's name, what its frame centres on and how much it is enlarged. */
type Scene = [name: string, focus: string, zoom?: number];

/** Where each profession works, by its slug. */
const workshops: Record<string, Scene> = {
	// A person with a quest marker stands at the left of both photos of the smithy.
	weaponsmithing: ['guides/restoring-the-smithy-blade', '100% 45%', 1.35],
	smelting: ['guides/restoring-the-smithy-ingots', '100% 50%', 1.35],
	'focus-crafting': ['guides/focus-fundamentals', '50% 45%'],
	engineering: ['guides/an-explosive-start', '50% 50%'],
	cooking: ['guides/the-basics-of-cooking', '50% 45%'],
	farming: ['grounds/ravens-reach', '50% 55%']
};

/** Where each school of magic is taught or worked on, by its slug. */
const classrooms: Record<string, Scene> = {
	pyromancy: ['guides/foundations-of-flame-approach', '50% 60%'],
	cryomancy: ['guides/a-lesson-in-cold-precision-board', '50% 45%'],
	geomancy: ['guides/stonework-study', '50% 50%'],
	electromancy: ['guides/celestial-current', '60% 45%'],
	necromancy: ['guides/studies-in-spirit-essence-board', '50% 45%']
};

async function scene([name, focus, zoom]: Scene): Promise<Picture | null> {
	const src = await address(name);
	return src ? { src, focus, zoom } : null;
}

/** The first scene that this build has. */
async function firstScene(names: Scene[]): Promise<Picture | null> {
	for (const name of names) {
		const found = await scene(name);
		if (found) return found;
	}
	return null;
}

/** A place as someone standing there sees it, or else its overview. */
/** Where the frame of a place's photo lies, when its middle misses what the place is known for. */
const placeFocus: Record<string, string> = { 'harbingers-arena': '50% 90%' };

export async function readPlaceScene(
	slugs: (string | null | undefined)[]
): Promise<Picture | null> {
	const known = [...new Set(slugs)].filter((slug) => slug != null);
	return firstScene([
		...known.map((slug): Scene => [`grounds/${slug}`, placeFocus[slug] ?? '50% 50%']),
		...known.map((slug): Scene => [`places/${slug}`, '50% 50%'])
	]);
}

/** A room of the game that suits a kind of item, for one that no known place gives. */
const kindScenes: Record<string, Scene> = {
	potion: ['guides/potion-basics', '50% 55%'],
	food: workshops.cooking,
	weapon: workshops.weaponsmithing,
	'weapon-part': workshops.weaponsmithing,
	armor: workshops.weaponsmithing,
	material: workshops.smelting,
	mount: workshops.farming
};
const study: Scene = ['guides/basic-theory', '50% 60%'];

/** Where a player makes the item, or else where they get it, or else a room that suits its kind. */
export async function readItemScene(
	item: Pick<ItemPage, 'sources' | 'category'>
): Promise<Picture | null> {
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
		(await readPlaceScene(sources.flatMap((source) => source.places.map((place) => place.slug)))) ??
		(await scene(kindScenes[item.category.slug] ?? study))
	);
}

/** Where a skill's discipline is taught, or else where its kind of skill is. */
export async function readSkillScene(
	skill: Pick<SkillPage, 'sources'>,
	category: string
): Promise<Picture | null> {
	const slugs = skill.sources.flatMap((source) =>
		source.kind === 'skillTree' && source.entity?.slug ? [source.entity.slug] : []
	);
	return readDisciplineScene(slugs, category);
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
			: ['grounds/harbingers-arena', placeFocus['harbingers-arena']]
	]);
}

/** Where a player gathers the resource, or else open farmland. */
export async function readResourceScene(slugs: (string | null)[]): Promise<Picture | null> {
	return (await readPlaceScene(slugs)) ?? scene(workshops.farming);
}

export async function readProfessionScene(slug: string): Promise<Picture | null> {
	return workshops[slug] ? scene(workshops[slug]) : null;
}

export async function readMechanicScene(slug: string): Promise<Picture | null> {
	return mechanics[slug]
		? scene([mechanics[slug], slug === 'armor' ? placeFocus['harbingers-arena'] : '50% 45%'])
		: null;
}

/** The place of a person whose portrait stands before it, or else a photo that shows them there. */
export async function readPersonScene(person: {
	portrait?: string | null;
	photo?: string | null;
	scene?: string | null;
}): Promise<Picture | null> {
	const photo =
		person.photo && !person.portrait ? await scene([`guides/${person.photo}`, '50% 25%']) : null;
	return photo ?? readPlaceScene([person.scene]);
}
