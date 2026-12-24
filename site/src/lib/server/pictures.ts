import { access } from 'node:fs/promises';
import { resolve } from 'node:path';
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
