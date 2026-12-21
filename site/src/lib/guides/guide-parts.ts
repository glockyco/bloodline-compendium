import type { EntityReference } from '../site-data.js';
import type { LinkPart } from '../links.js';

// Link only reviewed subjects of this guide. A word like Stone can
// refer to an item, a resource or part of a longer name.
export function guideParts(text: string, refs: EntityReference[]): LinkPart[] {
	const parts: LinkPart[] = [];
	let start = 0;
	const matches = refs
		.flatMap((entity) => {
			const label =
				entity.kind === 'profession' && entity.slug === 'focus-crafting'
					? 'Focus Assembly Table'
					: entity.name;
			const pattern = new RegExp(
				'(?<![\\w-])' +
					label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
					(entity.kind === 'item' && !label.endsWith('s') ? 's?' : '') +
					'(?![\\w-])',
				'g'
			);
			return Array.from(text.matchAll(pattern), (match) => ({
				index: match.index,
				text: match[0],
				entity
			}));
		})
		.sort((a, b) => a.index - b.index || b.text.length - a.text.length);
	for (const match of matches) {
		if (match.index < start) continue;
		if (match.index > start) parts.push({ text: text.slice(start, match.index), entity: null });
		parts.push({ text: match.text, entity: match.entity });
		start = match.index + match.text.length;
	}
	if (start < text.length) parts.push({ text: text.slice(start), entity: null });
	return parts;
}
