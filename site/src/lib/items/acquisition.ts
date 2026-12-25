import type { Amount, ItemUse, Odds, OddsEvent, Price, Source, SourceKind } from '../site-data.js';
import { formatChanceRange, formatNumber } from '../format.js';
import { hasArticle, withDefiniteArticle } from '../labels.js';
import { buyPrice, neutralMultiplier } from '../rules/price.js';

export type ItemUseRow = ItemUse & { level?: number };

/** A recipe's proficiency requirement appears as a level in its profession column, not as a condition. */
export function itemUseRow(use: ItemUse): ItemUseRow {
	const {
		conditions,
		item,
		kind,
		name,
		outputType,
		profession,
		quantity,
		relationId,
		merchantKey,
		merchantPlaces
	} = use;
	const level =
		kind === 'currencyShop'
			? null
			: conditions.find((condition) => condition.kind === 'proficiencyLevel')?.value;
	return {
		...(merchantKey ? { merchantKey } : {}),
		...(merchantPlaces?.length ? { merchantPlaces } : {}),
		item,
		kind,
		name,
		outputType,
		profession,
		quantity,
		relationId,
		conditions:
			kind === 'currencyShop'
				? conditions
				: conditions.filter((condition) => condition.kind !== 'proficiencyLevel'),
		...(level != null ? { level } : {})
	};
}

/**
 * What the player pays. A trading price is the base value times the multiplier for the player's respect in the
 * merchant's city, which defaults to neutral respect.
 */
export function payPrice(price: Price, multiplier: number = neutralMultiplier): number {
	if (price.rule !== 'trading') return price.amount;
	const result = buyPrice.evaluate({ value: price.amount, multiplier });
	return result.known ? result.value : price.amount;
}

export function formatAmount(amount: Amount): string {
	return amount.min === amount.max
		? formatNumber(amount.min)
		: `${formatNumber(amount.min)} to ${formatNumber(amount.max)}`;
}

/**
 * A price in gold, or a count of the item a merchant takes as currency, such as 3 × Cinderpear. The sign keeps the
 * item's name as the game spells it, since the game gives no plural.
 */
export function pricePhrase(amount: string, currency: Price['currency']): string {
	return currency ? `${amount} × ${currency.name}` : `${amount} gold`;
}

const oddsLabels: Record<OddsEvent, string> = {
	container: 'per container',
	lootSpot: 'per spawn point',
	kill: 'per kill',
	pickpocket: 'per person',
	delivery: 'per delivery',
	use: 'per use',
	chiselstone: 'per Chiselstone',
	debrisClump: 'per clump',
	catch: 'per catch',
	pick: 'per item gathered'
};

/** A chance's event as a column heading writes it, such as per Container: every word capitalized but per. */
export function headingCase(label: string): string {
	return label.replace(/\b(?!per\b)[a-z]/g, (letter) => letter.toUpperCase());
}

/** What a chance applies to, such as per container. A pick is one item that a gather or harvest yields. */
export function oddsLabel(odds: Odds, kind: SourceKind): string {
	if (odds.event === 'pick') return kind === 'farming' ? 'per item harvested' : 'per item gathered';
	return oddsLabels[odds.event];
}

/**
 * Whether a source gives the item every time, which reads Always, as on the OSRS Wiki. A placed item does, and so
 * does a container that always holds it, such as a locked chest.
 */
export function alwaysThere(odds: Odds, kind: SourceKind): boolean {
	return (
		(kind === 'pickup' || kind === 'containerLoot') &&
		odds.chance === 1 &&
		(odds.highestChance ?? 1) === 1
	);
}

export function sourceContext(source: Source): string | null {
	if (source.price) {
		const amount = payPrice(source.price);
		return amount === 0 ? 'Free' : pricePhrase(formatNumber(amount), source.price.currency);
	}
	if (source.odds?.chance != null) {
		return alwaysThere(source.odds, source.kind)
			? 'Always'
			: `${formatChanceRange(source.odds.chance, source.odds.highestChance ?? source.odds.chance)} ${oddsLabel(source.odds, source.kind)}`;
	}
	return null;
}

