import { formatNumber, formatPercent, plural } from '../format.js';
import type {
	CreatureFight,
	CreatureLevels,
	CreatureVariant,
	EntityReference
} from '../site-data.js';
import { lowestLevel } from './levels.js';

/** Fighting stats for the preview, with the lowest encounter alongside the most common variant's defences. */
export function fightLines(fight: CreatureFight | null): string[] | null {
	let variant: CreatureVariant | undefined;
	let mostPlaces = -1;
	for (const candidate of fight?.variants ?? []) {
		const places = candidate.places.length + candidate.events.length;
		if (places > mostPlaces) {
			variant = candidate;
			mostPlaces = places;
		}
	}
	if (!variant) return null;
	const lowest = lowestLevel(fight);
	const attacks = variant.attacks.length + Number(variant.ordinaryHit !== 'none');
	return [
		...(lowest
			? [`Level ${formatNumber(lowest.level)}+ · ${formatNumber(lowest.health)} max health`]
			: []),
		...(variant.guard !== null
			? [`Guard ${formatNumber(variant.guard)}`]
			: variant.armor
				? [`Armor ${formatNumber(variant.armor)}`]
				: []),
		plural(attacks, 'attack', 'attacks')
	];
}

/** One labelled fact of a creature, with a sentence or the moves that explain it below the value. */
export interface FightFact {
	label: string;
	/** The value, with links as text written for the site writes them. */
	value: string;
	/** Why the value reads as it does, shown on hover. */
	hint?: string;
	/** A sentence below the value, with links as text written for the site writes them. */
	detail?: string;
	/** The moves that knock it down and those that do not, named below the value. */
	moves?: { by: EntityReference[]; notBy: EntityReference[] };
}

/** A creature level with the chance that a creature of these levels spawns at it for a character level. */
export type LevelOutcome = CreatureLevels['rows'][number] & { chance: number };

/**
 * The levels a creature can spawn at for a character level, each with its chance, and the likeliest of them. The game
 * draws an offset from the character level by these weights and keeps the result within the creature's levels.
 */
export function levelOutcomes(levels: CreatureLevels, characterLevel: number | undefined) {
	const first = levels.rows[0].level;
	const last = levels.rows.at(-1)!.level;
	const weights = new Map<number, number>();
	const at = Math.max(1, Math.trunc(characterLevel ?? 1));
	let total = 0;
	for (const [offset, weight] of levels.weights) {
		const level = Math.min(last, Math.max(first, levels.base + at + offset));
		weights.set(level, (weights.get(level) ?? 0) + weight);
		total += weight;
	}
	const outcomes: LevelOutcome[] = levels.rows.map((row) => ({
		...row,
		chance: (weights.get(row.level) ?? 0) / total
	}));
	const max = Math.max(...outcomes.map((row) => row.chance));
	return { outcomes, likeliest: outcomes.filter((row) => row.chance === max) };
}

const metres = (units: number) => `${formatNumber(units / 100)}\u00a0m`;
const yesNo = (value: boolean) => (value ? 'Yes' : 'No');

/** A percent field of the game, such as a block chance of 10, as a reader reads it. */
const percent = (value: number) => formatPercent(value / 100);

// What a hit on a crit spot does. How often a spot appears is left out until the lab sees one appear unforced.
const critDetail =
	'A hit there deals double damage, four times with a rapier. The head can daze it, an arm make it bleed, a leg knock it down.';

/**
 * How a creature stands up to a player, in the order a player meets it in a fight. `links` are the site's link
 * targets, so a magic type links to its discipline where it has a page.
 */
