import type { SkillIndex } from '../site-data.js';

/** The number of skills with a known way to learn them, as the skill list shows them first. */
export const knownSkills = (skills: SkillIndex) =>
	skills.skills.filter((skill) => skill.status === 'obtainable').length;
