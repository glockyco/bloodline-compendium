/** Entries grouped by the town they belong to, both in the order of the alphabet. */
export function byTown<T>(entries: readonly T[], townOf: (entry: T) => { name: string }) {
	return [...Map.groupBy(entries, (entry) => townOf(entry).name)]
		.map(([town, members]) => ({ town, members }))
		.toSorted((a, b) => a.town.localeCompare(b.town, 'en'));
}

/** Quests by name, each followed at once by the ones it opens, so that a reader sees what comes next. */
export function inQuestOrder<
	T extends {
		entity: { key: string | null; name: string };
		previous: { key: string | null } | null;
	}
>(quests: readonly T[]): T[] {
	const sorted = quests.toSorted((a, b) => a.entity.name.localeCompare(b.entity.name, 'en'));
	const isHere = new Set(quests.map(({ entity }) => entity.key));
	const withFollowers = (quest: T): T[] => [
		quest,
		...sorted.filter(({ previous }) => previous?.key === quest.entity.key).flatMap(withFollowers)
	];
	return sorted
		.filter(({ previous }) => !previous || !isHere.has(previous.key))
		.flatMap(withFollowers);
}
