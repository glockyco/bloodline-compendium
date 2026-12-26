import type { GuideIndex } from '#lib/site-data.js';
import { readdir, readFile, stat } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { creatureKinds } from '#lib/items/acquisition.js';
import { lowestLevel } from '#lib/creatures/levels.js';
import { bustPortrait, firstPortrait, type CreatureReferences } from '#lib/creatures/portrait.js';
import type {
	CraftingData,
	SiteBuild,
	ItemIndex,
	ItemPage,
	EntityKindDefinition,
	EntityGraph,
	EntityReference,
	PublishedIssue,
	DisciplineIndex,
	DisciplinePage,
	SkillIndex,
	SkillPage,
	ProfessionIndex,
	ProfessionPage,
	ResourceIndex,
	ResourcePage,
	CreatureIndex,
	CreaturePage,
	PlaceIndex,
	PlacePage,
	MechanicIndex,
	MechanicPage,
	Source,
	PlannerData
} from '#lib/site-data.js';
export const dataDirectory = resolve(process.env.BLOODLINE_SITE_DATA || 'fixtures/site-data');
// Every page reads the same few files, and graph.json alone is large, so each file is parsed once until it changes.
const cache = new Map<string, { modified: number; value: Promise<unknown> }>();
async function json<T>(name: string): Promise<T> {
	const path = join(dataDirectory, name);
	const modified = (await stat(path)).mtimeMs;
	const cached = cache.get(path);
	if (cached?.modified === modified) return cached.value as Promise<T>;
	const value = readFile(path, 'utf8').then((text) => JSON.parse(text) as T);
	cache.set(path, { modified, value });
	return value;
}
interface InterfaceCrop {
	name: string;
	width: number;
	height: number;
}
interface InterfaceShot extends InterfaceCrop {
	mobile?: InterfaceCrop;
	alt: string;
	caption: string;
}
type IndexedShot = InterfaceShot & { slug: string; step: string; stage: string };

// Only the rendering fields go to the client. Source runs and hashes stay private.
export async function guideInterfaces(quest: GuideIndex['quests'][number]) {
	const shots: Record<string, InterfaceShot> = {};
	let index: { buildId: number; images: IndexedShot[] };
	try {
		index = await json<typeof index>('../renders/guide-interfaces.json');
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === 'ENOENT') return shots;
		throw error;
	}
	if (String(index.buildId) !== String((await readBuild()).buildId))
		throw Error('Stale guide interfaces');
	for (const { slug, step, stage, ...image } of index.images) {
		if (slug !== quest.entity.slug) continue;
		const expected =
			step === 'finish'
				? quest.autoCompletes
					? null
					: (quest.stops?.at(-1)?.stageKey ?? quest.entity.key)
				: step === 'board'
					? quest.board?.subject
					: step === 'task' || (step === 'approach' && quest.approach)
						? quest.entity.key
						: quest.stops?.find((s) => s.slug === step)?.stageKey;
		if (!expected || stage !== expected || shots[step])
			throw Error('Review interface for ' + slug + ':' + step);
		const { name, width, height, alt, caption, mobile } = image;
		shots[step] = { name, width, height, alt, caption, mobile };
	}
	return shots;
}

/** Weapon types and the parts they are assembled from. */
export const readCrafting = () => json<CraftingData>('crafting.json');
export const readGuides = () => json<GuideIndex>('guides.json');
export const readBuild = () => json<SiteBuild>('build.json');
export const readIndex = () => json<ItemIndex>('items.json');
export const readItem = (slug: string) => json<ItemPage>('items/' + slug + '.json');
export const readKinds = () => json<EntityKindDefinition[]>('kinds.json');
export const readGraph = () => json<EntityGraph>('graph.json');
export const readIssues = () => json<PublishedIssue[]>('issues.json');
/** The references that text written for the site links to, by their target, such as discipline:blood-magic. */
export const readLinks = () => json<Record<string, EntityReference>>('links.json');
export const readDisciplines = () => json<DisciplineIndex>('disciplines.json');
export const readDiscipline = (slug: string) =>
	json<DisciplinePage>('disciplines/' + slug + '.json');
export const readSkills = () => json<SkillIndex>('skills.json');
/** The character planner's inputs, which only the planner route reads. */
export const readPlanner = () => json<PlannerData>('planner.json');
export const readSkill = (slug: string) => json<SkillPage>('skills/' + slug + '.json');
export const readMechanics = () => json<MechanicIndex>('mechanics.json');
export const readMechanic = (slug: string) => json<MechanicPage>('mechanics/' + slug + '.json');
export const readProfessions = () => json<ProfessionIndex>('professions.json');
export const readResources = () => json<ResourceIndex>('resources.json');
export const readResource = (slug: string) => json<ResourcePage>('resources/' + slug + '.json');
export const readCreatures = () => json<CreatureIndex>('creatures.json');
export const readCreature = (slug: string) => json<CreaturePage>('creatures/' + slug + '.json');
export const readPlaces = () => json<PlaceIndex>('places.json');
export const readPlace = (slug: string) => json<PlacePage>('places/' + slug + '.json');
export const readProfession = (slug: string) =>
	json<ProfessionPage>('professions/' + slug + '.json');

/** Only the creatures named on this page, with the first bust and the optional level used by drop rows. */
export async function readCreatureReferences(
	slugs: ReadonlySet<string>,
	withLevels = false
): Promise<CreatureReferences> {
	const references: CreatureReferences = {};
	if (!slugs.size) return references;
	for (const creature of (await readCreatures()).creatures) {
		if (!slugs.has(creature.slug)) continue;
		const image = firstPortrait(creature);
		const level = withLevels ? lowestLevel(creature.fight)?.level : undefined;
		if (image || level != null)
			references[creature.slug] = {
				portrait: image && bustPortrait(image),
				...(level != null ? { level } : {})
			};
	}
	return references;
}

export function readCreatureSourceReferences(
	versions: { sources: Source[] }[],
	onlyUnconfirmed = false
): Promise<CreatureReferences> {
	const slugs = new Set<string>();
	for (const { sources } of versions)
		for (const { kind, entity, unconfirmed } of sources)
			if (
				creatureKinds.has(kind) &&
				entity.kind === 'creature' &&
				entity.slug &&
				(!onlyUnconfirmed || unconfirmed)
			)
				slugs.add(entity.slug);
	return readCreatureReferences(slugs, true);
}

/** The subjects of a kind that have a picture, which the assets step copies from beside the site data, fixtures too. */
export async function readSceneSlugs(kind: 'places' | 'events' | 'grounds' | 'people' | 'guides') {
	try {
		return (await readdir(resolve(dataDirectory, `../renders/${kind}`), { withFileTypes: true }))
			.filter((entry) => entry.isFile() && entry.name.endsWith('.webp'))
			.map((entry) => entry.name.slice(0, -5));
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
		return [];
	}
}
/**
 * The merchant names that several merchants share, such as Shopkeeper. Such a name is a role, which a sentence
 * writes with "the", while a person's name stands alone.
 */
export async function readSharedMerchantNames(): Promise<string[]> {
	const counts = new Map<string, number>();
	for (const { entity } of (await readGraph()).entities)
		if (entity.kind === 'merchant') counts.set(entity.name, (counts.get(entity.name) ?? 0) + 1);
	return [...counts].filter(([, count]) => count > 1).map(([name]) => name);
}
