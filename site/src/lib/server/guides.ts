import { readPlaceScene } from './pictures.js';
import { readGraph, readGuides, readSceneSlugs } from './data.js';
import type { EntityReference, GuideIndex } from '../site-data.js';

export function guideLinks({ people, quests }: GuideIndex) {
	const links: Record<string, EntityReference> = {};
	for (const { entity } of people) {
		links['person:' + entity.key] = entity;
		links['merchant:' + entity.key] = entity;
	}
	for (const { entity, stops, alternativeStageKey } of quests) {
		for (const key of [
			entity.key,
			...(alternativeStageKey ? [alternativeStageKey] : []),
			...(stops ?? []).map((stop) => stop.stageKey)
		]) {
			const prior = links['quest:' + key];
			if (prior && prior.key !== entity.key) throw new Error('Ambiguous quest stage ' + key);
			links['quest:' + key] = entity;
		}
	}
	return links;
}

export async function directory() {
	const [{ people, quests }, portraits, scenes, photos] = await Promise.all([
		readGuides(),
		readSceneSlugs('people'),
		readSceneSlugs('places'),
		readSceneSlugs('guides')
	]);
	const profiles = people.map(({ entity, place, role, shortName }) => ({
		shortName: shortName ?? entity.name.split(' ')[0],
		entity,
		place,
		role,
		photo: photos.includes(entity.slug!) ? entity.slug : null,
		portrait: portraits.includes(entity.slug!) ? entity.slug : null,
		scene: scenes.includes(place.slug!) ? place.slug : null
	}));
	function contact(ref: EntityReference) {
		const profile = profiles.find((p) => p.entity.key === ref.key);
		if (!profile) throw new Error('Missing quest contact ' + ref.key);
		return profile;
	}
	return {
		people: profiles,
		quests: quests.map(
			({
				entity,
				summary,
				giver,
				finisher,
				alternativeFinish,
				destination,
				approach,
				board,
				stops,
				previous
			}) => {
				const person = contact(giver);
				const boardSlug = entity.slug + '-board';
				const approachSlug = entity.slug + '-approach';
				const alternate = alternativeFinish ? contact(alternativeFinish.person) : null;
				const finish = finisher ? contact(finisher) : null;
				return {
					entity,
					summary,
					previous: previous ?? null,
					person,
					finish,
					alternate,
					stopPhotos: (stops ?? []).map((stop) => {
						const key = entity.slug + '-' + stop.slug;
						return photos.includes(key) ? key : null;
					}),
					boardPhoto: board && photos.includes(boardSlug) ? boardSlug : null,
					approachPhoto: approach && photos.includes(approachSlug) ? approachSlug : null,
					detail: person.entity.name + ' · ' + person.place.name,
					photo: photos.includes(entity.slug!) ? entity.slug : null,
					scene: scenes.includes(destination.slug!) ? destination.slug : null
				};
			}
		)
	};
}
/** The photo of a quest: its task shows it best, then another of its steps, then who gives it, then its place. */
export async function questPhoto(
	quest: Awaited<ReturnType<typeof directory>>['quests'][number]
): Promise<string | null> {
	const photo =
		quest.photo ??
		quest.stopPhotos.find((name) => name) ??
		quest.approachPhoto ??
		quest.person.photo;
	return photo
		? `/renders/guides/${photo}.webp`
		: ((await readPlaceScene([quest.scene]))?.src ?? null);
}
export function placeRole(start: boolean, finish: boolean, objective: boolean) {
	if (start && finish) return 'Start and finish';
	if (start) return 'Start';
	if (finish) return 'Finish';
	return objective ? 'Objective' : null;
}

/** The name of a person's portrait: the page's, or the last part of the game's key for someone without a page. */
export function portraitName({ key, slug }: Pick<EntityReference, 'key' | 'slug'>) {
	return slug ?? key?.split('/').at(-1)?.replace(':PersistentLevel.', '.') ?? '';
}

/** The portraits of the people and merchants among the given things, by key. */
export async function readPortraits(
	things: Iterable<EntityReference | null | undefined>
): Promise<Record<string, string>> {
	const [known, guides] = await Promise.all([readSceneSlugs('people'), readGuides()]);
	const pages = guideLinks(guides);
	const found: Record<string, string> = {};
	for (const thing of things) {
		if (!thing?.key || !['person', 'merchant'].includes(thing.kind)) continue;
		const name = portraitName(pages[`${thing.kind}:${thing.key}`] ?? thing);
		if (known.includes(name)) found[thing.key] = name;
	}
	return found;
}

