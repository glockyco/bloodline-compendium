import type { CreatureFight, CreatureLevel } from '#lib/site-data.js';

export function lowestLevel(fight: CreatureFight | null | undefined) {
	let placed: CreatureLevel | undefined;
	let unplaced: CreatureLevel | undefined;
	for (const { places, events, levels } of fight?.variants ?? []) {
		const row = levels?.rows[0];
		if (!row) continue;
		if (places.length || events.length) {
			if (!placed || row.level < placed.level) placed = row;
		} else if (!unplaced || row.level < unplaced.level) {
			unplaced = row;
		}
	}
	return placed ?? unplaced;
}

export function creatureLevels(fight: CreatureFight | null | undefined): number[] {
	const variants = fight?.variants ?? [];
	const placed = variants.filter(({ places, events }) => places.length || events.length);
	const levels = new Set<number>();
	for (const variant of placed.length ? placed : variants) {
		for (const row of variant.levels?.rows ?? []) levels.add(row.level);
	}
	return [...levels];
}
