import type { GuideIndex } from '../site-data.js';
import type { SearchResult } from '../search.js';
import type { TitleEntry } from '../exact-search.js';
import { searchKey } from '../name-search.js';

// These are reviewed entry points. A mention of an item or a faction in
// full text doesn't tell a reader which job to take first.
const membership = [
	['an-honest-mistake', 'Start here with Eamon Flannery'],
	['five-fingers', 'Pick pockets for Eamon'],
	['vouched-for', 'Join the Company with Baird']
] as const;
type Activity = { terms: string[]; steps: readonly (readonly [string, string])[] };
const activities: Activity[] = [
	{
		terms: ['gil carver', 'where is gil', 'gina brother', 'missing miner cave'],
		steps: [['the-missing-miner', "Follow the cave marker and read Gil's journal"]]
	},
	{
		terms: ['morrim', 'green slime quest', 'slime delivery'],
		steps: [['slime-for-gearbeard', 'Bring ten pieces of raw slime to Morrim at the forge']]
	},

	{
		terms: [
			'become a priest',
			'priesthood',
			'join church of arosa',
			'priest quests',
			'church of arosa'
		],
		steps: [
			['false-hope', 'Start with Father Linn and find Brom'],
			['blessings-for-the-dead', 'Learn Final Rites from Bishop Grove'],
			['corrupted-grounds', 'Clear four sites outside the church'],
			['the-forest-grave', 'Pass the last test and accept the title']
		]
	},
	{
		terms: ['brom', 'brom journal', 'check on brom'],
		steps: [['false-hope', 'Enter the house and read the book by the candle']]
	},
	{
		terms: ['unholy corruption', 'purify grave'],
		steps: [
			['corrupted-grounds', 'Cast Final Rites before Arcane Bolt'],
			['the-forest-grave', 'Find the old grave in Elderglen Woods']
		]
	},
	{
		terms: ['spellweaver gauntlet', 'korfil quest', 'korfil gauntlet'],
		steps: [
			['ashes-of-silvergrog', 'Start with the ashes at Parford Monastery'],
			['the-spellweaver', 'Meet Bomith at the forge'],
			['crafting-the-spellweaver', 'Choose a material and get the gauntlet blessed']
		]
	},
	{
		terms: ['korfil walking', 'korfil stuck', 'hetrum ore quest', 'ethereal archstone quest'],
		steps: [['crafting-the-spellweaver', 'When to hand over the materials to Korfil']]
	},
	{
		terms: [
			'empty smelting menu',
			'smelting list empty',
			'smelting oven',
			'smelt copper',
			'make copper ingots',
			'cracking stone',
			'clear the rubble'
		],
		steps: [
			[
				'restoring-the-smithy',
				'Clear the rubble for Theo, then expand Smelting Level 1 at the oven'
			]
		]
	},
	{
		terms: [
			'craft copper shortblade',
			'copper shortsword quest',
			'test the anvil',
			'theo shortsword'
		],
		steps: [['restoring-the-smithy', 'Choose One Handed Sword, then Blade and Copper Shortblade']]
	},
	{
		terms: [
			'cooking tutorial',
			'learn to cook',
			'cook basic stew',
			'make basic stew',
			'stronghold cooking'
		],
		steps: [
			['the-basics-of-cooking', 'Ask Charles for the vegetables and cook at the fire behind him']
		]
	},
	{
		terms: ['make flour', 'make bread', 'bake bread', 'cook bread', 'wheat to flour', 'four flour'],
		steps: [
			[
				'the-basics-of-cooking-2',
				'Cook two Wheat at a time, then combine four Flour at the same fire'
			]
		]
	},
	{
		terms: [
			'cryomancy kills',
			'kill enemies with cryomancy',
			'kill enemies with cryomancy magic',
			'cold precision'
		],
		steps: [['a-lesson-in-cold-precision', 'Land ten finishing blows with Cryomancy']]
	},
	{
		terms: ['ignite enemies', 'ignite 10 enemies', 'dorn ignitions', 'set enemies on fire'],
		steps: [['trial-by-ember', 'Ignite enemies ten times for Dorn']]
	},
	{
		terms: [
			'constellation rings',
			'constellation ring',
			'activate all constellation rings',
			'activate constellation rings',
			'shock the orb'
		],
		steps: [['celestial-current', 'Cast Spark at the center of three different rings']]
	},
	{
		terms: ['summon rock', 'summon rocks', 'strike rocks', 'daskirs rocks', 'conjure ten rocks'],
		steps: [['shaping-stone', 'Cast Conjure Rock ten times for Daskir']]
	},
	{
		terms: [
			'mooren spirit essence',
			'20 spirit essence',
			'deliver spirit essence',
			'moorens spirit essence'
		],
		steps: [['studies-in-spirit-essence', 'Bring 20 Spirit Essence to Mooren and keep it']]
	},
	{
		terms: ['repair floors', 'broken tiles', 'stone floors', 'fix stone floors', 'damaged floors'],
		steps: [['stonework-study', 'Repair five patches of floor for Daskir']]
	},
	{
		terms: [
			'lost spirits',
			'college spirits',
			'lost spirits at night',
			'bless spirits',
			'absorb spirits'
		],
		steps: [['echoes-in-the-halls', 'Find five spirits at night for Mooren']]
	},
	{
		terms: [
			'missing pages',
			'lost notes',
			'solennes notes',
			'alchemical harmonies',
			'solennes missing pages'
		],
		steps: [['the-masters-notes', "Find Solenne's five pages after the cauldron lesson"]]
	},
	{
		terms: ['translate runes', 'pyromancy tome', 'rune translation', 'study pyromancy'],
		steps: [['foundations-of-flame', 'Translate five words at a library desk']]
	},
	{
		terms: ['classroom quiz', 'classroom streak', 'ten questions', '10 questions'],
		steps: [['basic-theory', 'Answer ten questions in a row for Crikhael']]
	},
	{
		terms: ['magic card table', 'rune matching', 'memorize runes', 'rune book'],
		steps: [['runic-resonance', 'Match nine pairs on each of three boards']]
	},
	{
		terms: ['alchemists insight', 'alchemist insight', 'ladle', 'cauldron'],
		steps: [['an-alchemists-lesson', "Collect three Insight at Solenne's cauldron"]]
	},
	{
		terms: [
			'wand crafting',
			'craft a wand',
			'make a wand',
			'focus assembly table',
			'wand assembly',
			'kindle core'
		],
		steps: [['focus-fundamentals', 'Craft and name a fire wand with Falcrest']]
	},
	{
		terms: ['chiseling', 'chiseling station', 'chiselstone', 'excavation'],
		steps: [['excavation-practicum', 'Clear 50 clumps for Cairnbrook']]
	},
	{
		terms: ['human fossil', 'fossil trading', 'fossil shop'],
		steps: [['bones-in-the-stone', 'Extract a human fossil to trade with Cairnbrook']]
	},
	{
		terms: [
			'join the mages college',
			'join mages college',
			'mages college',
			'mage college',
			'college admission',
			'chamber of dissolution'
		],
		steps: [['the-chamber-of-dissolution', 'Pass the mana test with Esophi']]
	},
	{
		terms: [
			'engineering teacher',
			'learn engineering',
			'engineering workbench',
			'engineers workbench'
		],
		steps: [['engineering-101', 'Make Blastpowder with Bomith in Elderglen']]
	},
	{
		terms: [
			'thieves guild',
			'thief guild',
			'thieves',
			'thieves guild quests',
			'guild of thieves',
			'company of thieves',
			'join thieves guild',
			'join the thieves guild',
			'join company of thieves',
			'join the company of thieves'
		],
		steps: membership
	},
	{
		terms: [
			'pickpocket',
			'pick pocket',
			'pickpocketing',
			'pick pocketing',
			'pick pockets',
			'pickpocketing quest'
		],
		steps: [membership[1]]
	},
	{
		terms: [
			'lockpicking',
			'lock picking',
			'pick locks',
			'pick a lock',
			'pick the lock',
			'use a lockpick'
		],
		steps: [['the-first-heist', 'Learn the controls at the estate door']]
	},
	{ terms: ['fence'], steps: [['eamon-flannery', 'Find Eamon beside the wheat fields']] },
	{
		terms: ['thieves guild jobs', 'company of thieves jobs'],
		steps: [['vouched-for', 'See the jobs available after joining']]
	}
];

