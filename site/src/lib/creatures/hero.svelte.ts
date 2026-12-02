import { formatNumber, formatPercent } from '#lib/format.js';
import { plainText } from '#lib/links.js';
import type { CreatureLevels, CreaturePortraitSet, CreatureVariant } from '#lib/site-data.js';
import { defenceFacts, levelOutcomes, type FightFact } from './fight.js';

/** The reader's level and the creature level they look at. */
export class LevelPicker {
	playerLevel = $state<number | undefined>(1);
	chosenLevel = $state<number | undefined>();
	invalid = $state(false);
	readonly #levels: () => CreatureLevels;
	readonly #result = $derived.by(() => levelOutcomes(this.#levels(), this.playerLevel));
	readonly selected = $derived.by(
		() => this.outcomes.find((row) => row.level === this.chosenLevel) ?? this.likeliest[0]
	);
	readonly possible = $derived.by(() => this.outcomes.filter((row) => row.chance > 0));

	constructor(levels: () => CreatureLevels) {
		this.#levels = levels;
	}
	get outcomes() {
		return this.#result.outcomes;
	}
	get likeliest() {
		return this.#result.likeliest;
	}
	get lowest() {
		return this.outcomes[0].level;
	}
	get highest() {
		return this.outcomes.at(-1)!.level;
	}
	/** What the reader's level means for the creature's, in one sentence. */
	get spawnLine() {
		const { possible } = this;
		return possible.length === 1
			? `At your level, it spawns at level ${formatNumber(possible[0].level)}.`
			: `At your level, it can spawn at levels ${formatNumber(possible[0].level)} to ${formatNumber(possible.at(-1)!.level)}.`;
	}
}

/** One defence of a creature as a row: a label, a short value, and what qualifies it. */
export interface DefenceRow {
	label: string;
	/** A rule of the game that holds for every creature, shown on the label's hint. */
	rule?: string;
	value: string;
	valueHint?: string;
	/** Whether the value says the creature lacks the defence, which reads quieter. */
	quiet?: boolean;
	/** Whether the value is a sentence and not a figure or a word. */
	prose?: boolean;
	/** Magic disciplines, linked with their icons in place of the value. */
	schools?: string[];
	note?: string;
	moves?: FightFact['moves'];
	/** The short line of a creature's own defence, such as "Carries a shield.". */
	line?: string;
}

const reactions = [
	{ fact: 'Blocks your swings', label: 'Block' },
	{ fact: 'Staggered by a hit', label: 'Stagger' },
	{ fact: 'Knocked down', label: 'Knockdown' },
	{ fact: 'Parry disarms it', label: 'Disarmed by a Parry' },
	{ fact: 'Can be dismembered', label: 'Dismember' },
	{ fact: 'Can be executed', label: 'Execute' }
] as const;
const regionNames = [
	['head', 'Head'],
	['torso', 'Body'],
	['arms', 'Arms'],
	['legs', 'Legs']
] as const;
const armorRule =
	'Each hit comes off armor while any is left, the hit that breaks it too, and only then off health.';

function verdict(
	label: string,
	variant: CreatureVariant,
	fact?: FightFact
): { mark: string; condition?: string } {
	if (!fact) return { mark: 'Unknown' };
	const { value } = fact;
	if (value === 'No' || value === 'Never') return { mark: 'No' };
	if (value === 'By every knockdown move') return { mark: 'Yes', condition: `${value}.` };
	if (value === 'Yes' || value === 'Always' || fact.moves) return { mark: 'Yes' };
	const chance = /^([\d.,]+%)/.exec(value)?.[1];
	if (chance) {
		const conditional = value.slice(chance.length).replace(/^, /, '');
		return { mark: chance, condition: conditional ? conditional + '.' : undefined };
	}
	if (label === 'Disarmed by a Parry' && variant.defences.disarmChance !== null)
		return {
			mark: `≈${formatPercent((Math.min(100, variant.defences.disarmChance) + 1) / 101)}`
		};
	if (value === 'Not by any knockdown move') return { mark: 'No', condition: `${value}.` };
	return {
		mark: 'Yes',
		condition: value.replace(/^Always, /, '').replace(/^./, (letter) => letter.toUpperCase()) + '.'
	};
}

const protection = ['Armor', 'Guard', 'Armor and Guard'];
/** A creature's own defences, and what qualifies its armor or guard, whose figure the bar under the picture shows. */
export function ownRows(rows: DefenceRow[]): DefenceRow[] {
	return rows.filter((row) => row.prose || (protection.includes(row.label) && row.note));
}