export function sortSources(sources: Source[]): Source[] {
	const firstPrice = sources[0]?.price;
	const comparablePrices =
		firstPrice &&
		sources.every(
			(source) =>
				source.price &&
				source.price.currency?.slug === firstPrice.currency?.slug &&
				source.price.currency?.name === firstPrice.currency?.name
		);
	// The cheapest price leads when prices compare, and otherwise the best chance, so the likeliest source is first.
	// Between equal chances, the source that asks for less leads.
	return [...sources].sort((a, b) => {
		if (comparablePrices && a.price && b.price) {
			const difference = payPrice(a.price) - payPrice(b.price);
			if (difference) return difference;
		}
		const chance =
			(b.odds?.highestChance ?? b.odds?.chance ?? -1) -
			(a.odds?.highestChance ?? a.odds?.chance ?? -1);
		if (chance) return chance;
		const conditions = a.conditions.length - b.conditions.length;
		if (conditions) return conditions;
		return a.name.localeCompare(b.name, 'en');
	});
}

export const useHeadings: Partial<Record<SourceKind, string>> = {
	crafting: 'Crafting',
	smithing: 'Smithing',
	cooking: 'Cooking',
	farming: 'Farming',
	reward: 'Reward'
};

/**
 * The words a sentence leads with for each way of getting an item: the section heading's words in sentence case,
 * so "Made by smithing" stands for the heading "Made by Smithing" and "Dropped by" names a creature.
 */
export const sourceVerbs: Record<SourceKind, string> = {
	shop: 'Sold by',
	currencyShop: 'Sold by',
	stable: 'Sold at',
	smithing: 'Made by smithing',
	crafting: 'Crafted',
	cooking: 'Cooked',
	containerLoot: 'Found in',
	randomLoot: 'Found in random container loot',
	enemyDrop: 'Dropped by',
	pickpocketing: 'Pickpocketed from',
	debuffKill: 'Harvested from kills with',
	pickup: 'Picked up',
	dialogue: 'Obtained in dialogue from',
	fishing: 'Fished',
	gathering: 'Gathered from',
	farming: 'Harvested after planting',
	bountyNote: 'Obtained when you accept the quest',
	settlementDelivery: 'Delivered by',
	contract: 'Earned from contracts at',
	seasonalGift: 'Found in',
	archaeology: 'Dug up from',
	chiseling: 'Chiseled at',
	reward: 'Rewarded by',
	skillTree: 'Unlocked in',
	skillBook: 'Learned from a skill book',
	noteSheet: 'Learned from a note sheet',
	event: 'Unlocked by'
};

/** The ways a creature or civilian gives an item, which list it as a creature. */
export const creatureKinds: ReadonlySet<SourceKind> = new Set(['enemyDrop', 'pickpocketing']);

/** The ways of getting an item that a recipe line shows in full instead of a source table. */
export const recipeKinds: ReadonlySet<SourceKind> = new Set(['smithing', 'crafting', 'cooking']);

/** A named giver with its place or event. A shared location is carried by the last entry. */
export interface SummaryEntry {
	name: string;
	place: string | null;
	event?: string | null;
	unknown?: boolean;
}

const irregularPlurals: Record<string, string> = {
	Child: 'Children',
	Deer: 'Deer',
	Dwarf: 'Dwarves',
	Elf: 'Elves',
	Faithful: 'Faithful',
	Fish: 'Fish',
	Goose: 'Geese',
	Infantry: 'Infantry',
	Mouse: 'Mice',
	Samurai: 'Samurai',
	Shaman: 'Shamans',
	Sheep: 'Sheep',
	Wolf: 'Wolves'
};

const creatureQualifier =
	/ of | (?:Defending|Proving Yourself|Ranged|Rumbling Bellies|Spawned|Wandering|Wild|Working)$/;

