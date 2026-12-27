import type { CategoryLink, EntityReference, PlaceItem, SourceKind } from '#lib/site-data.js';

/** One way a thing at a place gives items. */
export interface Role {
	kind: SourceKind;
	items: PlaceItem[];
}
export interface PlaceThing {
	entity: EntityReference;
	roles: Role[];
	relationIds: string[];
}
/** An item with who or what gives it at the place. */
export interface Good {
	item: EntityReference;
	category: CategoryLink;
	/** People, puzzles or a workbench by name. What lies loose or is fished has none. */
	givers: string[];
	line: string;
	relationIds: string[];
}

/** What people hand over. Everything else a player finds without them. */
const trades: SourceKind[] = ['shop', 'currencyShop', 'stable', 'dialogue'];
/** Creatures and resources list what they give on their own pages, and containers have a part of their own. */
const elsewhere: EntityReference['kind'][] = ['creature', 'resource', 'container', 'contractBoard'];
export const isTrader = (thing: PlaceThing) =>
	thing.roles.some(({ kind }) => trades.includes(kind));

const names = new Intl.ListFormat('en', { type: 'conjunction' });
function lineOf(kind: SourceKind, givers: string[]): string {
	if (kind === 'fishing') return 'Fished';
	if (!givers.length) return 'On the ground';
	const text =
		givers.length > 2 ? `${givers[0]} and ${givers.length - 1} others` : names.format(givers);
	return kind === 'chiseling' ? `Chiseled at the ${text}` : text;
}

/** Every item once, either what people here have or what a player finds here, by name. */
export function goodsOf(things: readonly PlaceThing[], from: 'people' | 'place'): Good[] {
	const goods = new Map<string, Omit<Good, 'line'> & { kind: SourceKind }>();
	for (const { entity, roles, relationIds } of things) {
		if (elsewhere.includes(entity.kind)) continue;
		const isNamed = !['pickup', 'place', 'activity'].includes(entity.kind);
		for (const { kind, items } of roles) {
			if (trades.includes(kind) !== (from === 'people')) continue;
			for (const { item, category } of items) {
				const key = item.key ?? item.name;
				let good = goods.get(key);
				if (!good) goods.set(key, (good = { item, category, givers: [], relationIds: [], kind }));
				if (isNamed && !good.givers.includes(entity.name)) good.givers.push(entity.name);
				good.relationIds.push(...relationIds);
			}
		}
	}
	return [...goods.values()]
		.map(({ kind, ...good }) => ({ ...good, line: lineOf(kind, good.givers) }))
		.toSorted((a, b) => a.item.name.localeCompare(b.item.name, 'en'));
}

/** What the containers of one name can hold together, because a player cannot tell two crates apart. */
export function containersOf(
	things: readonly PlaceThing[]
): { name: string; items: EntityReference[] }[] {
	return [
		...Map.groupBy(
			things.filter(({ entity }) => entity.kind === 'container'),
			({ entity }) => entity.name
		)
	]
		.map(([name, same]) => {
			const items = same.flatMap(({ roles }) => roles.flatMap(({ items }) => items));
			return {
				name,
				items: [
					...new Map(items.map(({ item }) => [item.key ?? item.name, item])).values()
				].toSorted((a, b) => a.name.localeCompare(b.name, 'en'))
			};
		})
		.toSorted((a, b) => a.name.localeCompare(b.name, 'en'));
}

/** What someone without a page does for a player, such as "Sells weapons, armor and more". */
export function tradeLine(roles: readonly Role[], plurals: Record<string, string>): string | null {
	const trade = roles.filter(({ kind }) => kind === 'shop' || kind === 'currencyShop');
	const from = trade.length ? trade : roles;
	if (!from.length) return null;
	const counts = Map.groupBy(
		from.flatMap(({ items }) => items),
		({ category }) => category.slug
	);
	const kinds = [...counts]
		.toSorted((a, b) => b[1].length - a[1].length)
		.map(([slug, items]) => (plurals[slug] ?? items[0].category.name).toLowerCase());
	const text = kinds.length > 2 ? `${kinds.slice(0, 2).join(', ')} and more` : kinds.join(' and ');
	const verb = trade.length || from.some(({ kind }) => kind === 'stable') ? 'Sells' : 'Offers';
	return `${verb} ${text}`;
}
