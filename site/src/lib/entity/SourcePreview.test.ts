import { render } from 'svelte/server';
import { expect, it, vi } from 'vitest';
import type { ItemPage, Source } from '#lib/site-data.js';
import kinds from '../../../fixtures/site-data/kinds.json';
import prism from '../../../fixtures/site-data/items/hollow-prism.json';
import lanternedge from '../../../fixtures/site-data/items/lanternedge.json';
import coat from '../../../fixtures/site-data/items/mosswoven-coat.json';
import SourceSections from './SourceSections.svelte';
import UnconfirmedSources from './UnconfirmedSources.svelte';

const { hydration } = vi.hoisted(() => ({ hydration: { active: true } }));
vi.mock('#lib/hydration.js', () => ({ isHydrated: () => hydration.active }));
vi.mock('../hydration.js', () => ({ isHydrated: () => hydration.active }));
vi.mock('$app/state', () => ({
	page: { data: { kinds, creatureReferences: {} } }
}));

function sources(fixture: Source, count: number, prefix: string): Source[] {
	return Array.from({ length: count }, (_, index) => {
		const name = `${prefix} ${String(index + 1).padStart(2, '0')}`;
		return { ...fixture, name, entity: { ...fixture.entity, name }, relationId: name };
	});
}

const creature = (coat as ItemPage).sources[0];
const file = (prism as ItemPage).sources[0];
const incomingRows = (body: string) => body.match(/data-relation-direction="incoming"/g) ?? [];

it('previews ten Dropped by rows and counts the rest', () => {
	hydration.active = true;
	const rows = sources(creature, 12, 'Creature');
	const { body } = render(SourceSections, { props: { sources: rows, itemPage: true } });
	expect(incomingRows(body)).toHaveLength(10);
	expect(body).toContain('Creature 10');
	expect(body).not.toContain('Creature 11');
	expect(body).toMatch(/<button[^>]+aria-expanded="false"[^>]*>Show 2 More/);
	const short = render(SourceSections, { props: { sources: rows.slice(0, 10), itemPage: true } });
	expect(incomingRows(short.body)).toHaveLength(10);
	expect(short.body).not.toContain('Show 0 More');
});

it('shares ten preview rows and one counted button across both Only in the Game Files layouts', () => {
	hydration.active = true;
	const rows = [
		...sources({ ...creature, unconfirmed: true }, 8, 'Creature'),
		...sources(file, 5, 'Conversation')
	];
	const { body } = render(UnconfirmedSources, { props: { sources: rows, itemPage: true } });
	expect(incomingRows(body)).toHaveLength(10);
	expect(body).toContain('Creature 08');
	expect(body).toContain('Conversation 02');
	expect(body).not.toContain('Conversation 03');
	expect(body.match(/<button[^>]+aria-expanded="false"[^>]*>Show 3 More/g)).toHaveLength(1);

	hydration.active = false;
	const staticPage = render(UnconfirmedSources, { props: { sources: rows, itemPage: true } });
	expect(incomingRows(staticPage.body)).toHaveLength(13);
	expect(staticPage.body).toContain('class="more-entries"');
	expect(staticPage.body).toContain('Show 3 More');
});

it('stacks container locations above their chances on phones even with only two columns', () => {
	const container = (lanternedge as ItemPage).sources.find(({ kind }) => kind === 'containerLoot')!;
	const { body } = render(SourceSections, {
		props: { sources: [{ ...container, amount: { min: 1, max: 1 }, spawn: null }], itemPage: true }
	});
	expect(body).toMatch(/<table[^>]+class="[^"]*stacked[^"]*"[^>]+aria-label="Found in Containers"/);
	expect(body.match(/scope="col"/g)).toHaveLength(2);
	expect(body).toContain('Chance per Container');
});

it('opens a long merchant table only for a payment beyond its preview', () => {
	hydration.active = true;
	const shop = (lanternedge as ItemPage).sources.find((s) => s.kind === 'currencyShop')!;
	const rows = sources(shop, 12, 'Trader').map((source, i) => ({
		...source,
		price: { ...shop.price!, relationId: 'pay-' + i }
	}));
	const table = (offer: string) =>
		render(SourceSections, { props: { sources: rows, itemPage: true, offer } }).body;
	expect(table('pay-0')).not.toContain('Trader 12');
	expect(table('missing')).not.toContain('Trader 12');
	expect(table('pay-11')).toContain('Trader 12');
	expect(table('pay-11')).toContain('aria-expanded="true"');
});
