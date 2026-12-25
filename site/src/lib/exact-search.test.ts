import { searchKey } from './name-search.js';
import { expect, it } from 'vitest';
import {
	mergeResults,
	titleQueries,
	titleMatches,
	titleBucket,
	titleEntries
} from './exact-search.js';
import type { SearchResult } from './search.js';

const item: SearchResult = {
	url: '/items/leaf/',
	title: 'Leaf',
	kind: 'Item',
	detail: 'Food',
	icon: null
};
it('puts exact names first even outside the text limit, retaining distinct matching destinations', () => {
	const other = { ...item, url: '/resources/leaf/', kind: 'Resource' };
	const matches = titleEntries([], [item, other], [])
		.filter(([name]) => name === 'leaf')
		.map(([, entry]) => entry);
	const text = Array.from({ length: 10 }, (_, i) => ({ ...item, url: '/items/leaf-' + i + '/' }));
	expect(mergeResults(matches, [...text, item], 3)).toEqual([item, other, text[0]]);
	expect(mergeResults(matches, [item, other], 8)).toEqual([item, other]);
});
it('matches normalized punctuation and spacing without conflating different names', () => {
	expect(searchKey('  Baker’s    Bread ')).toBe("baker's bread");
	expect(searchKey('Leaf II')).not.toBe(searchKey('Leaf'));
	expect(titleBucket('  Ａxe')).toBe('a');
	expect(titleBucket('../')).toBe('other');
});

it('ranks exact punctuation first and preserves distinct pages before full text', () => {
	const smith = { ...item, title: "Smith's Hammer", url: '/smith/' };
	const smiths = { ...item, title: 'Smiths Hammer', url: '/smiths/' };
	const entries = titleEntries([], [smith, smiths], []);
	expect(titleMatches(entries, 'smiths hammer')).toEqual([smiths, smith]);
	expect(titleMatches(entries, 'Smith’s Hammer')).toEqual([smith, smiths]);
	expect(mergeResults(titleMatches(entries, 'smiths hammer'), [item, smith], 3)).toEqual([
		smiths,
		smith,
		item
	]);
});

it('keeps variant words and meaningful symbols while tolerating omitted punctuation', () => {
	const helm = { ...item, title: 'Moon-O-Wisp Helm (Blue)' };
	const entries = titleEntries(
		[],
		[
			helm,
			{ ...item, title: 'Moon-O-Wisp Helm (Red)' },
			{ ...item, title: 'Moon-O-Wisp Helm (Blue) +1' }
		],
		[]
	);
	for (const q of ['moon o wisp helm blue', 'moonowisp helm blue', 'Moon‑O‑Wisp Helm (Blue)'])
		expect(titleMatches(entries, q)).toEqual([helm]);
	for (const q of ['moon o wisp helm', '()', '-', 'moon o wisp helm blue 1'])
		expect(titleMatches(entries, q)).toEqual([]);
});

it('resolves catch questions without expanding similarly named items', () => {
	const fly = { ...item, title: 'Soulfly', url: '/items/soulfly/' };
	const hopper = { ...item, title: 'Tree Hopper', url: '/items/tree-hopper/' };
	const entries = titleEntries([], [fly, hopper, { ...item, title: 'Soulfly Wing' }], []);
	const lookup = (question: string) =>
		titleQueries(question).flatMap((q) => titleMatches(entries, q));
	expect(lookup('Where do I find soulflies?')).toEqual([fly]);
	expect(lookup('soul fly')).toEqual([fly]);
	expect(lookup('treehopper')).toEqual([hopper]);
	expect(lookup('Where are tree hoppers?')).toEqual([hopper]);
	expect(lookup('soul flies wings')).toEqual([]);
});
