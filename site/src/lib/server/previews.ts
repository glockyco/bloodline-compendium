import { directory, placeGuides } from './guides.js';
import { readPlaceScene } from './pictures.js';
import {
	readDiscipline,
	readDisciplines,
	readItem,
	readMechanics,
	readCreatures,
	readPlace,
	readPlaces,
	readProfessions,
	readResources,
	readSharedMerchantNames,
	readSkill,
	readSkills
} from './data.js';
import { levelRange, plural } from '../format.js';
import { plainText } from '../links.js';
import { resourceLine } from '../resources/summary.js';
import { fightLines } from '../creatures/fight.js';
import { firstPortrait } from '../creatures/portrait.js';
import { entries as itemEntries } from '../../routes/items/[slug]/+page.server.js';
import { firstRoute, giverPhrase } from '../items/acquisition.js';
import { sourceHeadings, withDefiniteArticle } from '../labels.js';
import { placeCounts } from '../places/counts.js';
import { rankCosts } from '../rules/progression.js';
import { disciplineContents, skillStatus } from '../skills/describe.js';
import type {
	CreaturePreview,
	DisciplinePreview,
	HostedPreviews,
	ItemPreview,
	PassivePreview,
	PlacePreview,
	Preview,
	PreviewResource,
	SkillPreview,
	SpellsongPreview,
	SummaryPreview
} from '../entity/previews.js';
import type { ItemPage, SkillPage, SourceKind } from '../site-data.js';

const acquisitionOrder = Object.keys(sourceHeadings) as SourceKind[];
const stationList = new Intl.ListFormat('en', { type: 'disjunction' });

/**
 * For each kind with previews, the slugs that have one and how a slug's preview is built. A hosted kind's slug is
 * its host page's, whose resource holds the previews of all its entries there.
 */
