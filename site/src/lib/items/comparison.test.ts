import { expect, it } from 'vitest';
import { compare, itemKind, itemRows, startLevel, type ComparisonRow } from './comparison.js';
import type { ItemSummary } from '../site-data.js';

const row = (
	name: string,
	first: number,
	second: number,
	level: number | null = null
): ComparisonRow => ({
	key: name,
	name,
	slug: name,
	fragment: null,
	render: null,
	icon: null,
	first,
	second,
	level
});
const titles: [string, string, string] = ['both', 'first', 'second'];
const parts = { titles, byLevel: true };
const gear = { titles, byLevel: false };
const own = row('own', 19, 1, 8);
const rows = [
	own,
	row('twin', 19, 1, 4),
	row('heavy', 25, 0.8, 8),
	row('light', 18, 1.1, 7),
	row('poor', 18, 1, 2),
	row('later', 30, 1.2, 12)
];
const names = (found: ReturnType<typeof compare>) =>
	found.groups.map((group) => [group.title, ...group.rows.map((entry) => entry.name)]);

it('groups the others by what they gain at the reader level', () => {
	const found = compare(own, rows, parts, 8);
	expect(names(found)).toEqual([
		['both', 'twin'],
		['first', 'heavy'],
		['second', 'light']
	]);
	expect(found).toMatchObject({ worse: 1, higher: 1 });
});

it('puts the best part a level reaches first and leaves out those no recipe makes', () => {
	const found = compare(own, [...rows, row('relic', 40, 2)], parts, 12);
	expect(names(found)[0]).toEqual(['both', 'later', 'twin']);
});

it('puts the next step up first where no level decides', () => {
	const found = compare(own, [own, row('best', 90, 1), row('next', 21, 1)], gear);
	expect(names(found)).toEqual([['both', 'next', 'best']]);
});

it('counts the rows a preview leaves out', () => {
	expect(compare(own, rows, parts, 12, 1).groups[0]).toMatchObject({
		count: 2,
		rows: [{ name: 'later' }]
	});
});

it('starts a part without a recipe where a player can first match it', () => {
	expect(startLevel({ ...own, level: null }, rows)).toBe(4);
	expect(startLevel({ ...own, level: null, first: 99 }, rows)).toBe(12);
});

it('compares armor by slot, counting lighter as better, and only what a player can get', () => {
	const armor = (key: string, rating: number, weight: string, status = 'obtainable') =>
		({
			key,
			name: key,
			slug: key,
			category: 'armor',
			type: 'Torso',
			status,
			cells: { armor: { number: rating, text: null }, armorClass: { number: null, text: weight } },
			facets: { source: ['shop'] }
		}) as unknown as ItemSummary;
	const items = [
		armor('own', 5, 'Medium'),
		armor('plate', 9, 'Heavy'),
		armor('lost', 9, 'Light', 'noKnownSource')
	];
	const kind = itemKind(items[0])!;
	expect(names(compare(itemRows(items, kind)[0], itemRows(items, kind), kind))).toEqual([
		['More Armor, Heavier', 'plate']
	]);
});

it('does not compare a weapon whose speed is unknown', () => {
	const cells = { damage: { number: 12, text: null } };
	const weapon = { category: 'weapon', type: 'Spear', cells };
	expect(itemKind(weapon)).toBeNull();
	expect(
		itemKind({ ...weapon, cells: { ...cells, speed: { number: 3, text: 'Average' } } })?.slug
	).toBe('spear');
});
