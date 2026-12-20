import { it, expect } from 'vitest';
import { guideLinks, placeRole } from './guides.js';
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

it('distinguishes towns from contacts when a quest changes hands', () => {
	expect(placeRole(true, true, false)).toBe('Start and finish');
	expect(placeRole(true, false, false)).toBe('Start');
	expect(placeRole(false, true, true)).toBe('Finish');
	expect(placeRole(false, false, true)).toBe('Objective');
	expect(placeRole(false, false, false)).toBeNull();
});
