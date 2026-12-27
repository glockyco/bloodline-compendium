import type { Fact, ItemPage } from '../site-data.js';
import { titleCase } from '../labels.js';
import { factValue } from '../stats.js';
import { formatNumber } from '../format.js';
import { neutralMultiplier, pricesByRespect, sellPrice } from '../rules/price.js';

export interface CardLine {
	fact: Fact;
	text: string;
}

/** The card pairs weapon speed with applied damage, or armor class with armor. */
export function cardLines(facts: Fact[]): { first: CardLine | null; second: CardLine | null } {
	const find = (stat: string) => facts.find((fact) => fact.stat === stat);
	const speed = find('speed');
	const bodyHitDamage = find('bodyHitDamage');
	const damage = bodyHitDamage ?? find('damage');
	const type = find('armorType');
	const armor = find('armorRating');
	if (speed || damage)
		return {
			first: speed ? { fact: speed, text: speed.text ?? 'Unknown' } : null,
			second: damage
				? {
						fact: damage,
						text: `Damage: ${factValue(damage) ?? 'Unknown'}`
					}
				: null
		};
	if (type || armor)
		return {
			first: type && type.text !== 'Unarmored' ? { fact: type, text: `Type: ${type.text}` } : null,
			second: armor ? { fact: armor, text: `ARMOR: ${factValue(armor) ?? 'Unknown'}` } : null
		};
	return { first: null, second: null };
}

/** A value a row shows, with the reason when it is unknown. */
export interface DetailValue {
	text: string;
	unknown: string | null;
	/** What a value that is known depends on. */
	hint?: string | null;
}

export interface DetailRow {
	key: string;
	label: string;
	values: DetailValue[];
	prose: boolean;
}

const detailValue = (fact: Fact): DetailValue => ({
	text: factValue(fact) ?? 'Unknown',
	unknown: factValue(fact) == null ? (fact.unknown ?? null) : null
});

const effectStats = new Set(['effect', 'effects']);

/**
 * Ranged projectile groups supply their damage table instead of repeating the same facts in rows.
 * A food's or potion's effects share one Effects row where the first of them stands, because the numbers of the game's effect slots mean nothing to a
 * player. Its restoration amount, which the item list's Heals column reads, is already the amount of a Restore
 * Health or Restore Mana effect.
 */
export function detailRows(
	facts: Fact[],
	projectileGroups?: ItemPage['projectileGroups']
): DetailRow[] {
	const { first, second } = cardLines(facts);
	const shown = facts.filter(
		(fact) =>
			fact !== first?.fact &&
			(fact !== second?.fact || fact.stat === 'bodyHitDamage') &&
			fact.stat !== 'restorationAmount' &&
			(!projectileGroups?.length ||
				!['bodyHitDamage', 'headHitDamage', 'projectilesPerShot', 'chargedBodyHitDamage'].includes(
					fact.stat
				))
	);
	const effects = shown.filter((fact) => effectStats.has(fact.stat));
	const values = effects.map(detailValue);
	return shown.flatMap((fact) => {
		if (effectStats.has(fact.stat))
			return fact === effects[0] ? [{ key: 'effects', label: 'Effects', values, prose: true }] : [];
		// No screen in the game shows the base value, so Details shows what a merchant pays at neutral respect.
		const sale =
			fact.stat === 'value' && fact.number != null
				? sellPrice.evaluate({ value: fact.number, multiplier: neutralMultiplier })
				: null;
		if (sale?.known)
			return [
				{
					key: 'sells-for',
					label: 'Sells for',
					values: [
						{
							text: `${formatNumber(sale.value)} gold`,
							unknown: null,
							hint: pricesByRespect(fact.number!, 'sell')
						}
					],
					prose: false
				}
			];
		return [
			{
				key: fact.stat + fact.label,
				label: titleCase(fact.label),
				values: [
					fact.stat === 'blockStaminaCost' && fact.number === 50
						? { text: "cost half the attack's damage in stamina", unknown: null }
						: detailValue(fact)
				],
				prose: fact.number == null || fact.stat === 'blockStaminaCost'
			}
		];
	});
}

// What a shield's blocks cost reads as one statement over several rows, so its numbers stay with the worded ones.
const shieldStats = new Set(['extraFullBlocks', 'blockStaminaCost', 'shieldChargeDamage']);

/**
 * The rows of an item page. The figures stand at the top beside the name, starting with those the game prints on its
 * card, and the details keep a section of their own because they need a sentence or belong together.
 */
export function pageRows(item: Pick<ItemPage, 'facts' | 'projectileGroups'>): {
	figures: DetailRow[];
	details: DetailRow[];
	/** The damage table of a weapon whose shot is more than one plain projectile. */
	projectileGroups: ItemPage['projectileGroups'];
} {
	const find = (stat: string) => item.facts.find((fact) => fact.stat === stat);
	const { second } = cardLines(item.facts);
	const card = (label: string, fact?: Fact | null): DetailRow[] =>
		fact ? [{ key: fact.stat, label, values: [detailValue(fact)], prose: false }] : [];
	const type = find('armorType');
	const speed = find('speed');
	const [group, ...more] = item.projectileGroups ?? [];
	// One plain projectile does the damage the card prints, so only its headshot is left to say.
	const plain = group && !more.length && group.count === 1 && !group.condition;
	const projectileGroups = plain ? undefined : item.projectileGroups;
	const lead = [
		...card(type || find('armorRating') ? 'Armor' : 'Damage', second?.fact),
		...(plain ? card('Headshot', find('headHitDamage')) : []),
		...card('Speed', speed),
		...card('Weight', type)
	];
	const shown = new Set(
		[second?.fact, speed, type, plain ? find('headHitDamage') : null].filter((fact) => fact != null)
	);
	const rows = detailRows(
		item.facts.filter((fact) => !shown.has(fact) && !(plain && fact.stat === 'projectilesPerShot')),
		projectileGroups
	);
	const worded = (row: DetailRow) =>
		[...shieldStats].some((stat) => row.key.startsWith(stat)) ||
		(row.prose &&
			row.key !== 'effects' &&
			!row.key.startsWith('damageType') &&
			!row.values.some((value) => value.text === 'Unknown'));
	// What the item does comes before what it is worth.
	const last = (row: DetailRow) => Number(row.key === 'sells-for');
	return {
		figures: [...lead, ...rows.filter((row) => !worded(row)).sort((a, b) => last(a) - last(b))],
		details: rows.filter(worded),
		projectileGroups
	};
}
