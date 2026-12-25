import { expect, it } from 'vitest';
import {
	formatAmount,
	firstRoute,
	itemUseRow,
	pluralName,
	sortSources,
	sourceContext,
	summaryConditions,
	summaryContext
} from './acquisition.js';
import fixture from '../../../fixtures/site-data/items/lanternedge.json';
import type { ItemPage, ItemUse, RelationCondition, Source, SourceKind } from '../site-data.js';
const item = fixture as ItemPage;

it('sends a displayed recipe level without a repeated condition or an unused category', () => {
	const source = item.sources[0];
	const level: RelationCondition = {
		kind: 'proficiencyLevel',
		label: 'Requires level 4',
		value: 4,
		entity: null
	};
	const condition: RelationCondition = {
		kind: 'gameState',
		label: 'Requires a lit forge',
		value: null,
		entity: null
	};
	const use: ItemUse = {
		item: source.entity,
		kind: 'smithing',
		name: source.name,
		conditions: [level, condition],
		relationId: source.relationId,
		quantity: 3,
		outputCategory: 'Weapon'
	};
	const row = itemUseRow(use);
	expect(row.level).toBe(4);
	expect(row.conditions).toEqual([condition]);
	expect(row).not.toHaveProperty('outputCategory');
	const merchantPlaces = [
		{ kind: 'place' as const, key: 'Place:Valley', slug: 'valley', name: 'Valley', icon: null }
	];
	const payment = itemUseRow({
		...use,
		kind: 'currencyShop',
		merchantKey: 'merchant:1',
		merchantPlaces
	});
	expect(payment.merchantKey).toBe('merchant:1');
	expect(payment.conditions).toEqual(use.conditions);
	expect(payment.merchantPlaces).toEqual(merchantPlaces);
	expect(row).not.toHaveProperty('merchantKey');
	expect(row).not.toHaveProperty('merchantPlaces');
});

it('keeps item quantities separate from the chance per container', () => {
	const source = item.sources.find((entry) => entry.kind === 'containerLoot')!;
	expect(formatAmount(source.amount!)).toBe('1 to 2');
	expect(sourceContext(source)).toBe('50.8% to 86.6% per container');
});

it('gives no chance where the selection rule is unknown', () => {
	const source = item.sources.find((entry) => entry.kind === 'containerLoot')!;
	const odds = { event: 'container' as const, chance: null, expected: null, unknown: 'Unknown.' };
	expect(sourceContext({ ...source, odds })).toBeNull();
});

it('orders comparable shop prices before selecting the answer summary', () => {
	const sources = sortSources(item.sources.filter((source) => source.kind === 'shop'));
	expect(sources[0].price?.amount).toBe(45);
	// The base value 45 at neutral respect's multiplier of 1.4 costs 63.
	expect(sourceContext(sources[0])).toBe('63 gold');
});

const container = item.sources.find((entry) => entry.kind === 'containerLoot')!;
const withChance = (chance: number, highestChance?: number | null) => ({
	...container,
	odds: { ...container.odds!, chance, highestChance }
});

it('states a chance in a summary only when every source shares it, and otherwise its range', () => {
	expect(summaryContext([withChance(0.5), withChance(0.5)])).toBe('50% per container');
	expect(summaryContext([withChance(0.017), withChance(0.385)])).toBe(
		'1.7% to 38.5% per container'
	);
	// A source without a known chance leaves the summary without one.
	expect(summaryContext([withChance(0.5), { ...container, odds: null }])).toBeNull();
});

it('formats a source chance range and falls back to its lower bound when no upper bound is set', () => {
	expect(sourceContext(withChance(0.125, 0.375))).toBe('12.5% to 37.5% per container');
	expect(sourceContext(withChance(0.125))).toBe('12.5% per container');
	expect(sourceContext(withChance(0.125, null))).toBe('12.5% per container');
	expect(sourceContext(withChance(0.0001, 0.0005))).toBe(
		'about 1 in 10,000 to 1 in 2,000 per container'
	);
});

it('summarizes both bounds across ranged and fixed source chances', () => {
	expect(summaryContext([withChance(0.125, 0.75)])).toBe('12.5% to 75% per container');
	expect(summaryContext([withChance(0.125, 0.75), withChance(0.25, 0.5)])).toBe(
		'12.5% to 75% per container'
	);
	expect(summaryContext([withChance(0.125, 0.375), withChance(0.75)])).toBe(
		'12.5% to 75% per container'
	);
	expect(summaryContext([withChance(0.5, null)])).toBe('50% per container');
});

it('orders sources by their highest chance without mutating the input', () => {
	const ranged = { ...withChance(0.125, 0.75), name: 'Ranged' };
	const fixed = { ...withChance(0.5), name: 'Fixed' };
	const nullable = { ...withChance(0.25, null), name: 'Nullable' };
	const zero = { ...withChance(0, 0), name: 'Zero' };
	const unknown = { ...container, name: 'Unknown', odds: null };
	const sources = [unknown, nullable, fixed, zero, ranged];
	expect(sortSources(sources)).toEqual([ranged, fixed, nullable, zero, unknown]);
	expect(sources).toEqual([unknown, nullable, fixed, zero, ranged]);
});

