import type { EntityKind, RelationCondition, SourceEventKind, SourceKind } from './site-data.js';
import { differentItems, plural } from './format.js';
export function titleCase(value: string): string {
	return value
		.replace(/([a-z])([A-Z])/g, '$1 $2')
		.replace(/[_-]+/g, ' ')
		.toLowerCase()
		.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

export const hasArticle = /^(?:a|an|the)\s/i;

export function withDefiniteArticle(name: string): string {
	return hasArticle.test(name) ? name : `the ${name}`;
}

/** The one name of each way to get an item: its item-page heading, filter, Home row and search description. */
export const sourceHeadings: Record<SourceKind, string> = {
	// Only skills and spellsongs come from these, and a skill tree is how most skills are learned, so it leads.
	skillTree: 'Skill Tree',
	skillBook: 'Skill Book',
	noteSheet: 'Note Sheet',
	event: 'Event',
	shop: 'Sold by',
	currencyShop: 'Sold for Special Currency',
	smithing: 'Made by Smithing',
	crafting: 'Crafted',
	cooking: 'Cooked',
	// Gathering, fishing and farming give an item again and again, so they lead the ways found in the world.
	gathering: 'Gathered',
	fishing: 'Fished',
	farming: 'Grown',
	containerLoot: 'Found in Containers',
	enemyDrop: 'Dropped by',
	pickpocketing: 'Pickpocketed from',
	debuffKill: 'Harvested from Kills',
	pickup: 'Picked Up',
	dialogue: 'Obtained in Dialogue',
	bountyNote: 'Obtained from Bounty Notes',
	settlementDelivery: 'Delivered by Settlements',
	stable: 'Sold at Stables',
	contract: 'From Contracts',
	seasonalGift: 'Seasonal Gifts',
	archaeology: 'Dug Up',
	chiseling: 'Chiseled',
	reward: 'Rewards',
	// Random loot names no place or chance, so it follows the ways that do.
	randomLoot: 'Found as Random Loot'
};

export const sourceIntros: Partial<Record<SourceKind, string>> = {
	settlementDelivery:
		'Completed buildings in your settlement add resources every game week. Collect them under Resources Ready in the settlement overview.',
	skillTree:
		'A skill costs 1 [skill point](mechanic:skill-points) once its discipline reaches the required level. Clicking it again refunds the point.',
	pickpocketing: 'You can pickpocket each person once. A success also gives you 5 to 25 gold.',
	debuffKill:
		'Each of these applies a debuff. A creature that dies while the debuff lasts gives you 1 of this item.'
};
/** Replaces the line of the kills that give an item by chance, which a skill does itself without a debuff. */
export const chanceKillIntro = 'A kill with one of these skills can give you this item.';
/** What is known of a way that stands somewhere but that no area places, for one row and for several alike. */
export const placeUnknownReasons: Partial<Record<SourceKind, string>> = {
	enemyDrop: 'No fixed spawn in any area.',
	pickpocketing: 'No fixed spawn in any area.',
	containerLoot: 'No fixed spot in any area.',
	dialogue: 'Not placed in any area.'
};
/** What a row calls the events that bring its giver, for one event and for several. */
export const eventLabels: Record<SourceEventKind, [string, string]> = {
	worldMap: ['World map event:', 'World map events:'],
	calendar: ['Calendar event:', 'Calendar events:']
};
/** The level a source kind's rows need, shown as its own column, such as the discipline level of a skill tree. */
export const sourceLevels: Partial<
	Record<SourceKind, { condition: RelationCondition['kind']; heading: string }>
> = {
	skillTree: { condition: 'disciplineLevel', heading: 'Required Level' }
};
/** What a source table's first column lists for each way of getting an item. */
export const sourceColumns: Record<SourceKind, string> = {
	shop: 'Merchant',
	currencyShop: 'Merchant',
	smithing: 'Recipe',
	crafting: 'Recipe',
	cooking: 'Recipe',
	containerLoot: 'Container',
	randomLoot: 'Loot',
	enemyDrop: 'Creature',
	pickpocketing: 'Person',
	debuffKill: 'Killed With',
	pickup: 'Location',
	dialogue: 'Person',
	fishing: 'Fishing',
	gathering: 'Resource',
	farming: 'Crop',
	bountyNote: 'Bounty Note',
	settlementDelivery: 'Building',
	stable: 'Stable',
	contract: 'Contract',
	seasonalGift: 'Gift',
	archaeology: 'Find',
	chiseling: 'Station',
	reward: 'Given By',
	skillTree: 'Discipline',
	skillBook: 'Location',
	noteSheet: 'Location',
	event: 'Event'
};
/**
 * The sections of a place page, by the kind of thing they hold and in the order a visitor meets them, each with what
 * its tile counts, once and several times. A place's people, creatures and other things fill them, and a thing's
 * card says what it does there.
 */
export const placeSections: {
	id: string;
	title: string;
	kinds: EntityKind[];
	noun: [string, string];
}[] = [
	{ id: 'people', title: 'People', kinds: ['merchant', 'person'], noun: ['person', 'people'] },
	{ id: 'buildings', title: 'Buildings', kinds: ['building'], noun: ['building', 'buildings'] },
	{ id: 'creatures', title: 'Creatures', kinds: ['creature'], noun: ['creature', 'creatures'] },
	{ id: 'resources', title: 'Resources', kinds: ['resource'], noun: ['resource', 'resources'] },
	{
		id: 'contracts',
		title: 'From Contracts',
		kinds: ['contractBoard'],
		noun: ['contract board', 'contract boards']
	},
	{
		id: 'challenges',
		title: 'Puzzles and Challenges',
		kinds: ['challenge'],
		noun: ['challenge', 'challenges']
	},
	{ id: 'fishing', title: 'Fishing', kinds: ['activity'], noun: ['fishing spot', 'fishing spots'] },
	{
		id: 'containers',
		title: 'Containers',
		kinds: ['container'],
		noun: ['container', 'containers']
	},
	{ id: 'ground', title: 'On the Ground', kinds: ['pickup', 'place'], noun: ['item', 'items'] }
];

/** What a thing does at a place, by the way it gives items, with how many items. */
export const placeRoles: Partial<Record<SourceKind, (count: number) => string>> = {
	shop: (count) => `Sells ${plural(count, 'item', 'items')}`,
	currencyShop: (count) => `Sells ${plural(count, 'item', 'items')} for special currency`,
	stable: (count) => `Sells ${plural(count, 'mount', 'mounts')}`,
	dialogue: (count) => `Offers ${plural(count, 'item', 'items')} in dialogue`,
	enemyDrop: (count) => `Can drop ${plural(count, 'item', 'items')}`,
	pickpocketing: (count) => `Can carry ${differentItems(count)}`,
	gathering: (count) => `Can give ${differentItems(count)}`,
	fishing: (count) => `Can give ${differentItems(count)}`,
	containerLoot: (count) => `Can hold ${differentItems(count)}`,
	pickup: (count) => `Holds ${plural(count, 'item', 'items')}`,
	reward: (count) => `Rewards ${plural(count, 'item', 'items')}`,
	seasonalGift: (count) => `Gives ${plural(count, 'item', 'items')}`,
	chiseling: (count) => `Chisels ${plural(count, 'item', 'items')}`
};
