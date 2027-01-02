# The Bloodline Compendium

A fan-made wiki for [The Bloodline](https://store.steampowered.com/app/1159290/The_Bloodline/), the single-player sandbox RPG by Shieldbearer Studios. You can look up where to get an item, what a creature drops and how to finish a quest. You can also plan your next character.

[Open the compendium](https://the-bloodline.compendiums.org/) · [Support on Ko-fi](https://ko-fi.com/wowmuch)

[![The home page of the compendium, with its search and links to items, creatures, people, skills, professions and resources](assets/home.webp)](https://the-bloodline.compendiums.org/)

The game is in Early Access, and I update the website after its patches. You can see the current patch at the bottom of each page.

## On the website

Every [item](https://the-bloodline.compendiums.org/items/) has its own page. There you can see who sells the item, how to craft it, which creatures drop it and which containers it can be in.

Every [creature](https://the-bloodline.compendiums.org/creatures/) has a page with its health, attacks, weaknesses and drops. Enter your own level there to see what level the creature can be.

[![The page of the Armored Hill Troll, with its health, crit spots and the experience and gold for a kill](assets/creature.webp)](https://the-bloodline.compendiums.org/creatures/armored-hill-troll/)

The [quest walkthroughs](https://the-bloodline.compendiums.org/quests/) explain each step and have pictures of people and places to look for. So far they cover 43 quests in Elderglen, Brittlebean Hold, the Harbinger Stronghold and The Mage's College.

[![The first step of the quest The Missing Miner, with a picture of Gina Carver outside the tavern](assets/quest.webp)](https://the-bloodline.compendiums.org/quests/the-missing-miner/)

You can also use these pages:

- [People](https://the-bloodline.compendiums.org/people/) shows quest givers, teachers and merchants, and [Places](https://the-bloodline.compendiums.org/places/) shows what you find in each town, camp and dungeon.
- The [Character Planner](https://the-bloodline.compendiums.org/planner/) lets you try out attributes and skills and share the result as a link.
- [Skills](https://the-bloodline.compendiums.org/skills/) lists the cost, cooldown and damage of each skill and how to get it.
- [Professions](https://the-bloodline.compendiums.org/professions/) lists the recipes by level, and [Resources](https://the-bloodline.compendiums.org/resources/) shows where to find ore, trees and herbs.
- [Mechanics](https://the-bloodline.compendiums.org/mechanics/) explains levels, skill points, armor, Blood Levels and events.
- [Known Issues](https://the-bloodline.compendiums.org/known-issues/) describes bugs in the game.

## How it is made

A C# program reads the items, creatures, skills and places from the files of the game. Scripts then run a separate copy of the game to take pictures and to check how its rules work. Both go into the website.

| Folder | What is in it |
| --- | --- |
| [`src/`](src/) | The C# program that reads the files of the game |
| [`tools/runtime/`](tools/runtime/) | The scripts that run the game, take pictures and check rules |
| [`site/`](site/) | The website, made with SvelteKit |
| [`scripts/`](scripts/) | The scripts that build, check and publish the website |
| [`issues/`](issues/) | The list of known bugs in the game |

## Help out

If something on the website is wrong, please click "Report a wrong fact" at the bottom of that page. You can also [report it here](https://github.com/glockyco/bloodline-compendium/issues/new?template=wrong-fact.yml). You need a GitHub account, but you don't need to know anything about the code.

To work on the code, start with [CONTRIBUTING.md](CONTRIBUTING.md). You can run the website without owning the game.

## License

The code is under the [MIT License](LICENSE). The Bloodline's data, texts, names and artwork belong to their owners and aren't covered by it. This is a fan project and isn't affiliated with Shieldbearer Studios, 505 Pulse or 505 Games.