/** The plural of a creature's name, made on its head noun, such as Goblin Brutes and Spirits of the Forest. */
export function pluralName(name: string): string {
	const split = name.search(creatureQualifier);
	const head = split < 0 ? name : name.slice(0, split);
	const words = head.split(' ');
	const last = words.pop()!;
	const plural =
		irregularPlurals[last] ??
		(/man$/.test(last)
			? last.replace(/man$/, 'men')
			: /[^aeiou]y$/.test(last)
				? last.slice(0, -1) + 'ies'
				: /(s|x|z|ch|sh)$/.test(last)
					? last + 'es'
					: last + 's');
	return [...words, plural].join(' ') + (split < 0 ? '' : name.slice(split));
}

const indefinite = (name: string) =>
	hasArticle.test(name) ? name : `${/^[aeiou]/i.test(name) ? 'an' : 'a'} ${name}`;

// These preset names describe the contents rather than what the player opens.
const containerContents = /^(?:Dwarven Scrap Weapons|Produce Supplies|Spare Parts)$/;
const uncountedResources = /^(?:Aloe|Goblin Mold|Reeds|Stone)$/;
const giverRole =
	/(?:^| )(?:Merchant|Shopkeeper|Tavernkeeper|Quartermaster|Arena Master|Harvest Keeper|Vowkeeper|Militia Leader|Milita Leader|Engineer Workshop|scout)$/;

/** The noun phrase that follows a source's verb, with game names kept as written. */
export function giverPhrase(source: Source, shared: ReadonlySet<string> = new Set()): string {
	const { kind, name } = source;
	if (kind === 'containerLoot' || kind === 'seasonalGift') {
		if (name.endsWith('Barrels')) return name;
		return indefinite(containerContents.test(name) ? `${name} container` : name);
	}
	if (creatureKinds.has(kind)) return hasArticle.test(name) ? name : pluralName(name);
	if (kind === 'event')
		return name.replace(/^(?:A\b|[A-Z](?=[a-z]))/, (word) => word.toLowerCase());
	if (kind === 'skillTree') return `the ${name} tree`;
	if (source.settlement) return `your settlement's ${name}`;
	if (kind === 'gathering') return uncountedResources.test(name) ? name : indefinite(name);
	if (kind === 'farming') return /(?:Seeds|Beans)$/.test(name) ? name : indefinite(name);
	if (kind === 'stable' || kind === 'chiseling' || shared.has(name) || giverRole.test(name))
		return withDefiniteArticle(name);
	if (kind === 'dialogue' && (name === 'Civilian' || name === 'Guard')) return indefinite(name);
	return name;
}

/** One line of the first-screen summary for the sources of one kind. */
export interface SourceSummary {
	verb: string;
	/** The named sources, each with its own place, joined by `joiner`. */
	entries: SummaryEntry[];
	joiner: ', ' | ' and ';
	more: number;
	/** Places named without a source, for items lying on the ground. */
	places: string[];
	context: string | null;
	conditions: string[];
}

/** A range of numbers as one value when they agree and as "from to" otherwise. */
function span(values: number[], format: (value: number) => string): string {
	const min = Math.min(...values);
	const max = Math.max(...values);
	return min === max ? format(min) : `${format(min)} to ${format(max)}`;
}

/**
 * The price or chance that holds for every summarized source: one value when they agree, a range in one currency or
 * per one event otherwise, and nothing when the sources cannot be compared.
 */
