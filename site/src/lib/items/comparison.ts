import type {
	CraftingData,
	ItemRender,
	ItemSummary,
	SourceKind,
	WeaponPart
} from '../site-data.js';
import { pluralName } from './acquisition.js';

/** An item as a comparison row shows it, with the two figures its kind is judged by. */
export interface ComparisonRow {
	key: string;
	name: string;
	slug: string | null;
	fragment: string | null;
	render: ItemRender | null;
	/** The inventory icon, which stands in for an item without a render. */
	icon: string | null;
	/** What more of is better, such as damage or armor. */
	first: number;
	/** What the first figure trades against, higher is better, such as speed or lightness. */
	second: number;
	/** The word the game shows for the second figure, such as Standard or Heavy. */
	word?: string;
	/** The level its recipe needs, for a kind that is compared by level. Null when no recipe makes it. */
	level?: number | null;
	inputs?: { item: { key: string | null; name: string; slug: string | null }; quantity: number }[];
	/** How to get it, for a kind that is not compared by its recipes. */
	ways?: string;
}

export interface ComparisonGroup {
	title: string;
	rows: ComparisonRow[];
	count: number;
}

export interface Comparison {
	groups: ComparisonGroup[];
	/** Items that are worse in at least one figure and better in neither. */
	worse: number;
	/** Items that need a higher level than the reader's. */
	higher: number;
}

/** What a kind of item is compared by and how its table reads. */
export interface ComparisonKind {
	/** The address of its rows, such as blade or one-handed-weapon. */
	slug: string;
	/** Its name in a column heading, such as Blade. */
	one: string;
	/** Its name in the section's title, such as Blades. */
	many: string;
	/** The item list with its filters set. */
	list: string;
	/** The headings of the two figures. A kind with one figure has no second. */
	figures: [string, string?];
	/** The titles for: no worse in both, more of the first only, more of the second only. */
	titles: [string, string, string];
	/** What the items left out of the table have, such as less damage. */
	worse: string;
	/** Whether a reader compares by the level a recipe needs. */
	byLevel: boolean;
}

/** The rows of a group that a page shows before the reader asks for more. */
export const comparisonPreview = 6;

const byName = (a: ComparisonRow, b: ComparisonRow) => a.name.localeCompare(b.name, 'en');

/**
 * What the other items of a kind gain over one. Parts are compared up to a level, best first, because every one of them
 * can be made there. Other items have no level, so those a little better come first, as the next step up.
 */
export function compare(
	own: Pick<ComparisonRow, 'key' | 'first' | 'second'>,
	rows: ComparisonRow[],
	kind: Pick<ComparisonKind, 'titles' | 'byLevel'>,
	level = Infinity,
	limit = Infinity
): Comparison {
	// By level, only items that a recipe makes are a choice.
	const others = rows.filter((row) => row.key !== own.key && (!kind.byLevel || row.level != null));
	const reached = kind.byLevel ? others.filter((row) => row.level! <= level) : others;
	const order = kind.byLevel ? 1 : -1;
	const byLevel = (a: ComparisonRow, b: ComparisonRow) => (a.level ?? 0) - (b.level ?? 0);
	const byFirst = (a: ComparisonRow, b: ComparisonRow) =>
		order * (b.first - a.first || b.second - a.second) || byLevel(a, b) || byName(a, b);
	const bySecond = (a: ComparisonRow, b: ComparisonRow) =>
		order * (b.second - a.second) || b.first - a.first || byLevel(a, b) || byName(a, b);
	const same = reached.filter((row) => row.first >= own.first && row.second >= own.second);
	const more = reached.filter((row) => row.first > own.first && row.second < own.second);
	const less = reached.filter((row) => row.second > own.second && row.first < own.first);
	return {
		groups: [same.sort(byFirst), more.sort(byFirst), less.sort(bySecond)]
			.map((found, index) => ({
				title: kind.titles[index],
				count: found.length,
				rows: found.slice(0, limit)
			}))
			.filter((group) => group.count),
		worse: reached.length - same.length - more.length - less.length,
		higher: others.length - reached.length
	};
}

/**
 * The level a comparison starts at: the item's own. One that no recipe makes starts where a player can first make one
 * that is no worse, or at the highest level when none is.
 */
export function startLevel(own: ComparisonRow, rows: ComparisonRow[]): number {
	if (own.level != null) return own.level;
	const levels = (some: ComparisonRow[]) =>
		some.flatMap((row) => (row.level == null ? [] : [row.level]));
	const equals = levels(rows.filter((row) => row.first >= own.first && row.second >= own.second));
	return equals.length ? Math.min(...equals) : Math.max(1, ...levels(rows));
}

const address = (name: string) => name.toLowerCase().replaceAll(' ', '-');
const listOf = (category: string, facet?: string, value?: string) =>
	`/items/?category=${category}${facet ? `&${facet}=${encodeURIComponent(value!)}` : ''}`;

export function partKind(name: string): ComparisonKind {
	return {
		slug: address(name),
		one: name,
		many: pluralName(name),
		list: listOf('weapon-part', 'weaponPart', name),
		figures: ['Damage', 'Speed'],
		titles: ['Same or Better in Both', 'More Damage, Slower', 'Faster, Less Damage'],
		worse: 'with less damage, less speed or both',
		byLevel: true
	};
}