it('puts the source that asks for less first when chances are equal', () => {
	const gated = {
		...withChance(0.5),
		name: 'A',
		conditions: [
			{ entity: null, kind: 'gameState' as const, label: 'Requires a Magma Rod', value: null }
		]
	};
	const open = { ...withChance(0.5), name: 'B', conditions: [] };
	const best = { ...gated, odds: { ...gated.odds, chance: 0.6 } };
	expect(sortSources([gated, open, best])).toEqual([best, open, gated]);
});

it('states the range of levels when the summarized recipes need different levels of one skill', () => {
	const level = (value: number) => ({
		...container,
		conditions: [
			{
				entity: null,
				kind: 'proficiencyLevel' as const,
				label: `Requires Weaponsmithing level ${value}`,
				value
			}
		]
	});
	expect(summaryConditions([level(10), level(14), level(40)])).toEqual([
		'Requires Weaponsmithing level 10 to 40'
	]);
	expect(summaryConditions([level(12), level(12)])).toEqual(['Requires Weaponsmithing level 12']);
	expect(summaryConditions([level(12), { ...container, conditions: [] }])).toEqual([]);
});

it('omits unconfirmed routes from previews and search descriptions', () => {
	const unconfirmed = { ...container, kind: 'dialogue' as const, unconfirmed: true };
	const confirmed = { ...container, unconfirmed: false };
	expect(firstRoute([unconfirmed], ['dialogue'])).toBeNull();
	expect(firstRoute([unconfirmed, confirmed], ['dialogue', 'containerLoot'])).toBe(
		'Found in a Stargazer cache in Glass Reach, 50.8% to 86.6% per container.'
	);
	expect(
		firstRoute(
			[{ ...unconfirmed, kind: 'containerLoot', name: 'Unused cache' }, confirmed],
			['containerLoot']
		)
	).toBe('Found in a Stargazer cache in Glass Reach, 50.8% to 86.6% per container.');
});

it('describes a pickup by its place and odds, and a placed item as always there', () => {
	const pickup = {
		...container,
		kind: 'pickup' as const,
		unconfirmed: false,
		odds: { ...container.odds!, event: 'lootSpot' as const }
	};
	expect(firstRoute([pickup], ['pickup'])).toBe(
		'Picked up in Glass Reach, 50.8% to 86.6% per spawn point.'
	);
	const placed = { ...pickup, odds: { ...pickup.odds, chance: 1, highestChance: null } };
	expect(sourceContext(placed)).toBe('Always');
});

it('names givers as a sentence does: containers with an article, creatures in the plural, roles with the', () => {
	const creature = {
		...container,
		kind: 'enemyDrop' as const,
		name: 'Hill Troll',
		unconfirmed: false
	};
	const highwayman = { ...creature, name: 'Highwayman Archer' };
	const shop = {
		...container,
		kind: 'shop' as const,
		name: 'Shopkeeper',
		odds: null,
		unconfirmed: false
	};
	const building = { ...shop, name: 'Armorer', settlement: true, places: [] };
	const lost = { ...container, name: 'Chest', places: [], unconfirmed: false };
	expect(firstRoute([creature], ['enemyDrop'])).toMatch(/^Dropped by Hill Trolls in Glass Reach/);
	expect(firstRoute([highwayman], ['enemyDrop'])).toMatch(/^Dropped by Highwayman Archers/);
	const shopWithSharedTitle = { ...shop, name: 'Fountain Keeper' };
	expect(firstRoute([shopWithSharedTitle], ['shop'], new Set(['Fountain Keeper']))).toBe(
		'Sold by the Fountain Keeper in Glass Reach.'
	);
	expect(firstRoute([shop], ['shop'])).toBe('Sold by the Shopkeeper in Glass Reach.');
	expect(firstRoute([building], ['shop'])).toBe("Sold by your settlement's Armorer.");
	expect(firstRoute([lost], ['containerLoot'])).toMatch(/^Found in a Chest, location unknown/);
	expect(pluralName('Spirit of the Forest')).toBe('Spirits of the Forest');
	expect(pluralName('Fairy')).toBe('Fairies');
	expect(pluralName('Deer')).toBe('Deer');
});

it('counts an item currency instead of pluralizing its name', () => {
	const source = item.sources.find((entry) => entry.kind === 'currencyShop')!;
	expect(sourceContext(source)).toBe('3 × Cinderpear');
	expect(summaryContext([source, source])).toBe('3 × Cinderpear');
});

