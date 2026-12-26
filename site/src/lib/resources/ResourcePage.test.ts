import { render } from 'svelte/server';
import { expect, it, vi } from 'vitest';
import ResourcePage from './ResourcePage.svelte';
import kinds from '../../../fixtures/site-data/kinds.json';
import type { EntityKindDefinition, ResourcePage as Resource } from '../site-data.js';

vi.mock('$app/state', () => ({
	page: {
		get data() {
			return { kinds };
		},
		url: new URL('https://example.test/resources/wheat-patch/')
	}
}));

vi.mock('$app/paths', () => ({ resolve: (path: string) => path }));

const resource: Resource = {
	key: 'Resource:Wheat Patch',
	kind: 'resource',
	name: 'Wheat Patch',
	slug: 'wheat-patch',
	category: 'Gathering',
	drawn: false,
	places: [],
	loot: [
		{
			chance: null,
			conditions: [],
			item: { kind: 'item', key: 'Wheat', name: 'Wheat', slug: 'wheat', icon: null },
			relationIds: ['wheat'],
			unconfirmed: false
		}
	]
};

const page = (overrides: Partial<Resource>) =>
	render(ResourcePage, {
		props: {
			resource: { ...resource, ...overrides },
			scene: null,
			kinds: kinds as EntityKindDefinition[]
		}
	});

it('does not make a guarantee about a harvest with unknown chances', () => {
	const { body, head } = page({});
	expect(body).toContain('id="gives"');
	expect(body).toContain('Unknown');
	expect(body).not.toContain('Each harvest gives this item.');
	expect(head).not.toContain('Where to find Wheat Patch');
});

it('does not list game-file harvests as available in play', () => {
	const { body } = page({ loot: [{ ...resource.loot[0], chance: 1, unconfirmed: true }] });
	expect(body).not.toContain('id="gives"');
	expect(body).toContain('id="only-in-game-files"');
	expect(body).toContain('harvests that do not happen in play.');
});

it('keeps fractional visit averages and does not invent random resource choices', () => {
	const { body } = page({
		places: [
			{
				expected: 0.5,
				most: 2,
				more: false,
				place: {
					kind: 'place',
					key: 'Elderglen Woods',
					name: 'Elderglen Woods',
					slug: 'elderglen-woods',
					icon: null
				}
			}
		]
	});
	expect(body).toContain('0.5');
	expect(body).not.toContain('Some spots can be a different resource');
});
