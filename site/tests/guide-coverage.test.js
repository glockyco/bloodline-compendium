import { it, expect } from 'vitest';
import { guideCoverage } from '../../scripts/guide-coverage.mjs';
const place = { key: 'x', name: 'Town' };
const person = { key: 'n', name: 'Same' };
const speaker = { person, place, placement: 'a', dialogue: 'shared' };
const index = {
	buildId: 1,
	speakers: [speaker, { ...speaker, placement: 'b', place: null }],
	events: [
		{ dialogue: 'shared', role: 'start', questKey: 'first', row: 'one' },
		{ dialogue: 'missing', role: 'finish', questKey: null, row: 'unknown' }
	],
	stages: [
		{ key: 'first', title: 'Bell' },
		{ key: 'second', title: 'Bell' }
	]
};
const quest = {
	entity: { key: 'first', slug: 'bell' },
	stops: [
		{ stageKey: 'first', slug: 'item' },
		{
			stageKey: 'second',
			slug: 'handoff',
			destination: { slug: 'town', key: 'Place:Town' },
			contact: person
		}
	]
};
it('keeps unplaced, unresolved and shared dialogue separate from verified steps', () => {
	const report = guideCoverage(index, { people: [], quests: [quest] }, { town: ['x'] });
	expect(report).toMatchObject({
		coveredStages: 2,
		profiles: 0,
		guides: 1,
		unresolvedEvents: 1,
		unplacedEvents: 1
	});
	expect(report.places[0]).toMatchObject({
		place: null,
		unreviewed: 1,
		people: [{ steps: [], sharedDialogue: true, profile: null }]
	});
	expect(report.places[1].people[0]).toMatchObject({
		steps: ['bell#handoff'],
		events: [{ guide: 'bell' }]
	});
});
it('rejects overlapping guides and unknown stage keys', () => {
	expect(() => guideCoverage(index, { people: [], quests: [quest, quest] }, {})).toThrow(
		'Multiple owners'
	);
	expect(() =>
		guideCoverage({ ...index, stages: [] }, { people: [], quests: [quest] }, { town: ['x'] })
	).toThrow('Missing guide stage');
});

it('fails on a stale mapping instead of silently reporting a verified contact as missing', () => {
	expect(() => guideCoverage(index, { people: [], quests: [quest] }, { town: ['other'] })).toThrow(
		'Missing placement for bell#handoff'
	);
});
