import { expect, it } from 'vitest';
import { skillListRecords } from './search-lists.js';
import fixture from '../../../fixtures/site-data/skills.json';
import type { SkillIndex } from '../site-data.js';

it('names a discipline separately from the skill count', () => {
	const records = skillListRecords(fixture as unknown as SkillIndex, '/skills/');
	const discipline = records.find((record) => record.title === 'Skills: Emberlore');
	expect(discipline?.summary).toBe('Browse 2 skills in the Emberlore discipline.');
});
