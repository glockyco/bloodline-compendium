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
	for (const [name, result] of entries) {
		if (name === key) exact.push(result);
		else if (forms.size && nameForms(name).some((form) => forms.has(form))) alternate.push(result);
	}
	return [...exact, ...alternate];
}

// All prefixes typed after the first character share a file. Never interpolate user input into a path.
export function titleBucket(text: string): string {
	const first = searchKey(text).charAt(0);
	return /^[a-z]$/.test(first) ? first : 'other';
}

export type TitleEntry = [string, SearchResult];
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
	for (const result of entities) add(result);
	for (const { url, title, detail, icon, words } of lists)
		add({ url, title, detail, icon, kind: 'List' }, words);
	return entries;
}

export function mergeResults(
	primary: SearchResult[],
	other: SearchResult[],
	limit: number
): SearchResult[] {
	const unique = new Map<string, SearchResult>();
	for (const result of [...primary, ...other])
		if (!unique.has(result.url)) unique.set(result.url, result);
	return [...unique.values()].slice(0, limit);
}
