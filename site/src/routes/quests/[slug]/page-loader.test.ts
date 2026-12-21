import { it, expect, vi } from 'vitest';
import { load } from './+page.server.js';
import { readGuides } from '#lib/server/data.js';
import { placeCounts } from '#lib/places/counts.js';
import { placeGuides, relatedGuides } from '#lib/server/guides.js';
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

it('merges residents by identity and keeps objectives distinct from local hand-ins', async () => {
	const guides = fixture as GuideIndex;
	const [p] = guides.people;
	const [q] = guides.quests;
	const other = { ...p, entity: { ...p.entity, key: 'other', slug: 'other', name: 'Other' } };
	vi.mocked(readGuides).mockResolvedValue({
		...guides,
		people: [p, other],
		quests: [{ ...q, giver: p.entity, finisher: other.entity, autoCompletes: false }]
	});
	const { residents, jobs } = await placeGuides(p.place.slug!);
	expect(jobs[0].label).toBe('Start with ' + p.entity.name + ' and finish with Other');
	const counts = placeCounts({ groups: [], lessons: [] }, [...residents, p]);
	expect(counts.sections.find((s) => s.id === 'people')?.count).toBe(2);
});
it('keeps creature sources separate from materials with the same slug', async () => {
	const guides = fixture as GuideIndex;
	const [q] = guides.quests;
	const slime = {
		kind: 'item' as const,
		key: 'slime',
		name: 'Slime',
		slug: 'green-slime',
		icon: null
	};
	vi.mocked(readGuides).mockResolvedValue({
		...guides,
		quests: [
			{
				...q,
				entity: { ...q.entity, slug: 'slime-for-gearbeard' },
				materials: [{ item: slime, count: 10 }]
			}
		]
	});
	expect((await relatedGuides('item', 'green-slime'))[0].label).toBe('Required material');
	expect((await relatedGuides('creature', 'green-slime'))[0].label).toContain('Morrim');
	expect(await relatedGuides('resource', 'green-slime')).toEqual([]);
});
