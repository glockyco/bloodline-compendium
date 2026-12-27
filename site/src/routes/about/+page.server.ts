import { readSkills } from '#lib/server/data.js';
import { knownSkills } from '#lib/skills/home.js';

export async function load() {
	// About promises the skills the site shows a way to get, as the skill list counts them.
	return { skillCount: knownSkills(await readSkills()) };
}
