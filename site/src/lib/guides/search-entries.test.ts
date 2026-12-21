import { it, expect } from 'vitest';
import fixture from '../../../fixtures/site-data/guides.json';
import type { GuideIndex } from '../site-data.js';
import { guideEntries } from './search-entries.js';
import { titleMatches, titleQueries, mergeResults, titleEntries } from '../exact-search.js';
const guides = fixture as GuideIndex;
const slugNames = ['an-honest-mistake', 'five-fingers', 'vouched-for'];
const quests = slugNames.map((slug) => ({
	...guides.quests[0],
	entity: { ...guides.quests[0].entity, slug }
}));
const pages = slugNames.map((slug) => ({
	url: '/quests/' + slug + '/',
	title: slug,
	detail: 'Contact',
	kind: 'Quest',
	icon: null
}));
const base = guideEntries({ people: [], quests }, pages);
it('routes activity questions in order without replacing title metadata', () => {
	const matches = titleQueries(' How do I join the thieves’ guild? ').flatMap((q) =>
		titleMatches(base, q)
	);
	expect(matches.map((r) => r.url)).toEqual(pages.map((r) => r.url));
	expect(matches[0].detail).toContain('Start here');
	expect(titleMatches(base, 'pickpocket')[0].url).toBe(pages[1].url);
	expect(titleMatches(base, 'thieves guild mask')).toEqual([]);
	const literal = { ...pages[0], title: 'Thieves Guild', url: '/items/mask/' };
	expect(titleMatches([...base, ...titleEntries([], [literal], [])], 'thieves guild')[0]).toEqual(
		literal
	);
	expect(pages[0].detail).toBe('Contact');
});
it('never indexes absent guides or advertises a partial chain as an entry point', () => {
	expect(() => guideEntries({ people: [], quests }, [])).toThrow('Missing');
	expect(
		titleMatches(guideEntries({ people: [], quests: quests.slice(1) }, pages), 'thieves guild')
	).toEqual([]);
});
it('preserves both same-name contacts and routes directly to stages without duplicate articles', () => {
	const contact = { ...guides.people[0].entity, name: 'Tea Green' };
	const stops = ['first', 'second'].map((slug) => ({
		slug,
		contact: { ...contact, key: slug },
		heading: 'Talk',
		directions: 'Find Tea.',
		stageKey: slug,
		destination: guides.people[0].place,
		received: null
	}));
	const entries = guideEntries({ people: [], quests: [{ ...quests[0], stops }] }, pages);
	const matches = titleQueries('Where can I find Tea Green?').flatMap((q) =>
		titleMatches(entries, q)
	);
	expect(mergeResults(matches, pages, 3).map((r) => r.url)).toEqual([
		pages[0].url + '#first',
		pages[0].url + '#second',
		pages[1].url
	]);
});
it('keeps articles in full titles and supports typographic quotation marks', () => {
	expect(titleQueries('Where is the tower?')).toEqual([
		'where is the tower?',
		'the tower',
		'tower'
	]);
	const title = { ...pages[0], title: 'An "Honest" Mistake' };
	for (const q of ['An Honest Mistake', 'An “Honest” Mistake'])
		expect(titleMatches(titleEntries([], [title], []), q)).toEqual([title]);
});

it('links a first assignment to the right teacher without inventing a quest page', () => {
	const teacher = {
		...guides.people[0],
		entity: { ...guides.people[0].entity, slug: 'master-dorn', name: 'Master Dorn' },
		shortName: 'Dorn',
		role: 'Pyromancy teacher',
		lesson: {
			stageKey: 'lesson-stage',
			title: 'Foundations of Flame',
			task: 'Translate five runes.',
			admission: quests[0].entity
		}
	};
	const page = { ...pages[0], title: teacher.entity.name, url: '/people/master-dorn/' };
	const entries = guideEntries({ people: [teacher], quests: [] }, [page]);
	for (const term of ['pyromancy teacher', 'foundations of flame'])
		expect(titleMatches(entries, term)[0].url).toBe(page.url + '#lesson');
	expect(titleMatches(entries, 'dorn')[0].url).toBe(page.url);
	expect(titleMatches(entries, 'master')).toEqual([]);
	const published = {
		...quests[0],
		giver: teacher.entity,
		entity: { ...quests[0].entity, key: teacher.lesson.stageKey, name: teacher.lesson.title }
	};
	const guided = guideEntries({ people: [teacher], quests: [published] }, [page, pages[0]]);
	expect(titleMatches(guided, 'foundations of flame')).toEqual([]);
	expect(titleMatches(guided, 'pyromancy teacher')[0].url).toBe(page.url + '#quests');
	const other = { ...published, entity: { ...published.entity, key: 'another-stage' } };
	const sameTitle = guideEntries({ people: [teacher], quests: [other] }, [page, pages[0]]);
	expect(titleMatches(sameTitle, 'foundations of flame')[0].url).toBe(page.url + '#lesson');
});