const slotNames: Record<string, string> = {
	Head: 'Head Armor',
	Torso: 'Torso Armor',
	Arms: 'Arm Armor',
	Legs: 'Leg Armor',
	Feet: 'Footwear',
	Shoulders: 'Shoulder Armor',
	Knees: 'Knee Armor'
};
const weights: Record<string, number> = { Heavy: 1, Medium: 2, Light: 3, Unarmored: 4 };

/** How a comparison names each way to get an item, the most dependable first. */
const ways: Record<SourceKind, string> = {
	shop: 'Merchant',
	currencyShop: 'Special currency',
	smithing: 'Recipe',
	crafting: 'Recipe',
	cooking: 'Recipe',
	gathering: 'Gathering',
	fishing: 'Fishing',
	farming: 'Farming',
	containerLoot: 'Containers',
	enemyDrop: 'Creatures',
	pickpocketing: 'Pickpocketing',
	debuffKill: 'Kills with a skill',
	pickup: 'On the ground',
	dialogue: 'Dialogue',
	bountyNote: 'Bounty notes',
	settlementDelivery: 'Settlement',
	contract: 'Contracts',
	seasonalGift: 'Seasonal gifts',
	chiseling: 'Chiseling',
	reward: 'Rewards',
	stable: 'Stable',
	archaeology: 'Archaeology',
	skillTree: 'Skill tree',
	skillBook: 'Skill book',
	noteSheet: 'Note sheet',
	event: 'Event',
	randomLoot: 'Random loot'
};

/** The kind a listed item is compared in, or null when the game gives it no figure to compare. */
export function itemKind(
	item: Pick<ItemSummary, 'category' | 'type' | 'cells'>
): ComparisonKind | null {
	if (
		item.category === 'weapon' &&
		item.cells.damage?.number != null &&
		item.cells.speed?.number != null
	) {
		const many = item.type === 'Staff' ? 'Staves' : `${item.type}s`;
		return {
			slug: address(item.type),
			one: item.type,
			many,
			list: listOf('weapon', 'weaponType', item.type),
			figures: ['Damage', 'Speed'],
			titles: ['Same or Better in Both', 'More Damage, Slower', 'Faster, Less Damage'],
			worse: 'with less damage, less speed or both',
			byLevel: false
		};
	}
	if (
		item.category === 'armor' &&
		slotNames[item.type] &&
		item.cells.armor?.number != null &&
		weights[item.cells.armorClass?.text ?? '']
	)
		return {
			slug: address(slotNames[item.type]),
			one: slotNames[item.type],
			many: slotNames[item.type],
			list: listOf('armor', 'armorSlot', item.type),
			figures: ['Armor', 'Weight'],
			titles: ['As Much Armor or More, No Heavier', 'More Armor, Heavier', 'Lighter, Less Armor'],
			worse: 'with less armor, more weight or both',
			byLevel: false
		};
	if (item.category === 'food' && item.cells.heals?.number)
		return {
			slug: 'healing-food',
			one: 'Food',
			many: 'Healing Food',
			list: listOf('food', 'effect', 'Restore Health'),
			figures: ['Heals'],
			titles: ['Heals as Much or More', '', ''],
			worse: 'with less healing',
			byLevel: false
		};
	return null;
}

/** The items of a kind that a player can get, as comparison rows. */
export function itemRows(
	items: ItemSummary[],
	kind: ComparisonKind,
	own?: string
): ComparisonRow[] {
	return items.flatMap((item) => {
		if (item.key !== own && item.status !== 'obtainable') return [];
		if (itemKind(item)?.slug !== kind.slug) return [];
		const cell = item.category === 'weapon' ? item.cells.speed : item.cells.armorClass;
		const second = item.category === 'weapon' ? cell?.number : weights[cell?.text ?? ''];
		return [
			{
				key: item.key,
				name: item.name,
				slug: item.slug,
				fragment: item.versionId ?? null,
				render: null,
				icon: item.icon ?? null,
				first: (item.cells.damage ?? item.cells.armor ?? item.cells.heals)!.number!,
				second: second ?? 0,
				...(kind.figures[1] ? { word: cell?.text ?? 'Unknown' } : {}),
				// In the order of the table above, as the list itself has none.
				ways: [
					...new Set(
						(Object.keys(ways) as SourceKind[])
							.filter((source) => item.facets.source?.includes(source))
							.map((source) => ways[source])
					)
				].join(', ')
			}
		];
	});
}

/** The parts of one kind as comparison rows. A part whose figures the game states twice differently has none. */
export function partRows(parts: WeaponPart[], kind: string): ComparisonRow[] {
	return parts.flatMap((part) =>
		part.kind === kind && part.damage != null && part.speed != null
			? [
					{
						key: part.item.key!,
						name: part.item.name,
						slug: part.item.slug ?? null,
						fragment: part.item.fragment ?? null,
						render: part.render ?? null,
						icon: part.render ? null : (part.item.icon ?? null),
						first: part.damage,
						second: part.speed,
						level: part.level,
						inputs: part.inputs.map(({ item, quantity }) => ({
							item: { key: item.key ?? null, name: item.name, slug: item.slug ?? null },
							quantity
						}))
					}
				]
			: []
	);
}

/** The weapon types that take a kind of part, each with the other kinds it needs. */
export function weaponsWith(kind: string, weapons: CraftingData['weapons']) {
	return weapons
		.filter((weapon) => weapon.partKinds.includes(kind))
		.map((weapon) => ({
			name: weapon.name,
			others: weapon.partKinds.filter((other) => other !== kind)
		}));
}