export function summaryContext(sources: Source[]): string | null {
	const priced = sources.filter((source) => source.price);
	if (priced.length === sources.length) {
		const currency = priced[0].price!.currency;
		if (!priced.every((source) => source.price!.currency?.key === currency?.key)) return null;
		const amounts = priced.map((source) => payPrice(source.price!));
		if (amounts.every((amount) => amount === 0)) return 'Free';
		return pricePhrase(span(amounts, formatNumber), currency);
	}
	const chances = sources.filter((source) => source.odds?.chance != null);
	if (chances.length !== sources.length) return null;
	const label = oddsLabel(chances[0].odds!, chances[0].kind);
	if (!chances.every((source) => oddsLabel(source.odds!, source.kind) === label)) return null;
	const minimum = Math.min(...chances.map((source) => source.odds!.chance!));
	const maximum = Math.max(
		...chances.map((source) => source.odds!.highestChance ?? source.odds!.chance!)
	);
	return `${formatChanceRange(minimum, maximum)} ${label}`;
}

/**
 * The conditions that hold for every summarized source. A level that every source requires of the same skill is
 * one condition with the range of levels, such as Weaponsmithing level 10 to 40.
 */
export function summaryConditions(sources: Source[]): string[] {
	const [first, ...rest] = sources;
	const shared = first.conditions
		.filter((condition) => condition.kind !== 'proficiencyLevel')
		.map((condition) => condition.label)
		.filter((label) => rest.every((source) => source.conditions.some((c) => c.label === label)));
	const levels = sources.map((source) =>
		source.conditions.filter((condition) => condition.kind === 'proficiencyLevel')
	);
	// The label names the skill around its level, so labels that differ only in the number require one skill.
	const template = (label: string) => label.replace(/\d+/, '#');
	for (const condition of levels[0]) {
		const matching = levels.map((own) =>
			own.find(
				(other) => template(other.label) === template(condition.label) && other.value != null
			)
		);
		if (condition.value == null || matching.some((match) => !match)) continue;
		const values = matching.map((match) => match!.value!);
		shared.push(template(condition.label).replace('#', span(values, String)));
	}
	return [...new Set(shared)];
}

/** Where a source stands, unless its name already gives the place. */
function placeName(source: Source): string | null {
	const place = source.places[0]?.name;
	return !place || source.settlement || source.name.endsWith(` of ${place}`) ? null : place;
}

/** The ways that stand somewhere in the world, so a missing place is worth saying, unlike a recipe or a seed. */
export const placedKinds: ReadonlySet<SourceKind> = new Set([
	'shop',
	'currencyShop',
	'stable',
	'containerLoot',
	'enemyDrop',
	'pickpocketing',
	'dialogue',
	'gathering'
]);

const placeOnlyKinds: Partial<Record<SourceKind, true>> = {
	pickup: true,
	fishing: true,
	skillBook: true,
	noteSheet: true
};

/**
 * The first two givers, each with the place it stands in. Givers that share one place name it once, and a giver
 * whose place is unknown says so. One giver in several places names two of them.
 */
function pairedEntries(
	kind: SourceKind,
	sources: Source[],
	shared: ReadonlySet<string>
): {
	entries: SummaryEntry[];
	joiner: ', ' | ' and ';
	more: number;
} {
	// A settlement building and a merchant of the same name elsewhere are different givers, so phrases group them.
	const phrases = sources.map((source) => giverPhrase(source, shared));
	const names = [...new Set(phrases)];
	const entry = (name: string, group: Source[], limit: number): SummaryEntry => {
		const places = [...new Set(group.map(placeName).filter((place) => place !== null))].slice(
			0,
			limit
		);
		const event = group.find((source) => source.events?.length)?.events?.[0]?.name;
		return {
			name,
			place: places.length ? places.join(' and ') : null,
			event: group.some((source) => source.places.length) ? null : event,
			unknown:
				placedKinds.has(kind) &&
				group.every(
					(source) => !source.settlement && !source.places.length && !source.events?.length
				)
		};
	};
	if (names.length === 1) return { entries: [entry(names[0], sources, 2)], joiner: ', ', more: 0 };
	const shown = names.slice(0, 2).map((name) =>
		entry(
			name,
			sources.filter((_, index) => phrases[index] === name),
			1
		)
	);
	const more = names.length - shown.length;
	if (
		shown.every(
			(entry) =>
				entry.place === shown[0].place &&
				entry.event === shown[0].event &&
				entry.unknown === shown[0].unknown
		)
	) {
		return {
			entries: shown.map((entry, index) => ({
				name: entry.name,
				place: index === shown.length - 1 ? entry.place : null,
				event: index === shown.length - 1 ? entry.event : null,
				unknown: index === shown.length - 1 && entry.unknown
			})),
			joiner: ' and ',
			more
		};
	}
	return { entries: shown, joiner: ', ', more };
}