export const previewSources: {
	[Kind in Preview['kind']]: {
		slugs(): Promise<string[]>;
		build(slug: string): Promise<Extract<PreviewResource, { kind: Kind }>>;
	};
} = {
	character: {
		async slugs() {
			return (await directory()).people.map((p) => p.entity.slug!);
		},
		async build(slug) {
			const d = await directory();
			const p = d.people.find((p) => p.entity.slug === slug)!;
			return {
				kind: 'character',
				name: p.entity.name,
				picture: p.portrait,
				lines: [
					p.role,
					p.place.name,
					...d.quests
						.filter(
							(q) =>
								q.person.entity.key === p.entity.key ||
								q.finish?.entity.key === p.entity.key ||
								q.alternate?.entity.key === p.entity.key
						)
						.map((q) => q.entity.name)
				]
			};
		}
	},
	questGuide: {
		async slugs() {
			return (await directory()).quests.map((q) => q.entity.slug!);
		},
		async build(slug) {
			const q = (await directory()).quests.find((q) => q.entity.slug === slug)!;
			return {
				kind: 'questGuide',
				name: q.entity.name,
				picture: (await readPlaceScene([q.scene]))?.src ?? null,
				lines: [q.summary, q.detail]
			};
		}
	},
	item: {
		async slugs() {
			return (await itemEntries()).map((entry) => entry.slug);
		},
		async build(slug) {
			const [item, shared] = await Promise.all([readItem(slug), readSharedMerchantNames()]);
			return itemPreview(item, new Set(shared));
		}
	},
	skill: {
		async slugs() {
			return [...new Set((await readSkills()).skills.map((skill) => skill.slug))];
		},
		async build(slug) {
			return skillPreview(await readSkill(slug));
		}
	},
	passive: {
		async slugs() {
			return (await readDisciplines()).disciplines
				.filter((discipline) => discipline.passives)
				.map((discipline) => discipline.slug);
		},
		async build(slug): Promise<HostedPreviews<PassivePreview>> {
			const discipline = await readDiscipline(slug);
			return {
				kind: 'passive',
				entries: Object.fromEntries(
					discipline.passiveRows.flatMap((row) =>
						row.passives.map((passive) => [
							passive.anchor,
							{
								kind: 'passive',
								name: passive.name,
								icon: passive.icon,
								description: passive.description,
								unlocks: `${passive.levelDiscipline.name} level ${passive.requiredLevel}`,
								costs: rankCosts(passive)
							}
						])
					)
				)
			};
		}
	},
	spellsong: {
		async slugs() {
			return (await readDisciplines()).disciplines
				.filter((discipline) => discipline.spellsongs)
				.map((discipline) => discipline.slug);
		},
		async build(slug): Promise<HostedPreviews<SpellsongPreview>> {
			const discipline = await readDiscipline(slug);
			return {
				kind: 'spellsong',
				entries: Object.fromEntries(
					discipline.spellsongs.map((song) => [
						song.anchor,
						{
							kind: 'spellsong',
							name: song.name,
							description: song.description,
							tune: song.tune,
							charges: song.charges,
							experience: song.experience,
							route: firstRoute(song.sources, acquisitionOrder) ?? 'No known source.'
						}
					])
				)
			};
		}
	},
	discipline: {
		async slugs() {
			return (await readDisciplines()).disciplines.map((discipline) => discipline.slug);
		},
		async build(slug): Promise<DisciplinePreview> {
			const summary = (await readDisciplines()).disciplines.find(
				(discipline) => discipline.slug === slug
			)!;
			return {
				kind: 'discipline',
				name: summary.name,
				category: summary.category.name,
				contents: disciplineContents(summary)
			};
		}
	},
	// Resources, professions and mechanics preview what their list cards show.
	resource: {
		async slugs() {
			return (await readResources()).resources.map((resource) => resource.slug);
		},
		async build(slug): Promise<SummaryPreview<'resource'>> {
			const resource = (await readResources()).resources.find((entry) => entry.slug === slug)!;
			return {
				kind: 'resource',
				name: resource.name,
				icon: resource.icon ?? null,
				lines: [resourceLine(resource)]
			};
		}
	},
	profession: {
		async slugs() {
			return (await readProfessions()).professions.map((profession) => profession.slug);
		},
		async build(slug): Promise<SummaryPreview<'profession'>> {
			const profession = (await readProfessions()).professions.find(
				(entry) => entry.slug === slug
			)!;
			return {
				kind: 'profession',
				name: profession.name,
				icon: profession.icon ?? null,
				lines: [
					...(profession.stations.length
						? [
								`Made at ${stationList.format(profession.stations.map((station) => withDefiniteArticle(station.name)))}`
							]
						: []),
					...(profession.minLevel != null
						? [`Levels ${levelRange(profession.minLevel, profession.maxLevel)}`]
						: []),
					`Makes ${plural(profession.count, 'item', 'items')}`
				]
			};
		}
	},
	mechanic: {
		async slugs() {
			return (await readMechanics()).mechanics.map((mechanic) => mechanic.slug);
		},
		async build(slug): Promise<SummaryPreview<'mechanic'>> {
			const mechanic = (await readMechanics()).mechanics.find((entry) => entry.slug === slug)!;
			return {
				kind: 'mechanic',
				name: mechanic.name,
				icon: null,
				lines: [plainText(mechanic.intro)]
			};
		}
	},
	creature: {
		async slugs() {
			return (await readCreatures()).creatures.map((creature) => creature.slug);
		},
		async build(slug): Promise<CreaturePreview> {
			const creature = (await readCreatures()).creatures.find((entry) => entry.slug === slug)!;
			return {
				kind: 'creature',
				name: creature.name,
				portrait: firstPortrait(creature),
				// A preview describes the creature by its fighting stats, not its loot. A creature without them says where
				// it lives.
				lines: fightLines(creature.fight) ?? [
					creature.unconfirmed
						? 'Not placed anywhere'
						: `Lives in ${plural(creature.places, 'area', 'areas')}`
				]
			};
		}
	},
	contractBoard: {
		async slugs() {
			const places = await Promise.all(
				(await readPlaces()).places.map(({ slug }) => readPlace(slug))
			);
			return places
				.filter((place) => place.groups.some((group) => group.kind === 'contract'))
				.map((place) => place.slug);
		},
		async build(slug): Promise<HostedPreviews<SummaryPreview<'contractBoard'>>> {
			const place = await readPlace(slug);
			return {
				kind: 'contractBoard',
				entries: Object.fromEntries(
					place.groups
						.filter((group) => group.kind === 'contract')
						.flatMap((group) =>
							group.things.map(({ entity, items, conditions }) => [
								entity.fragment!,
								{
									kind: 'contractBoard',
									name: entity.name,
									icon: null,
									lines: [
										place.name,
										...(conditions ?? []).map((condition) => condition.label),
										...items.map(({ item }) => item.name)
									]
								}
							])
						)
				)
			};
		}
	},
	place: {
		async slugs() {
			return (await readPlaces()).places.map((place) => place.slug);
		},
		async build(slug): Promise<PlacePreview> {
			const [place, scene] = await Promise.all([readPlace(slug), readPlaceScene([slug])]);
			const { residents, jobs } = await placeGuides(slug);
			const { sections, lessons } = placeCounts(place, residents);
			return {
				kind: 'place',
				name: place.name,
				scene: scene?.src ?? null,
				lines: [
					...sections
						.filter(({ count }) => count)
						.map(({ count, noun }) => plural(count, noun[0], noun[1])),
					...(jobs.length ? [plural(jobs.length, 'quest', 'quests')] : []),
					...(lessons ? [plural(lessons, 'skill to learn', 'skills to learn')] : [])
				]
			};
		}
	}
};

/** A skill's preview: its tooltip, and its first way to get it or why none is known, for each version. */
export function skillPreview(skill: SkillPage): SkillPreview {
	const tree = skill.sources.find((source) => source.kind === 'skillTree' && !source.unconfirmed);
	// The level names its discipline. Name the tree as well when it checks another discipline's level.
	const level = tree?.conditions.find((condition) => condition.kind === 'disciplineLevel');
	const treeRoute =
		tree && level
			? level.entity?.key === tree.entity.key
				? level.label
				: `Unlocked in ${giverPhrase(tree)} at ${level.label}`
			: null;
	return {
		kind: 'skill',
		versionId: skill.versionId ?? null,
		versions: skill.versions.map(skillPreview),
		name: skill.name,
		icon: skill.icon,
		description: skill.description,
		facts: skill.facts,
		route: treeRoute
			? `${treeRoute}.`
			: (firstRoute(skill.sources, acquisitionOrder) ?? skillStatus(skill))
	};
}

/** Each grouped preview retains the tooltip of every version at the name's one resource URL. */
export function itemPreview(item: ItemPage, shared: ReadonlySet<string> = new Set()): ItemPreview {
	return {
		kind: 'item',
		versionId: item.versionId ?? null,
		versions: item.versions.map((version) => itemPreview(version, shared)),
		name: item.name,
		icon: item.icon,
		description: item.description,
		facts: item.facts.filter((fact) => fact.stat !== 'value'),
		projectileGroups: item.projectileGroups,
		onHitEffects: item.onHitEffects,
		route:
			firstRoute(item.sources, acquisitionOrder, shared) ??
			(item.status === 'notInNormalPlay'
				? 'Cannot be obtained in normal play.'
				: 'No known source.')
	};
}
