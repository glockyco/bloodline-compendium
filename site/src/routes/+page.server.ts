import {
	readCreatures,
	readDisciplines,
	readIndex,
	readItem,
	readKinds,
	readSceneSlugs
} from '#lib/server/data.js';
import { firstPortrait } from '#lib/creatures/portrait.js';
import { entityPath, kindPath } from '#lib/entities.js';
import type { EntityKind } from '#lib/site-data.js';
import type { Door } from './doors.js';
import type { PageServerLoad } from './$types';

export const load = (async () => {
	const [kinds, index, { disciplines }, { creatures }, people, grounds, places, quests] =
		await Promise.all([
			readKinds(),
			readIndex(),
			readDisciplines(),
			readCreatures(),
			readSceneSlugs('people'),
			readSceneSlugs('grounds'),
			readSceneSlugs('places'),
			readSceneSlugs('guides')
		]);

	// Each picture is chosen by eye. When an update removes its subject, another of the same kind takes its place.
	async function item(slug: string): Promise<string | null> {
		const found =
			index.items.find((entry) => entry.slug === slug) ?? index.items.find((entry) => entry.icon);
		const render = found && (await readItem(found.slug)).renders[0];
		if (render) return `/renders/${render.hash}-640.webp`;
		return found?.icon ? `/icons/${found.icon}-160.webp` : null;
	}
	function creature(slug: string): string | null {
		const pictured = creatures.filter((entry) => firstPortrait(entry));
		const found = pictured.find((entry) => entry.slug === slug) ?? pictured[0];
		return found ? `/renders/creatures/${firstPortrait(found)!.hash}.webp` : null;
	}
	function photo(folder: string, slugs: string[], slug: string): string | null {
		const found = slugs.includes(slug) ? slug : slugs[0];
		return found ? `/renders/${folder}/${found}.webp` : null;
	}

	const doors: [EntityKind, Door['shape'], string | null][] = [
		['item', 'thing', await item('chapter-shield')],
		['creature', 'thing', creature('armored-hill-troll')],
		['character', 'person', photo('people', people, 'master-dorn')],
		['skill', 'thing', await item('firebound-spellbook')],
		['profession', 'thing', await item('forging-hammer')],
		['resource', 'thing', await item('pickaxe')],
		[
			'place',
			'scene',
			grounds.length ? photo('grounds', grounds, 'helgasker') : photo('places', places, 'helgasker')
		],
		['questGuide', 'scene', photo('guides', quests, 'echoes-in-the-halls-gallery')]
	];
	return {
		// In the order of the skill window: melee, ranged, magic and the rest.
		disciplines: disciplines.flatMap(({ key, name, slug, icon }) => {
			const href = entityPath({ kind: 'discipline', key, name, slug, icon: null }, kinds);
			return href && icon ? [{ href, name, icon }] : [];
		}),
		doors: doors.flatMap(([kind, shape, picture]): Door[] => {
			const href = kindPath(kind, kinds);
			const name = kinds.find((entry) => entry.kind === kind)?.searchFilter;
			return href && name && picture ? [{ href, name, picture, shape }] : [];
		})
	};
}) satisfies PageServerLoad;