/** The places of sources a summary names by place alone, such as pickups and fishing spots. */
function placesOf(sources: Source[]): string[] {
	return [
		...new Set(sources.flatMap((source) => (source.places.length ? [source.places[0].name] : [])))
	].slice(0, 2);
}

export function summarize(
	kind: SourceKind,
	sources: Source[],
	shared: ReadonlySet<string> = new Set()
): SourceSummary {
	const context = recipeKinds.has(kind) ? null : summaryContext(sources);
	const conditions = summaryConditions(sources);
	const base = { context, conditions, entries: [], joiner: ', ' as const, more: 0, places: [] };
	const verb = sourceVerbs[kind];
	if (recipeKinds.has(kind)) {
		const station = sources.find((source) => source.recipe?.station)?.recipe?.station;
		return station
			? {
					...base,
					verb: `${verb} at`,
					entries: [{ name: withDefiniteArticle(station.name), place: null }]
				}
			: { ...base, verb };
	}
	if (kind === 'randomLoot') return { ...base, verb };
	if (placeOnlyKinds[kind]) {
		const places = placesOf(sources);
		return {
			...base,
			verb: places.length ? `${verb} in` : verb,
			entries: places.length ? [] : [{ name: '', place: null, unknown: true }],
			places
		};
	}
	const namedVerb =
		context === 'Free' && (kind === 'shop' || kind === 'currencyShop' || kind === 'stable')
			? kind === 'stable'
				? 'Available at'
				: 'Available from'
			: verb;
	return { ...base, verb: namedVerb, ...pairedEntries(kind, sources, shared) };
}

/** An entry as a sentence writes it, with its place or that the place is unknown. */
export function entryText(entry: SummaryEntry): string {
	if (entry.place) return `${entry.name} in ${entry.place}`;
	if (entry.event) return `${entry.name} during ${entry.event}`;
	return entry.unknown ? `${entry.name}, location unknown` : entry.name;
}

/** A summary line as plain text, for previews and search descriptions. */
export function summaryText(summary: SourceSummary): string {
	const entries = summary.entries.map(entryText);
	const line = [
		summary.verb,
		entries.join(summary.more ? summary.joiner : ' and ') +
			(summary.more
				? `${summary.joiner === ' and ' ? ',' : ''} and ${formatNumber(summary.more)} more`
				: ''),
		summary.places.join(' and ')
	]
		.filter(Boolean)
		.join(' ')
		.replace(' ,', ',');
	return [line, summary.context].filter(Boolean).join(', ');
}

/** Keep access requirements with an exchange, but never extend one seller's restriction to the others. */
export function routeText(kind: SourceKind, text: string, summary: SourceSummary): string {
	const requirements = kind === 'currencyShop' || kind === 'contract' ? summary.conditions : [];
	return [text, ...requirements].map((part) => (part.endsWith('.') ? part : part + '.')).join(' ');
}

/** The first way to get an item for previews, or null when no way is known. */
export function firstRoute(
	sources: Source[],
	order: SourceKind[],
	shared: ReadonlySet<string> = new Set()
): string | null {
	for (const kind of order) {
		const group = sortSources(
			sources.filter((source) => !source.unconfirmed && source.kind === kind)
		);
		if (group.length) {
			const summary = summarize(kind, group, shared);
			return routeText(kind, summaryText(summary), summary);
		}
	}
	return null;
}