// Only emit destinations present in the publication graph for this build.
// Keep all namesakes and let literal page titles outrank every alias.
export function guideEntries(guides: GuideIndex, entities: SearchResult[]): TitleEntry[] {
	const byUrl = new Map(entities.map((e) => [e.url, e]));
	const routes = new Map<string, SearchResult>();
	const entries: TitleEntry[] = [];
	function route(path: string, slug: string | null) {
		const result = byUrl.get('/' + path + '/' + slug + '/');
		if (!slug || !result || routes.has(slug))
			throw new Error('Missing or ambiguous guide destination: ' + slug);
		routes.set(slug, result);
		return result;
	}
	function add(terms: string[], result: SearchResult) {
		for (const term of new Set(terms.map(searchKey)))
			if (term) entries.push([term, result, 'guide']);
	}
	for (const p of guides.people) {
		const result = route('people', p.entity.slug);
		const short = p.shortName ?? p.entity.name.split(' ')[0];
		if (p.lesson) {
			const guided = guides.quests.some(
				(q) => q.giver.key === p.entity.key && q.entity.key === p.lesson?.stageKey
			);
			add([...(guided ? [] : [p.lesson.title]), p.role, p.role + ' location'], {
				...result,
				detail: p.lesson.title + ' · ' + p.place.name,
				url: result.url + (guided ? '#quests' : '#lesson')
			});
		}
		if (short !== p.entity.name) add([short], result);
		if (p.entity.slug === 'father-cillian') add(['cillian'], result);
	}
	for (const q of guides.quests) {
		const result = route('quests', q.entity.slug);
		if (q.board) {
			const subject = q.board.subject;
			add(
				[
					subject + ' board',
					subject + ' assignments',
					subject + ' assignment board',
					q.giver.name.split(' ').at(-1) + ' assignments'
				],
				{
					...result,
					url: result.url + '#assignments',
					detail: subject + ' assignments · Find the board after ' + q.entity.name
				}
			);
		}
		for (const stop of q.stops ?? []) {
			if (!stop.contact) continue;
			const name = stop.contact.name;
			add([name, name.split(' ')[0]], {
				...result,
				url: result.url + '#' + stop.slug,
				detail: name + ' · ' + stop.destination.name
			});
		}
	}
	for (const { terms, steps } of activities) {
		// A partial chain must not direct a newcomer to a later job.
		if (steps.some(([slug]) => !routes.has(slug))) continue;
		for (const [slug, detail] of steps) {
			add(terms, { ...routes.get(slug)!, detail });
		}
	}
	return entries;
}