export async function placeGuides(slug: string) {
	const [{ people, quests }, portraits, pictured] = await Promise.all([
		readGuides(),
		readSceneSlugs('people'),
		directory()
	]);
	const photos = new Map(
		await Promise.all(
			pictured.quests.map(async (quest) => [quest.entity.key, await questPhoto(quest)] as const)
		)
	);
	const residents = people
		.filter((p) => p.place.slug === slug)
		.map(({ entity, role }) => ({
			entity,
			role,
			portrait: portraits.includes(entity.slug!) ? entity.slug : null
		}));
	const here = (person: EntityReference) => residents.some((p) => p.entity.key === person.key);
	const jobs = quests.flatMap((q) => {
		const finish = [
			q.finisher ?? q.giver,
			...(q.alternativeFinish ? [q.alternativeFinish.person] : [])
		].find(here);
		const role = placeRole(
			here(q.giver),
			!q.autoCompletes && !!finish,
			q.destination.slug === slug || !!q.stops?.some((stop) => stop.destination.slug === slug)
		);
		if (!role) return [];
		return [
			{
				entity: q.entity,
				giver: q.giver.name,
				photo: photos.get(q.entity.key) ?? null
			}
		];
	});
	return { residents, jobs };
}

const slimeSources = {
	'creature:green-slime': 'Collect ten pieces of raw slime for Morrim.',
	'creature:small-green-slime': 'Small slimes count toward the same ten pieces.',
	'item:green-slime-ingot': 'Save the raw slime for Morrim before smelting.',
	'item:poison-grenade': 'Show Morrim the slime before using it in grenades.'
};
const caveSources = {
	'resource:coal-deposit': 'Watch for deposits on the way to Gil.',
	'item:chunk-of-coal': 'Optional mining on the way to Gil.',
	'item:copper-ingot': 'You can gather coal while looking for Gil.'
};
const connections: Record<string, Record<string, string>> = {
	'slime-for-gearbeard': slimeSources,
	'the-missing-miner': caveSources
};

export async function relatedGuides(kind: 'item' | 'creature' | 'resource', slug: string) {
	const { quests } = await readGuides();
	return quests.flatMap((q) => {
		const linked = connections[q.entity.slug!]?.[kind + ':' + slug];
		if (linked) return [{ entity: q.entity, label: linked }];
		if (kind !== 'item') return [];
		const material = q.materials.find((m) => m.item.slug === slug);
		const label = q.stops?.some((stop) => stop.received?.slug === slug)
			? 'Received during the quest'
			: q.gift?.slug === slug
				? 'Optional reward · Accept the gift after handing in the quest'
				: q.product?.item.slug === slug
					? 'Craft ' + q.product.count
					: material?.preparation
						? 'Supplied ingredient · ' + material.preparation
						: material
							? q.alternativeStageKey
								? 'One of two material choices'
								: 'Required material'
							: null;
		return label ? [{ entity: q.entity, label }] : [];
	});
}

// Keep the directory alphabetical. On a profile, show prerequisites before later jobs,
// even when a different person handles an intervening step.
export function profileQuests(quests: GuideIndex['quests'], personKey: EntityReference['key']) {
	if (!personKey) throw new Error('Missing profile key');
	const byKey = new Map(quests.map((q) => [q.entity.key, q]));
	function depth(quest: GuideIndex['quests'][number]) {
		let steps = 0;
		while (quest.previous) {
			const prior = byKey.get(quest.previous.key);
			if (!prior || ++steps >= quests.length)
				throw new Error('Invalid quest chain at ' + quest.entity.key);
			quest = prior;
		}
		return steps;
	}
	return quests
		.filter(
			(q) =>
				q.giver.key === personKey ||
				q.finisher?.key === personKey ||
				q.alternativeFinish?.person.key === personKey
		)
		.map((q) => ({ quest: q, depth: depth(q) }))
		.sort((a, b) => a.depth - b.depth)
		.map(({ quest }) => quest);
}