export function defenceFacts(
	variant: CreatureVariant,
	links: Record<string, unknown>
): FightFact[] {
	const { defences } = variant;
	const facts: FightFact[] = [];
	if (variant.guard !== null)
		facts.push({
			label: 'Guard',
			value: `${formatNumber(variant.guard)} stamina instead of armor`,
			detail:
				'Its shield is its guard. Hits on the shield drain guard, which refills 5 a second after 5\u00a0s without a hit. Once guard runs out, the creature is Exhausted for 10\u00a0s.'
		});
	if (defences.guardBlocks)
		facts.push({ label: 'Blocks your swings', value: 'With its shield, while its guard lasts' });
	else if (defences.blockChance !== null)
		facts.push({
			label: 'Blocks your swings',
			value:
				defences.blockChance <= 0
					? 'Never'
					: defences.blockChance >= 100
						? 'Always, unless it is attacking'
						: `${percent(defences.blockChance)}, ${percent(Math.min(100, defences.blockChance * 2))} while defending`
		});
	if (defences.staggerChance !== null)
		facts.push({
			label: 'Staggered by a hit',
			value:
				defences.staggerChance >= 100
					? 'Always'
					: defences.staggerChance <= 0
						? 'Never'
						: percent(defences.staggerChance)
		});
	if (defences.knockdown) facts.push(knockdownFact(defences.knockdown, defences.critSockets));
	facts.push({
		label: 'Parry disarms it',
		value:
			defences.disarmChance === null
				? 'No'
				: `About ${formatPercent((Math.min(100, defences.disarmChance) + 1) / 101)} of parries`
	});
	if (defences.dismember !== null)
		facts.push({ label: 'Can be dismembered', value: yesNo(defences.dismember) });
	if (defences.execute !== null)
		facts.push({ label: 'Can be executed', value: yesNo(defences.execute) });
	if (defences.critSockets === 'human')
		facts.push({ label: 'Crit spots', value: 'Head, body, arms and legs', detail: critDetail });
	else if (defences.critSockets === 'own')
		facts.push({ label: 'Crit spots', value: 'On its own body parts', detail: critDetail });
	else if (defences.critSockets === 'none') facts.push({ label: 'Crit spots', value: 'None' });
	else if (defences.critSockets === 'unknown')
		facts.push({
			label: 'Crit spots',
			value: 'Unknown',
			hint: 'Its body lacks the parts crit spots usually sit on.'
		});
	if (defences.resists !== null && defences.weaknesses !== null)
		facts.push(magicFact(defences.resists, defences.weaknesses, links));
	for (const own of defences.own)
		facts.push({
			label: own.label,
			value: own.value,
			...(own.detail ? { detail: own.detail } : {})
		});
	return facts;
}

function knockdownFact(
	knockdown: NonNullable<CreatureVariant['defences']['knockdown']>,
	sockets: CreatureVariant['defences']['critSockets']
): FightFact {
	const label = 'Knocked down';
	if (!knockdown.ragdoll) return { label, value: 'Never' };
	const by = knockdown.by;
	const notBy = knockdown.notBy;
	if (!by.length)
		return {
			label,
			value: sockets === 'human' ? 'Only by a leg crit' : 'Not by any knockdown move'
		};
	if (!notBy.length) return { label, value: 'By every knockdown move' };
	return { label, value: 'By some knockdown moves', moves: { by, notBy } };
}

export function disciplineTarget(name: string): string {
	return `discipline:${name.toLowerCase().replace(/ /g, '-')}`;
}

export function magicNames(names: string[], links: Record<string, unknown>): string {
	return names
		.map((name) => {
			const target = disciplineTarget(name);
			return target in links ? `[${name}](${target})` : name;
		})
		.join(' and ');
}

function magicFact(
	resists: string[],
	weaknesses: string[],
	links: Record<string, unknown>
): FightFact {
	const label = 'Resists or weak to';
	if (!resists.length && !weaknesses.length) return { label, value: 'Nothing' };
	const parts = [
		...(resists.length ? [`Resists ${magicNames(resists, links)}`] : []),
		...(weaknesses.length ? [`weak to ${magicNames(weaknesses, links)}`] : [])
	];
	const value = parts.join(', ');
	return {
		label,
		value: value.charAt(0).toUpperCase() + value.slice(1),
		detail: [
			...(resists.length ? ['Magic it resists deals 25% of its damage.'] : []),
			...(weaknesses.length ? ['Magic it is weak to deals 125% of its damage.'] : [])
		].join(' ')
	};
}

const movement: Record<NonNullable<CreatureVariant['behaviour']['moves']>, string | null> = {
	foot: null,
	animal: null,
	flies: 'Flies',
	rides: 'Rides a mount'
};

/** How a creature behaves around a player before and during a fight. */
export function behaviourFacts(variant: CreatureVariant): FightFact[] {
	const { behaviour } = variant;
	const facts: FightFact[] = [];
	if (behaviour.attacks === false) facts.push({ label: 'Attacks you', value: 'Never' });
	if (behaviour.notice)
		facts.push({
			label: 'Notices you',
			value: `Within ${metres(behaviour.notice.distance)}${behaviour.notice.sight ? ', if it can see you' : ''}`
		});
	const moves = behaviour.moves && movement[behaviour.moves];
	if (moves) facts.push({ label: 'Moves', value: moves });
	// Any creature can be frightened into running away, and most on foot climb, so a line says only what a player
	// would not assume.
	if (behaviour.flees) facts.push({ label: 'Runs away', value: 'Yes' });
	if (behaviour.climbs === false && behaviour.moves !== 'flies')
		facts.push({ label: 'Climbs after you', value: 'No' });
	if (behaviour.kicksObjects) facts.push({ label: 'Kicks objects at you', value: 'Yes' });
	return facts;
}
