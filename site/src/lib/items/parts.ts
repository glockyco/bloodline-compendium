import type { CraftingData, ItemRender, WeaponPart } from '../site-data.js';

/** A weapon part as a comparison row shows it. */
export interface PartRow {
	name: string;
	slug: string | null;
	fragment: string | null;
	key: string | null;
	render: ItemRender | null;
	/** The inventory icon, which stands in for a part without a render. */
	icon: string | null;
	damage: number;
	speed: number;
	/** The level its recipe needs, null for a part that no recipe makes. */
	level: number | null;
	inputs: { item: { key: string | null; name: string; slug: string | null }; quantity: number }[];
}

export interface PartGroup {
	title: string;
	rows: PartRow[];
	count: number;
}

export interface PartComparison {
	groups: PartGroup[];
	/** Parts that add no more damage and no more speed, and less of at least one. */
	worse: number;
	/** Parts that need a higher level than the reader's. */
	higher: number;
}

/** The rows of a group that a page shows before the reader asks for more. */
export const partPreview = 6;

/** The parts of one kind as comparison rows. A part whose figures the game states twice differently has none. */
export function partRows(parts: WeaponPart[], kind: string): PartRow[] {
	return parts.flatMap((part) =>
		part.kind === kind && part.damage != null && part.speed != null
			? [
					{
						name: part.item.name,
						slug: part.item.slug ?? null,
						fragment: part.item.fragment ?? null,
						key: part.item.key ?? null,
						render: part.render ?? null,
						icon: part.render ? null : (part.item.icon ?? null),
						damage: part.damage,
						speed: part.speed,
						level: part.level,
						inputs: part.inputs.map(({ item, quantity }) => ({
							item: { key: item.key ?? null, name: item.name, slug: item.slug ?? null },
							quantity
						}))
					}
				]
			: []
	);
}

const byLevel = (a: PartRow, b: PartRow) =>
	(a.level ?? 0) - (b.level ?? 0) || a.name.localeCompare(b.name, 'en');
const byDamage = (a: PartRow, b: PartRow) =>
	b.damage - a.damage || b.speed - a.speed || byLevel(a, b);
const bySpeed = (a: PartRow, b: PartRow) =>
	b.speed - a.speed || b.damage - a.damage || byLevel(a, b);

/**
 * What the other parts of the same kind gain over a part, for a reader whose level reaches them. A finished weapon adds
 * up its parts, so a part that adds more of one figure and no less of the other is better in every weapon.
 */
export function compareParts(
	own: { key: string | null; damage: number; speed: number },
	rows: PartRow[],
	level: number,
	limit = Infinity
): PartComparison {
	// Only parts that a recipe makes are a choice at a level.
	const others = rows.filter((row) => row.key !== own.key && row.level != null);
	const reached = others.filter((row) => row.level! <= level);
	const same = reached.filter((row) => row.damage >= own.damage && row.speed >= own.speed);
	const stronger = reached.filter((row) => row.damage > own.damage && row.speed < own.speed);
	const faster = reached.filter((row) => row.speed > own.speed && row.damage < own.damage);
	return {
		groups: [
			{ title: 'Same or Better in Both', rows: same.sort(byDamage) },
			{ title: 'More Damage, Slower', rows: stronger.sort(byDamage) },
			{ title: 'Faster, Less Damage', rows: faster.sort(bySpeed) }
		]
			.filter((group) => group.rows.length)
			.map((group) => ({ ...group, count: group.rows.length, rows: group.rows.slice(0, limit) })),
		worse: reached.length - same.length - stronger.length - faster.length,
		higher: others.length - reached.length
	};
}

/** The weapon types that take a kind of part, each with the other kinds it needs. */
export function weaponsWith(kind: string, weapons: CraftingData['weapons']) {
	return weapons
		.filter((weapon) => weapon.partKinds.includes(kind))
		.map((weapon) => ({
			name: weapon.name,
			others: weapon.partKinds.filter((other) => other !== kind)
		}));
}

/** The address segment of a part kind, such as dagger-blade. */
export const partSlug = (kind: string) => kind.toLowerCase().replaceAll(' ', '-');

/**
 * The level a comparison starts at: the part's own. A part that no recipe makes starts where a player can first make one
 * that is no worse, or at the highest level when none is.
 */
export function startLevel(own: PartRow, rows: PartRow[]): number {
	if (own.level != null) return own.level;
	const levels = (some: PartRow[]) => some.flatMap((row) => (row.level == null ? [] : [row.level]));
	const equals = levels(rows.filter((row) => row.damage >= own.damage && row.speed >= own.speed));
	return equals.length ? Math.min(...equals) : Math.max(1, ...levels(rows));
}