const workshop = ['item:blaststone', 'item:blastpowder', 'item:stone', 'item:explosive-grenade'];
const topics: Record<string, string[]> = {
	'slime-for-gearbeard': [
		...Object.keys(slimeSources),
		'profession:smelting',
		'place:elderglen-woods'
	],
	'the-missing-miner': Object.keys(caveSources),
	'bishop-grove': [
		'character:father-linn',
		'skill:arcane-bolt',
		'skill:final-rites',
		'contractBoard:board-church-of-arosa'
	],
	'father-linn': ['contractBoard:board-church-of-arosa'],
	'false-hope': ['contractBoard:board-church-of-arosa', 'character:father-linn'],
	'blessings-for-the-dead': ['character:bishop-grove', 'skill:final-rites'],
	'corrupted-grounds': [
		'character:bishop-grove',
		'skill:final-rites',
		'skill:arcane-bolt',
		'character:father-linn'
	],
	'the-forest-grave': [
		'place:elderglen',
		'contractBoard:board-church-of-arosa',
		'skill:final-rites',
		'skill:arcane-bolt'
	],
	'crafting-the-spellweaver': [
		'character:father-linn',
		'contractBoard:board-church-of-arosa',
		'questGuide:the-forest-grave',
		'item:hetrum-ore',
		'item:ethereal-archstone',
		'character:korfil-silvergrog'
	],
	'theo-macgowan': ['item:copper-shortblade', 'item:copper-ingot'],
	'restoring-the-smithy': [
		'item:copper-ore',
		'item:chunk-of-coal',
		'item:copper-ingot',
		'item:pine-log',
		'item:copper-shortblade'
	],
	'charles-hullett': [
		'item:basic-stew',
		'item:carrot',
		'item:cabbage',
		'item:potato',
		'item:wheat',
		'item:flour',
		'item:bread'
	],
	'the-basics-of-cooking': [
		'item:basic-stew',
		'item:carrot',
		'item:cabbage',
		'item:potato',
		'item:wheat'
	],
	'the-basics-of-cooking-2': ['item:wheat', 'item:flour', 'item:bread'],
	'engineering-101': workshop,
	'an-explosive-start': workshop,
	'bomith-gearbeard': workshop,
	'the-chamber-of-dissolution': ['character:esophi'],
	'excavation-practicum': ['item:chiselstone'],
	'bones-in-the-stone': [
		'item:chiselstone',
		'item:pristine-human-fossil',
		'item:pristine-creature-fossil',
		'item:pristine-treasure-artifact'
	],
	'foundations-of-flame': ['discipline:pyromancy'],
	'a-lesson-in-cold-precision': ['skill:ice-shard', 'discipline:cryomancy'],
	'trial-by-ember': ['skill:emberspark', 'discipline:pyromancy'],
	'celestial-current': ['skill:spark', 'discipline:electromancy'],
	'shaping-stone': ['skill:conjure-rock', 'discipline:geomancy'],
	'master-daskir': ['character:professor-cairnbrook', 'skill:conjure-rock', 'discipline:geomancy'],
	'studies-in-spirit-essence': [
		'item:spirit-essence',
		'skill:absorb',
		'discipline:necromancy',
		'place:thraesir-s-vale'
	],
	'stonework-study': ['character:professor-cairnbrook'],
	'echoes-in-the-halls': [
		'discipline:cryomancy',
		'skill:final-rites',
		'skill:absorb',
		'item:divine-favor',
		'item:spirit-essence'
	],
	'basic-theory': ['discipline:cryomancy'],
	'professor-cairnbrook': ['item:chiselstone'],
	'master-mooren': [
		'discipline:necromancy',
		'skill:final-rites',
		'skill:absorb',
		'item:divine-favor',
		'item:spirit-essence'
	],
	'master-dorn': ['discipline:pyromancy', 'skill:emberspark'],
	'master-crikhael': ['discipline:cryomancy', 'skill:ice-shard'],
	'master-orick': ['discipline:electromancy', 'skill:spark'],
	'focus-fundamentals': [
		'item:pine-wand-focus',
		'item:pine-wand-shaft',
		'item:pine-wand-grip',
		'item:pine-log',
		'item:wand-kindle-core',
		'item:emberglass',
		'profession:focus-crafting'
	],
	'professor-falcrest': ['item:pine-wand-focus', 'profession:focus-crafting']
};
export async function guideReferences(slug: string) {
	const keys = topics[slug];
	if (!keys) return [];
	const { entities } = await readGraph();
	return keys.map((key) => {
		const targets = entities.filter(
			({ entity }) => entity.kind + ':' + (entity.slug ?? entity.fragment) === key
		);
		if (targets.length !== 1) throw new Error('Review guide reference ' + key + ' for ' + slug);
		return targets[0].entity;
	});
}
