import { describe, expect, it } from 'vitest';
import type {
	CreatureFight,
	CreaturePortraitSet,
	CreatureSummary,
	PlaceSummary,
	ResourceSummary
} from '#lib/site-data.js';
import sentinel from '../../fixtures/site-data/creatures/bramble-sentinel.json';
import { sampleCreatures, samplePlaces, sampleResources } from './home-world.js';

const {
	variants: [variant]
} = sentinel.fight as CreatureFight;
const portraits: CreaturePortraitSet[] = [
	{
		varies: false,
		images: [
			{
				hash: 'fixture',
				height: 10,
				width: 10,
				bounds: { x: 0, y: 0, width: 10, height: 10 },
				head: null,
				critSpots: { arms: [], head: [], legs: [], torso: [] }
			}
		]
	}
];

function creature(name: string, level: number, places: number): CreatureSummary {
	return {
		key: name,
		slug: name,
		name,
		places,
		drops: 1,
		portraits,
		fight: {
			variants: [
				{
					...variant,
					levels: {
						base: level,
						rows: [{ level, health: 100, experience: 1, gold: 0, damage: 1 }],
						weights: []
					}
				}
			]
		}
	};
}

describe('home samples', () => {
	it('limits the illustrated place sample to eight', () => {
		const pictured = Array.from({ length: 10 }, (_, i): PlaceSummary => {
			const slug = `place-${String(i + 1).padStart(2, '0')}`;
			return { key: slug, slug, name: slug, things: 0 };
		});
		const unpictured = { key: 'abbey', slug: 'abbey', name: 'Abbey', things: 0 };
		const places = [unpictured, ...pictured.toReversed()];
		const slugs = pictured.map(({ slug }) => slug);
		expect(samplePlaces(places, slugs)).toEqual(pictured.slice(0, 8));
		expect(samplePlaces(places, slugs.slice(0, 6))).toEqual(pictured.slice(0, 6));
		expect(samplePlaces(places, [])).toEqual([]);
	});

	it('prefers varied featured places and never repeats a parent and its sub-areas', () => {
		const places: PlaceSummary[] = [
			{ key: 'forest', slug: 'elderglen-woods', name: 'Elderglen Woods', things: 4 },
			{ key: 'town', slug: 'arema', name: 'Arema', things: 1 },
			{ key: 'sewers', slug: 'arema-sewers', name: 'Arema Sewers', things: 44 },
			{ key: 'mines', slug: 'ancient-mines', name: 'Ancient Mines', things: 5 },
			{
				key: 'refinery',
				slug: 'ancient-mines-refinery',
				name: 'Ancient Mines: Refinery',
				things: 2
			},
			{ key: 'coast', slug: 'coast', name: 'Coast', things: 10 },
			{ key: 'unpictured', slug: 'keep', name: 'Keep', things: 99 }
		];
		const pictured = places.slice(0, -1).map(({ slug }) => slug);
		expect(samplePlaces(places, pictured).map(({ key }) => key)).toEqual([
			'town',
			'forest',
			'coast',
			'mines'
		]);
	});

	it('samples a dozen illustrated creatures across encounter levels, starting with the most widespread', () => {
		const bands = [2, 5, 10, 20, 30, 50];
		const widespread = bands.map((level) => creature(`Widespread ${level}`, level, 4));
		const common = bands.map((level) => creature(`Common ${level}`, level, 2));
		const scarce = bands.map((level) => creature(`Scarce ${level}`, level, 1));
		const ineligible = [
			{ ...creature('No Picture', 2, 10), portraits: null },
			{ ...creature('Unconfirmed', 2, 10), unconfirmed: true },
			{ ...creature('Unknown Level', 2, 10), fight: null }
		];
		expect(sampleCreatures([...ineligible, ...scarce, ...common, ...widespread].reverse())).toEqual(
			[...widespread, ...common]
		);
	});

	it('samples a dozen resources across categories, starting with lower requirements', () => {
		const categories = ['Foraging', 'Mining', 'Woodcutting'];
		const resources = Array.from({ length: 5 }, (_, level) =>
			categories.map((category): ResourceSummary => {
				const name = `${category} ${level}`;
				return { key: name, slug: name, name, category, level, icon: 'cinderpear', loot: 1 };
			})
		).flat();
		const ineligible = [
			{ ...resources[0], name: 'No Picture', icon: null },
			{ ...resources[0], name: 'No Loot', loot: 0 }
		];
		const expected = resources.slice(0, 12).map(({ name }) => name);
		const names = sampleResources([...ineligible, ...resources.toReversed()]).map(
			({ name }) => name
		);
		expect(names).toEqual(expected);
	});
});
