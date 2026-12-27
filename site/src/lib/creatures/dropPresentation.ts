import type { CreaturePage, EntityReference, SourceEvent } from '#lib/site-data.js';

const separateRollNote = 'Comes from a separate roll, in addition to the normal drop.';

function encounterKeys(places: EntityReference[], events: SourceEvent[]) {
	return new Set([
		...places.map(({ key, name }) => `place:${key ?? name}`),
		...events.map(({ kind, name }) => `${kind}:${name}`)
	]);
}

export function dropPresentation(creature: CreaturePage) {
	const encounters = encounterKeys(creature.places, creature.events);
	// Kinds of one name share a page. Where one of them lives in the world, what only an unplaced kind drops stands
	// apart under Only in the Game Files, as on the item's page.
	const dropped = creature.unconfirmed
		? creature.drops
		: creature.drops.filter(({ unconfirmed }) => !unconfirmed);
	const separateRollCount = dropped.filter(({ notes }) => notes.includes(separateRollNote)).length;
	const rows = dropped.map((drop) => {
		const locations = encounterKeys(drop.places, drop.events);
		const anywhere =
			locations.size > 0 &&
			locations.size === encounters.size &&
			[...locations].every((key) => encounters.has(key));
		const separateRoll =
			separateRollCount > 1 &&
			separateRollCount !== dropped.length &&
			drop.notes.includes(separateRollNote);
		const notes =
			separateRollCount > 1 ? drop.notes.filter((note) => note !== separateRollNote) : drop.notes;
		return { drop, anywhere, separateRoll, notes };
	});
	// An item can have more than one drop entry. Keep those chances separate but count the item once.
	const count = new Set(rows.map(({ drop: { item } }) => item.key ?? item.slug ?? item.name)).size;
	const allAnywhere = rows.length > 0 && rows.every(({ anywhere }) => anywhere);
	// A civilian's loot is its pocket, which only pickpocketing gives.
	const pocket = rows.length > 0 && rows.every(({ drop }) => drop.odds?.event === 'pickpocket');
	const line = [
		pocket
			? 'You can pickpocket each person once. A success also gives you 5 to 25 gold.'
			: allAnywhere && rows.length > 1 && 'Each item can drop wherever this creature lives.',
		separateRollCount > 1 &&
			(separateRollCount === rows.length
				? 'These items come from a separate roll, in addition to the normal drop.'
				: 'Items marked "Separate roll" come from a separate roll, in addition to the normal drop.')
	]
		.filter(Boolean)
		.join(' ');
	const unused = creature.drops.filter((drop) => !dropped.includes(drop));
	return { line: line || undefined, allAnywhere, count, rows, pocket, unused };
}
