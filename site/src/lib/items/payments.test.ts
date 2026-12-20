import { expect, it } from 'vitest';
import type { ItemUse, RelationCondition, EntityReference } from '../site-data.js';
import { paymentTables } from './payments.js';
import fixture from '../../../fixtures/site-data/items/cinderpear.json';

const offer = fixture.uses.find((use) => use.kind === 'currencyShop') as ItemUse;
const place = (name: string): EntityReference => ({
	key: 'place:' + name,
	kind: 'place',
	name,
	slug: name,
	icon: null
});
const trade = (id: string, key: string | null, ...towns: string[]): ItemUse => ({
	...offer,
	relationId: id,
	merchantKey: key,
	merchantPlaces: towns.map(place)
});
const gate: RelationCondition = {
	kind: 'gameState',
	label: 'Requires membership',
	value: null,
	entity: null
};

it('separates same-name sellers by stable identity and by location while preserving product anchors', () => {
	const { shops } = paymentTables([
		trade('a', '1', 'West'),
		trade('b', '2', 'East'),
		trade('c', '1', 'East'),
		trade('d', '1', 'West')
	]);
	expect(shops.map((s) => s.offers.map((r) => r.index))).toEqual([[1], [2], [0, 3]]);
	expect(shops[2].label).toBe('Orris the Collector · West');
});

it('treats a list of places as a set and does not infer a seller from text alone', () => {
	const { shops } = paymentTables([
		trade('a', '1', 'West', 'East'),
		trade('b', '1', 'East', 'West'),
		trade('c', null, 'East'),
		trade('d', null, 'East')
	]);
	expect(shops.map((s) => s.offers.length)).toEqual([1, 1, 2]);
	expect(paymentTables([])).toEqual({ shared: [], shops: [] });
});

it('keeps individual gates with their offers and checks rows beyond the initial preview', () => {
	const extra = { ...gate, label: 'Requires a permit' };
	const list = Array.from({ length: 12 }, (_, i) => ({
		...trade(String(i), '1'),
		conditions: i === 11 ? [gate] : [{ ...gate }, extra]
	}));
	const { shared, shops } = paymentTables(list);
	expect(shared).toEqual([gate]);
	expect(shops[0].offers[0].local).toEqual([extra]);
	expect(shops[0].offers[11].local).toEqual([]);
	expect(list[0].conditions).toHaveLength(2);
	expect(paymentTables([list[0]]).shared).toEqual([]);
});

it('never promotes restrictions on different entities with the same wording', () => {
	const trades = ['east', 'west'].map((id) => ({
		...trade(id, id),
		conditions: [{ ...gate, entity: place(id) }]
	}));
	expect(paymentTables(trades).shared).toEqual([]);
});
