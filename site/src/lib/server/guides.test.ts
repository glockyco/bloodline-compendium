import { it, expect } from 'vitest';
import { guideLinks, placeRole, profileQuests } from './guides.js';
import type { GuideIndex } from '../site-data.js';
import fixture from '../../../fixtures/site-data/guides.json';

it('links the reviewed roles by key even when another person has the same name', () => {
	const guides = fixture as GuideIndex;
	const person = guides.people[0].entity;
	const quest = guides.quests[0].entity;
	const links = guideLinks(guides);
	for (const role of ['merchant', 'person']) {
		expect(links[role + ':' + person.key]).toEqual(person);
		const namesake = { ...person, key: '/Invented/Other' };
		expect(links[role + ':' + namesake.key]).toBeUndefined();
	}
	expect(links['quest:' + quest.key]).toEqual(quest);
	expect(links['person:' + quest.key]).toBeUndefined();
	expect(links['quest:' + person.key]).toBeUndefined();
});

it('links every stage of a chain to one guide and rejects conflicting owners', () => {
	const guides = fixture as GuideIndex;
	const [first, second] = guides.quests;
	const stops = [
		{
			slug: 'later',
			stageKey: second.entity.key!,
			heading: 'Later',
			directions: 'Return.',
			destination: first.destination,
			received: null
		}
	];
	const chain = { ...first, stops };
	expect(guideLinks({ ...guides, quests: [chain] })['quest:' + second.entity.key]).toEqual(
		first.entity
	);
	expect(() => guideLinks({ ...guides, quests: [chain, second] })).toThrow('Ambiguous quest stage');
});

it('links either material choice to one guide and rejects a second owner', () => {
	const guides = fixture as GuideIndex;
	const [first, second] = guides.quests;
	const branch = { ...first, alternativeStageKey: second.entity.key };
	const links = guideLinks({ ...guides, quests: [branch] });
	expect(links['quest:' + first.entity.key]).toEqual(first.entity);
	expect(links['quest:' + second.entity.key]).toEqual(first.entity);
	expect(() => guideLinks({ ...guides, quests: [branch, second] })).toThrow(
		'Ambiguous quest stage'
	);
});

it('distinguishes towns from contacts when a quest changes hands', () => {
	expect(placeRole(true, true, false)).toBe('Start and finish');
	expect(placeRole(true, false, false)).toBe('Start');
	expect(placeRole(false, true, true)).toBe('Finish');
	expect(placeRole(false, false, true)).toBe('Objective');
	expect(placeRole(false, false, false)).toBeNull();
});

it('orders a profile by prerequisites without changing the index or losing handoffs', () => {
	const [first, second] = (fixture as GuideIndex).quests;
	const index = [second, first];
	expect(profileQuests(index, first.giver.key)).toEqual([first, second]);
	expect(profileQuests(index, second.finisher!.key)).toEqual([second]);
	expect(index[0]).toBe(second);
	expect(() =>
		profileQuests([{ ...first, previous: second.entity }, second], first.giver.key)
	).toThrow('Invalid quest chain');
});

it('shows a conditional hand-in on both profiles once', () => {
	const [first, second] = (fixture as GuideIndex).quests;
	const conditional = {
		...second,
		alternativeFinish: { person: { ...first.giver, key: 'other' }, eligible: 'Members' }
	};
	const quests = [first, conditional];
	expect(profileQuests(quests, 'other')).toEqual([conditional]);
	expect(profileQuests(quests, second.finisher!.key)).toEqual([conditional]);
	expect(profileQuests(quests, first.giver.key)).toEqual(quests);
});
