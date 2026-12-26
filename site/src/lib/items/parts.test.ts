import { expect, it } from 'vitest';
import { compareParts, startLevel, type PartRow } from './parts.js';

const row = (name: string, damage: number, speed: number, level: number): PartRow => ({
	name,
	slug: name,
	fragment: null,
	key: name,
	render: null,
	icon: null,
	damage,
	speed,
	level,
	inputs: []
});
const own = row('own', 19, 1, 8);
const rows = [
	own,
	row('twin', 19, 1, 4),
	row('heavy', 25, 0.8, 8),
	row('light', 18, 1.1, 7),
	row('poor', 18, 1, 2),
	row('later', 30, 1.2, 12)
];

it('groups the other parts by what they gain at the reader level', () => {
	const found = compareParts(own, rows, 8);
	expect(found.groups.map((group) => group.rows.map((part) => part.name))).toEqual([
		['twin'],
		['heavy'],
		['light']
	]);
	expect(found).toMatchObject({ worse: 1, higher: 1 });
});

it('offers better parts once the reader level reaches them', () => {
	const found = compareParts(own, rows, 12);
	expect(found.groups[0].rows.map((part) => part.name)).toEqual(['later', 'twin']);
	expect(found.higher).toBe(0);
});

it('leaves out parts that no recipe makes', () => {
	const found = compareParts(own, [...rows, { ...row('relic', 40, 2, 1), level: null }], 12);
	expect(found.groups[0].rows.map((part) => part.name)).toEqual(['later', 'twin']);
});

it('starts a part without a recipe where a player can first match it', () => {
	expect(startLevel({ ...own, level: null }, rows)).toBe(4);
	expect(startLevel({ ...own, level: null, damage: 99 }, rows)).toBe(12);
});

it('counts the rows a preview leaves out', () => {
	expect(compareParts(own, rows, 12, 1).groups[0]).toMatchObject({
		count: 2,
		rows: [{ name: 'later' }]
	});
});
