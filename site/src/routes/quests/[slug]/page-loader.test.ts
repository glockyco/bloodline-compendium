import { it, expect, vi } from 'vitest';
import { load } from './+page.server.js';
import { readGuides } from '#lib/server/data.js';
import { relatedGuides } from '#lib/server/guides.js';
import fixture from '../../../../fixtures/site-data/guides.json';
import type { GuideIndex } from '#lib/site-data.js';

vi.mock('#lib/server/data.js', async (importOriginal) => ({
	...(await importOriginal<typeof import('#lib/server/data.js')>()),
	readGuides: vi.fn(),
	readSceneSlugs: vi.fn().mockResolvedValue([])
}));

it('links the next quest by row identity and distinguishes provided ingredients from deliveries', async () => {
	const guides = fixture as GuideIndex;
	const [start] = guides.quests;
	const follow = {
		...start,
		entity: { ...start.entity, key: 'second', slug: 'second' },
		previous: start.entity
	};
	const other = { ...start, entity: { ...start.entity, key: 'other', slug: 'other' } };
	const leaf = { kind: 'item' as const, key: 'leaf', name: 'Leaf', icon: null, slug: 'leaf' };
	const stone = { ...leaf, key: 'stone', name: 'Stone', slug: 'stone' };
	vi.mocked(readGuides).mockResolvedValue({
		...guides,
		quests: [
			{
				...start,
				materials: [
					{ item: leaf, count: 1, preparation: 'Ground' },
					{ item: stone, count: 2 }
				]
			},
			other,
			follow
		]
	});
	const page = await load({ params: { slug: start.entity.slug! } });
	expect(page.next).toEqual([follow.entity]);
	expect(page.interfaces).toEqual({});
	expect((await load({ params: { slug: 'other' } })).next).toEqual([]);
	expect((await relatedGuides('item', 'leaf'))[0].label).toBe('Supplied ingredient · Ground');
	expect((await relatedGuides('item', 'stone'))[0].label).toBe('Required material');
});
