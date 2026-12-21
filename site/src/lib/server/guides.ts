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
				stops
			}) => {
				const person = contact(giver);
				const boardSlug = entity.slug + '-board';
				const approachSlug = entity.slug + '-approach';
				const alternate = alternativeFinish ? contact(alternativeFinish.person) : null;
				const finish = finisher ? contact(finisher) : null;
				return {
					entity,
					summary,
					person,
					finish,
					alternate,
					stopPhotos: (stops ?? []).map((stop) => {
						const key = entity.slug + '-' + stop.slug;
						return photos.includes(key) ? key : null;
					}),
					boardPhoto: board && photos.includes(boardSlug) ? boardSlug : null,
					approachPhoto: approach && photos.includes(approachSlug) ? approachSlug : null,
					detail: finish
						? person.entity.name +
							' → ' +
							finish.entity.name +
							(alternate ? ' or ' + alternate.entity.name : '') +
							' · ' +
							person.place.name
						: person.entity.name + ' · ' + person.place.name,
					photo: photos.includes(entity.slug!) ? entity.slug : null,
					scene: scenes.includes(destination.slug!) ? destination.slug : null
				};
			}
		)
	};
}
export function placeRole(start: boolean, finish: boolean, objective: boolean) {
	if (start && finish) return 'Start and finish';
	if (start) return 'Start';
	if (finish) return 'Finish';
	return objective ? 'Objective' : null;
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
					? placeRole(
							residents.some((p) => p.entity.key === q.giver.key),
							!q.autoCompletes &&
								residents.some((p) => p.entity.key === (q.finisher ?? q.giver).key),
							q.destination.slug === slug ||
								!!q.stops?.some((stop) => stop.destination.slug === slug)
						)
					: q.stops?.some((stop) => stop.received?.slug === slug)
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
		})
	];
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
