import { entryText, routeText, sortSources, summarize, summaryContext } from './acquisition.js';
import { formatNumber } from '../format.js';
import { sourceHeadings } from '../labels.js';
import type { ItemPage, ItemStatus, Source, SourceKind } from '../site-data.js';

/** What a page says about an item without a known way to get it, on the page and in its description. */
export const statusSentence: Record<ItemStatus, string> = {
	obtainable: '',
	noKnownSource: 'No known source.',
	notInNormalPlay: 'This item cannot be obtained in normal play.'
};

// Words ending in s that name one thing, such as Gladius, Lens and the title A Walk in the Woods.
const singular = new Set(['Lens', 'Molasses', 'Woods']);

/** Whether a name takes "are", as Leather Pants and Bandit's Daggers do: its head noun is a plural. */
export function isPlural(name: string): boolean {
	const head = name
		.replace(/ \([^)]*\)$/, '')
		.split(/ of | with /)[0]
		.trim()
		.split(' ')
		.at(-1)!;
	return (
		/feet$/i.test(head) || (/[^s]s$/.test(head) && !/(us|is)$/.test(head) && !singular.has(head))
	);
}

const armorSlots: Record<string, string> = {
	Head: 'head armor',
	Torso: 'torso armor',
	Arms: 'arm armor',
	Legs: 'leg armor',
	Feet: 'foot armor',
	Shoulders: 'shoulder armor',
	Knees: 'knee armor'
};
const weaponWords: Record<string, string> = {
	'One Handed Weapon': 'one-handed weapon',
	'Two Handed Weapon': 'two-handed weapon'
};
const categoryNouns: Record<string, string> = {
	Material: 'material',
	Food: 'food item',
	Potion: 'potion',
	'Quest Item': 'quest item',
	Note: 'note',
	'Trade Goods': 'trade good'
};

function article(phrase: string): string {
	return /^[aeiou]/i.test(phrase) && !/^one\b/i.test(phrase) ? `an ${phrase}` : `a ${phrase}`;
}

const countable = (noun: string, plural: boolean) => (plural ? `${noun}s` : article(noun));

/** What kind of item it is, as the noun phrase after "is" or "are". */
export function typePhrase(item: Pick<ItemPage, 'name' | 'type' | 'category' | 'facts'>): string {
	const category = item.category.name;
	const plural = isPlural(item.name);
	if (category === 'Armor') {
		if (item.type === 'Amulet') return 'jewelry';
		if (item.type === 'Support') return countable('support item', plural);
		const slot = armorSlots[item.type] ?? `${item.type.toLowerCase()} armor`;
		const armorClass = item.facts.find((fact) => fact.stat === 'armorType')?.text;
		return armorClass && ['Light', 'Medium', 'Heavy'].includes(armorClass)
			? `${armorClass.toLowerCase()} ${slot}`
			: slot;
	}
	if (category === 'Weapon') {
		const word = weaponWords[item.type] ?? item.type.toLowerCase();
		return countable(word, plural);
	}
	if (category === 'Weapon Part')
		return `${countable(item.type.toLowerCase(), plural)} for smithing weapons`;
	if (category === 'Currency') return plural ? 'currency' : 'a currency';
	if (category === 'Mount') return countable('mount', plural);
	return countable(categoryNouns[category] ?? 'item', plural);
}

function statSentence(
	item: Pick<ItemPage, 'name' | 'category' | 'facts' | 'projectileGroups'>
): string | null {
	const number = (stat: string) => item.facts.find((fact) => fact.stat === stat)?.number;
	const plural = isPlural(item.name);
	// A description states only damage that is known, so a group with unknown body damage is left out.
	const groups = item.projectileGroups?.filter(
		(group) => !group.condition && group.bodyHitDamage != null
	);
	if (item.category.name === 'Weapon' && groups?.length) {
		return groups
			.map((group, index) => {
				const body = formatNumber(group.bodyHitDamage!);
				const head =
					group.headHitDamage == null ? '' : `, ${formatNumber(group.headHitDamage)} on a headshot`;
				const hits = `${body} damage${group.count > 1 || index > 0 ? ' each' : ''}${head}.`;
				if (index > 0)
					return `Each shot also fires ${formatNumber(group.count)} ${group.projectile} that deal ${hits}`;
				return group.count === 1
					? `${plural ? 'They deal' : 'It deals'} ${hits}`
					: `${plural ? 'They fire' : 'It fires'} ${formatNumber(group.count)} ${group.projectile} that deal ${hits}`;
			})
			.join(' ');
	}
	const damage = number('damage');
	if (item.category.name === 'Weapon' && damage)
		return `${plural ? 'They deal' : 'It deals'} ${formatNumber(damage)} damage.`;
	const armor = number('armorRating');
	if (item.category.name === 'Armor' && armor)
		return `${plural ? 'They add' : 'It adds'} ${formatNumber(armor)} armor.`;
	return null;
}

/**
 * The first way the page lists, as its summary line names it, with the first seller's price. The price has to hold for
 * every seller the sentence names, so give a range where one name stands for sellers with different prices.
 */
function firstWay(sources: Source[], shared: ReadonlySet<string>): string | null {
	for (const kind of Object.keys(sourceHeadings) as SourceKind[]) {
		const group = sortSources(sources.filter((source) => source.kind === kind));
		if (!group.length) continue;
		const summary = summarize(kind, group, shared);
		const [entry] = summary.entries;
		// Names joined by "and" share one place, which the last of them carries.
		const later =
			summary.joiner === ' and '
				? summary.entries.find((other) => other.place || other.event || other.unknown)
				: null;
		const where = entry
			? entryText({
					...entry,
					place: entry.place ?? later?.place ?? null,
					event: entry.event ?? later?.event,
					unknown: entry.unknown || (!entry.place && !entry.event && later?.unknown)
				})
			: summary.places.join(' and ');
		const price = group[0].price ? summaryContext([group[0]]) : null;
		const route = [summary.verb, where].filter(Boolean).join(' ');
		return routeText(
			kind,
			`${route}${price ? ` for ${price === 'Free' ? 'free' : price}` : ''}`.replace(' ,', ','),
			summary
		);
	}
	return null;
}

/**
 * The description search engines and chat apps show for an item: what it is, its damage or armor, and the first way
 * to get it, as wiki descriptions open. `shared` holds the merchant names that several merchants share.
 */
export function describeItem(
	item: ItemPage,
	confirmedSources: Source[],
	shared: ReadonlySet<string> = new Set()
): string {
	return [
		`${item.name} ${isPlural(item.name) ? 'are' : 'is'} ${typePhrase(item)} in The Bloodline.`,
		statSentence(item),
		firstWay(confirmedSources, shared) ?? statusSentence[item.status]
	]
		.filter(Boolean)
		.join(' ');
}
