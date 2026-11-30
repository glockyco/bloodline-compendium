import { afterEach, expect, it, vi } from 'vitest';
import { loadPreview, previewPath, type ItemPreview } from './previews.js';
import { itemPreview, previewSources, skillPreview } from '../server/previews.js';
import fixture from '../../../fixtures/site-data/items/lanternedge.json';
import skillFixture from '../../../fixtures/site-data/skills/lanternedge-flare.json';
import type { ItemPage, SkillPage } from '../site-data.js';

afterEach(() => vi.unstubAllGlobals());

const preview = (versionId: string | null, icon: string): ItemPreview => ({
	kind: 'item',
	versionId,
	versions: [],
	name: 'Shared Blade',
	icon,
	description: null,
	facts: [],
	route: null
});

it('puts the encoded version fragment on a preview address without changing its resource', () => {
	expect(previewPath('item', 'shared blade', 'blade a')).toBe(
		'/tooltips/item/shared%20blade.json#blade%20a'
	);
	expect(previewPath('item', 'shared blade', null)).toBe('/tooltips/item/shared%20blade.json');
});

it('previews the exact linked version while fetching the grouped resource once', async () => {
	const root = { ...preview('bladea', 'first'), versions: [preview('bladeb', 'second')] };
	const fetcher = vi.fn().mockResolvedValue({ ok: true, json: async () => root });
	vi.stubGlobal('fetch', fetcher);
	const path = previewPath('item', 'preview-shared-blade', null);
	const icon = async (fragment: string) => {
		const found = await loadPreview(path + '#' + fragment);
		return found?.kind === 'item' ? found.icon : undefined;
	};
	expect(await icon('bladeb')).toBe('second');
	expect(await icon('bladea')).toBe('first');
	expect((await loadPreview(path))?.name).toBe('Shared Blade');
	expect(fetcher).toHaveBeenCalledExactlyOnceWith(path);
});

it('uses the root preview for an unknown fragment', async () => {
	const root = preview(null, 'ordinary');
	vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => root }));
	expect(await loadPreview(previewPath('item', 'ordinary-preview', 'missing'))).toEqual(root);
});

it('previews a hosted entry by its anchor from its host page resource', async () => {
	const resource = {
		kind: 'passive',
		entries: {
			'passive-burn': {
				kind: 'passive',
				name: 'Burn',
				icon: null,
				description: null,
				unlocks: 'Fire level 5',
				costs: [2, 4]
			}
		}
	};
	vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => resource }));
	const path = previewPath('passive', 'fire', null);
	expect((await loadPreview(path + '#passive-burn'))?.name).toBe('Burn');
	expect(await loadPreview(path + '#passive-missing')).toBeNull();
});

it("publishes plain names and each version's own tooltip in one preview", () => {
	const base = {
		...fixture,
		versionId: 'bladea',
		versionLabel: '24 Damage',
		versionName: '24 Damage',
		versions: []
	} as ItemPage;
	const second = {
		...base,
		versionId: 'bladeb',
		icon: 'second-icon',
		versionLabel: '12 Damage',
		versionName: '12 Damage'
	};
	const result = itemPreview({ ...base, versions: [second] });
	expect(result.name).toBe(base.name);
	expect(result.versionId).toBe('bladea');
	const facts = base.facts.filter(({ stat }) => stat !== 'value');
	expect(result.facts).toEqual(facts);
	expect(result.versions).toMatchObject([
		{ versionId: 'bladeb', name: base.name, icon: 'second-icon', versions: [], facts }
	]);
});

it('describes the skill book once in the Weightless Hymn preview', () => {
	const fixture = skillFixture as SkillPage;
	const book = fixture.sources.find((source) => source.kind === 'skillBook')!;
	const place = { ...book.places[0], name: 'The Glennheim Hills' };
	const skill = {
		...fixture,
		name: 'Weightless Hymn',
		sources: [{ ...book, entity: place, places: [place] }]
	};
	expect(skillPreview(skill).route).toBe('Learned from a skill book in The Glennheim Hills.');
});

it('names the tree and the requirement when a skill checks another discipline', () => {
	const fixture = skillFixture as SkillPage;
	const tree = fixture.sources.find((source) => source.kind === 'skillTree')!;
	const other = { ...tree.entity, key: 'Discipline:Spears', name: 'Spears' };
	const skill = {
		...fixture,
		sources: [
			{
				...tree,
				conditions: [{ ...tree.conditions[0], entity: other, label: 'Spears level 1', value: 1 }]
			}
		]
	};
	expect(skillPreview(skill).route).toBe('Unlocked in the Emberlore tree at Spears level 1.');
});

it('shows a hosted spellsong route when a note sheet teaches it', async () => {
	const songs = await previewSources.spellsong.build('songcraft');
	expect(songs).toMatchObject({
		entries: {
			'spellsong-ember-ballad': { route: 'Learned from a note sheet in Ashford.' },
			'spellsong-quiet-hymn': { route: 'No known source.' }
		}
	});
});
