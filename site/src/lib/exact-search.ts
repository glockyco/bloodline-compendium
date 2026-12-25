import type { SearchResult } from './search.js';
import type { ListRecord } from './items/search-lists.js';
import type { EntityKindDefinition } from './site-data.js';
import { browseKinds } from './entities.js';

import { nameForms, searchKey } from './name-search.js';

/** Resolve within the already loaded title bucket. Keep the index compact and exact matches first. */
export function titleMatches(entries: TitleEntry[], query: string): SearchResult[] {
	const key = searchKey(query);
	const forms = new Set(nameForms(key));
	const exact: SearchResult[] = [];
	const alternate: SearchResult[] = [];
	const guides: SearchResult[] = [];
	for (const [name, result, source] of entries) {
		if (source === 'guide') {
			if (name === key || nameForms(name).some((form) => forms.has(form))) guides.push(result);
			continue;
		}
		if (name === key) exact.push(result);
		else if (forms.size && nameForms(name).some((form) => forms.has(form))) alternate.push(result);
	}
	return [...exact, ...alternate, ...guides];
}

// All prefixes typed after the first character share a file. Never interpolate user input into a path.
export function titleBucket(text: string): string {
	const first = searchKey(text).charAt(0);
	return /^[a-z]$/.test(first) ? first : 'other';
}

export type TitleEntry = [string, SearchResult, 'guide'?];

// Try only complete names or reviewed activities after a question prefix.
// The original query remains first and still goes to full-text search.
export function titleQueries(query: string): string[] {
	const key = searchKey(query);
	const subject = key
		.replace(/[?]+$/u, '')
		.trim()
		.replace(/^(?:where (?:is|are)|where(?: can| do) i find|how (?:to|do i|can i)|find) /u, '');
	return [
		...new Set(
			[key, subject, subject !== key ? subject.replace(/^the /u, '') : subject].filter(Boolean)
		)
	];
}
// Names players use when searching for catches. Scope variants to their item pages.
const itemAliases = new Map<string, string[]>([
	['/items/soulfly/', ['soulflies', 'soul fly', 'soul flies']],
	['/items/tree-hopper/', ['tree hoppers', 'treehopper', 'treehoppers']]
]);

export function titleEntries(
	kinds: EntityKindDefinition[],
	entities: SearchResult[],
	lists: ListRecord[]
): TitleEntry[] {
	const entries: TitleEntry[] = [];
	function add(result: SearchResult, aliases: string[] = []) {
		for (const name of new Set([result.title, ...aliases].map(searchKey)))
			if (name) entries.push([name, result]);
	}
	for (const { path, label } of browseKinds(kinds))
		add({ url: path, title: label, kind: 'List', detail: null, icon: null });
	add({ url: '/planner/', title: 'Character Planner', kind: 'Page', detail: null, icon: null }, [
		'Planner'
	]);
	for (const result of entities) add(result, itemAliases.get(result.url));
	for (const { url, title, detail, icon, words } of lists)
		add({ url, title, detail, icon, kind: 'List' }, words);
	return entries;
}

export function mergeResults(
	primary: SearchResult[],
	other: SearchResult[],
	limit: number
): SearchResult[] {
	const steps = new Set<string>();
	const unique = new Map<string, SearchResult>();
	for (const result of [...primary, ...other]) {
		// Pagefind returns the whole article even when a reviewed step already
		// answers the query. Keep distinct steps and item variants addressable.
		const key = result.url.split('#')[0];
		if (!result.url.includes('#') && steps.has(key)) continue;
		if (result.url.startsWith('/quests/') && result.url.includes('#')) steps.add(key);
		if (!unique.has(result.url)) unique.set(result.url, result);
	}
	return [...unique.values()].slice(0, limit);
}