/**
 * A defence of a creature's own as its short line from the catalog, and everything the row says for the hint behind
 * it. A row without a line shows the hint's text.
 */
export function ownLine(row: DefenceRow): { line: string; more: string } {
	const more = plainText([row.prose && `${row.value}.`, row.note].filter(Boolean).join(' '));
	return { line: row.line ?? more, more };
}

/** A creature's defences in the order a player meets them: what absorbs a hit, what interrupts it, what finishes it. */
export function defenceRows(
	variant: CreatureVariant,
	portraits: CreaturePortraitSet[],
	links: Record<string, unknown>
): DefenceRow[] {
	const facts = defenceFacts(variant, links);
	const find = (label: string) => facts.find((fact) => fact.label === label);
	const rows: DefenceRow[] = [];
	const guard = find('Guard');
	const shield = guard ? variant.defences.own.find(({ label }) => label === 'Shield') : undefined;
	// A class's own note on its armor qualifies the armor row and is no row of its own.
	const ownArmor = variant.armor
		? variant.defences.own.find(({ label }) => label === 'Armor')
		: undefined;
	// A shield user's guard and shield read as one paragraph, since its guard is its shield.
	if (guard)
		rows.push({
			label: 'Guard',
			value: formatNumber(variant.guard!),
			// What to do comes first, then why, as in every other defence's hint.
			note: [shield && `${shield.value}.`, guard.detail, shield?.detail].filter(Boolean).join(' '),
			...(shield ? { line: shield.line } : {})
		});
	else if (variant.armor)
		rows.push({
			label: 'Armor',
			value: formatNumber(variant.armor),
			rule: armorRule,
			...(ownArmor ? { note: `${ownArmor.value}.`, line: ownArmor.line } : {})
		});
	else if (variant.armor === 0) rows.push({ label: 'Armor and Guard', value: 'None', quiet: true });
	else rows.push({ label: 'Armor and Guard', value: 'Unknown' });
	for (const own of variant.defences.own)
		if (own !== shield && own !== ownArmor)
			rows.push({
				label: own.label,
				line: own.line,
				value: own.value,
				prose: true,
				...(own.detail ? { note: own.detail } : {})
			});
	const knockdown = variant.defences.knockdown;
	for (const { fact: factLabel, label } of reactions) {
		// The moves that knock it down are named, so a reader learns which of theirs to use.
		if (label === 'Knockdown' && knockdown?.ragdoll && knockdown.by.length) {
			rows.push({ label, value: 'Yes', moves: { by: knockdown.by, notBy: knockdown.notBy } });
			continue;
		}
		const fact = find(factLabel);
		const { mark, condition } = verdict(label, variant, fact);
		const note = [condition, fact?.detail].filter(Boolean).join(' ');
		rows.push({
			label,
			value: mark,
			quiet: mark === 'No',
			...(note ? { note } : {}),
			...(fact?.moves ? { moves: fact.moves } : {})
		});
	}
	const crit = find('Crit spots');
	if (crit?.hint) rows.push({ label: 'Crit Spots', value: crit.value, valueHint: crit.hint });
	else if (crit?.detail) {
		const hashes = variant.portraitHashes;
		const images = portraits
			.flatMap(({ images }) => images)
			.filter(({ hash }) => !hashes?.length || hashes.includes(hash));
		const regions = regionNames
			.filter(
				([region]) =>
					variant.defences.critSockets === 'human' ||
					images.some(({ critSpots }) => critSpots[region].length)
			)
			.map(([, name]) => name);
		rows.push({
			label: 'Crit Spots',
			rule: `A crit spot can appear during a fight. ${crit.detail}`,
			value: regions.length ? regions.join(', ') : crit.value
		});
	} else
		rows.push({
			label: 'Crit Spots',
			value: crit?.value ?? 'Unknown',
			quiet: crit?.value === 'None'
		});
	const magic = find('Resists or weak to');
	const resists = variant.defences.resists ?? [];
	const weaknesses = variant.defences.weaknesses ?? [];
	if (!magic) rows.push({ label: 'Magic', value: 'Unknown' });
	else if (!resists.length && !weaknesses.length)
		rows.push({ label: 'Magic', value: 'No resistances or weaknesses', quiet: true });
	else {
		if (resists.length)
			rows.push({
				label: 'Resists',
				rule: 'It takes 25% of the usual damage from magic it resists.',
				value: resists.join(', '),
				schools: resists
			});
		if (weaknesses.length)
			rows.push({
				label: 'Weak to',
				rule: 'It takes 125% of the usual damage from magic it is weak to.',
				value: weaknesses.join(', '),
				schools: weaknesses
			});
	}
	return rows;
}
