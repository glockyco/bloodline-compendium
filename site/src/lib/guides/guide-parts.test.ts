import { expect, it } from 'vitest';
import type { EntityReference } from '../site-data.js';
import { guideParts } from './guide-parts.js';

function item(name: string): EntityReference {
	return { kind: 'item', name, slug: name.toLowerCase(), key: name, fragment: null, icon: null };
}

it('keeps the complete item name and does not link fragments or unrelated words', () => {
	const stone = item('Stone'),
		blast = item('Blaststone'),
		focus = item('Stone Focus');
	const text = 'Use Blaststone, Stone Focus and Stone. Keep Stonework, Stone-cut and Stonetop.';
	const parts = guideParts(text, [stone, blast, focus]);
	expect(parts.map((p) => p.text).join('')).toBe(text);
	expect(parts.flatMap((p) => p.entity ?? [])).toEqual([blast, focus, stone]);
	expect(guideParts(text, [])).toEqual([{ text, entity: null }]);
});
it('keeps the station name when directing a reader to its profession', () => {
	const target: EntityReference = {
		...item('Focus Crafting'),
		kind: 'profession',
		slug: 'focus-crafting'
	};
	expect(guideParts('Focus Assembly Table', [target])).toEqual([
		{ text: 'Focus Assembly Table', entity: target }
	]);
});

it('links regular plurals of reviewed items while preserving their text', () => {
	const fossil = item('Pristine Human Fossil');
	const text = '3 Pristine Human Fossils';
	expect(guideParts(text, [fossil])).toEqual([
		{ text: '3 ', entity: null },
		{ text: 'Pristine Human Fossils', entity: fossil }
	]);
});