it('finds College follow-ups by the dialogue name or the required stack', () => {
	const slugs = ['shaping-stone', 'studies-in-spirit-essence'];
	const routes = slugs.map((slug) => ({ ...quests[0], entity: { ...quests[0].entity, slug } }));
	const results = slugs.map((slug) => ({ ...pages[0], url: '/quests/' + slug + '/' }));
	const entries = guideEntries({ people: [], quests: routes }, results);
	expect(titleMatches(entries, 'summon rock')[0].url).toBe(results[0].url);
	expect(titleMatches(entries, '20 spirit essence')[0].url).toBe(results[1].url);
	for (const subject of ['conjure rock', 'spirit essence'])
		expect(titleMatches(entries, subject)).toEqual([]);
});

it('opens an assignment board only when its directions are published', () => {
	const quest = { ...quests[0], giver: { ...quests[0].giver, name: 'Master Solenne' } };
	const board = { subject: 'Alchemy', directions: 'Check the hall.' };
	const listed = guideEntries({ people: [], quests: [{ ...quest, board }] }, pages);
	const absent = guideEntries({ people: [], quests: [quest] }, pages);
	for (const query of ['alchemy board', 'alchemy assignment board', 'solenne assignments']) {
		expect(titleMatches(listed, query)[0].url).toBe(pages[0].url + '#assignments');
		expect(titleMatches(absent, query)).toEqual([]);
	}
});

it('separates rune matching at a card table from translation at a desk', () => {
	const slugs = ['runic-resonance', 'foundations-of-flame'];
	const routes = slugs.map((slug) => ({ ...quests[0], entity: { ...quests[0].entity, slug } }));
	const results = slugs.map((slug) => ({ ...pages[0], url: '/quests/' + slug + '/' }));
	const entries = guideEntries({ people: [], quests: routes }, results);
	expect(titleMatches(entries, 'memorize runes').map((r) => r.url)).toEqual([results[0].url]);
	expect(titleMatches(entries, 'translate runes').map((r) => r.url)).toEqual([results[1].url]);
});

it('routes College location questions to the relevant five-objective guide', () => {
	const slugs = ['stonework-study', 'echoes-in-the-halls', 'the-masters-notes'];
	const routes = slugs.map((slug) => ({ ...quests[0], entity: { ...quests[0].entity, slug } }));
	const results = slugs.map((slug) => ({ ...pages[0], url: '/quests/' + slug + '/' }));
	const entries = guideEntries({ people: [], quests: routes }, results);
	for (const [i, term] of ['repair floors', 'lost spirits', 'missing pages'].entries()) {
		const matches = titleMatches(entries, term);
		expect(matches.map((r) => r.url)).toEqual([results[i].url]);
		expect(matches[0].detail).toContain('five');
	}
});

it('distinguishes finishing blows, ignition and the three rings', () => {
	const slugs = ['a-lesson-in-cold-precision', 'trial-by-ember', 'celestial-current'];
	const routes = slugs.map((slug) => ({ ...quests[0], entity: { ...quests[0].entity, slug } }));
	const results = slugs.map((slug) => ({ ...pages[0], url: '/quests/' + slug + '/' }));
	const entries = guideEntries({ people: [], quests: routes }, results);
	for (const [i, term] of [
		'kill enemies with cryomancy',
		'ignite enemies',
		'constellation rings'
	].entries()) {
		expect(titleMatches(entries, term).map((r) => r.url)).toEqual([results[i].url]);
	}
});

it('finds the smithy by menu problem or dialogue wording', () => {
	const slug = 'restoring-the-smithy';
	const quest = { ...quests[0], entity: { ...quests[0].entity, slug } };
	const result = { ...pages[0], url: '/quests/' + slug + '/' };
	const entries = guideEntries({ people: [], quests: [quest] }, [result]);
	for (const term of ['empty smelting menu', 'copper shortsword quest', 'cracking stone']) {
		expect(titleMatches(entries, term).map((r) => r.url)).toEqual([result.url]);
	}
});

it('separates learning to cook from making flour and bread', () => {
	const slugs = ['the-basics-of-cooking', 'the-basics-of-cooking-2'];
	const routes = slugs.map((slug) => ({ ...quests[0], entity: { ...quests[0].entity, slug } }));
	const results = slugs.map((slug) => ({ ...pages[0], url: '/quests/' + slug + '/' }));
	const entries = guideEntries({ people: [], quests: routes }, results);
	for (const [i, term] of ['cooking tutorial', 'make flour'].entries()) {
		expect(titleMatches(entries, term).map((r) => r.url)).toEqual([results[i].url]);
	}
});