const namedSource = (kind: SourceKind, name: string, place?: string): Source => ({
	...container,
	kind,
	name,
	odds: null,
	places: place ? [{ ...container.places[0], name: place }] : [],
	price: null,
	unconfirmed: false
});

it.each([
	[
		'skillBook',
		'Skill book',
		'The Glennheim Hills',
		'Learned from a skill book in The Glennheim Hills'
	],
	[
		'noteSheet',
		'Note sheet',
		'The Hills of Delvenaugh',
		'Learned from a note sheet in The Hills of Delvenaugh'
	],
	['noteSheet', 'Note sheet', undefined, 'Learned from a note sheet, location unknown'],
	['stable', 'Stable', 'Elderglen', 'Sold at the Stable in Elderglen'],
	[
		'gathering',
		'Sandstone Deposit',
		'Dry Buttes camp',
		'Gathered from a Sandstone Deposit in Dry Buttes camp'
	],
	['farming', 'Potato Seeds', undefined, 'Harvested after planting Potato Seeds'],
	['farming', 'Candyberry', undefined, 'Harvested after planting a Candyberry'],
	['seasonalGift', 'Christmas Present', 'Thronhild', 'Found in a Christmas Present in Thronhild'],
	[
		'chiseling',
		'Chiseling Station',
		"The Mage's College: Main Hall",
		"Chiseled at the Chiseling Station in The Mage's College: Main Hall"
	],
	['containerLoot', 'Filled Barrels', 'The Pale Pass', 'Found in Filled Barrels in The Pale Pass'],
	[
		'containerLoot',
		'Spare Parts',
		'The Pale Pass',
		'Found in a Spare Parts container in The Pale Pass'
	],
	['containerLoot', 'The Chest', 'Wolfden Priory', 'Found in The Chest in Wolfden Priory'],
	['shop', 'Linens of Woodhurst', 'Woodhurst', 'Sold by Linens of Woodhurst'],
	[
		'enemyDrop',
		'Bandit Defending',
		'Elderglen Woods',
		'Dropped by Bandits Defending in Elderglen Woods'
	],
	[
		'enemyDrop',
		'Stormward Faithful',
		'Squalls End',
		'Dropped by Stormward Faithful in Squalls End'
	],
	['event', 'A fall in The Elderglen Woods', undefined, 'Unlocked by a fall in The Elderglen Woods']
] satisfies [SourceKind, string, string | undefined, string][])(
	'writes a %s named %s as part of its own acquisition phrase',
	(kind, name, place, expected) => {
		expect(firstRoute([namedSource(kind, name, place)], [kind])).toBe(`${expected}.`);
	}
);

it('gives each of two ways its own location or event', () => {
	const crate = namedSource('containerLoot', 'Crate');
	const supply = namedSource('containerLoot', 'Dwarven Supply Crate', 'The Pale Pass');
	expect(
		firstRoute(
			[
				{ ...crate, events: [{ name: 'Airship Crash', kind: 'calendar', page: crate.entity }] },
				supply
			],
			['containerLoot']
		)
	).toBe('Found in a Crate during Airship Crash and a Dwarven Supply Crate in The Pale Pass.');
});

it('distinguishes free shop stock from purchases made through dialogue', () => {
	const digby = namedSource('shop', 'Digby Dobbs', 'Woodhurst Underground');
	const mysha = namedSource('dialogue', 'Mysha Bullock', 'Woodhurst');
	expect(firstRoute([{ ...digby, price: { amount: 0, currency: null } }], ['shop'])).toBe(
		'Available from Digby Dobbs in Woodhurst Underground, Free.'
	);
	expect(firstRoute([{ ...mysha, price: { amount: 120, currency: null } }], ['dialogue'])).toBe(
		'Obtained in dialogue from Mysha Bullock in Woodhurst, 120 gold.'
	);
});

it('names the station for a recipe rather than counting duplicate stations or repeating the product', () => {
	const sandwich = namedSource('cooking', 'Red Wrangler Sandwich');
	const fire = { ...sandwich.entity, name: 'Cooking Fire' };
	const recipe = {
		station: fire,
		output: 1,
		experience: null,
		level: null,
		learned: null,
		profession: null
	};
	expect(
		firstRoute(
			[
				{ ...sandwich, recipe },
				{ ...sandwich, recipe }
			],
			['cooking']
		)
	).toBe('Cooked at the Cooking Fire.');
	expect(firstRoute([{ ...sandwich, recipe: { ...recipe, station: null } }], ['cooking'])).toBe(
		'Cooked.'
	);
});

it('keeps the contract requirement in the reward preview', () => {
	const board: Source = {
		...namedSource('contract', 'Guild Board', 'Glass Reach'),
		conditions: [
			{ kind: 'gameState', label: 'Requires guild membership', entity: null, value: null }
		]
	};
	expect(firstRoute([board], ['contract'])).toBe(
		'Earned from contracts at Guild Board in Glass Reach. Requires guild membership.'
	);
});
