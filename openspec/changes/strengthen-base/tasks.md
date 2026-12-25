# Tasks

## 1. Deployments

- [ ] 1.1 Keep the scripts of the previous release in the next one and stop browsers from keeping a failed answer for a year (`site/static/_headers`). Verify by requesting an old and a new script right after a deployment
- [ ] 1.2 Promote the version that was checked on staging instead of uploading again, print the version to roll back to when a check fails and check the site after a rollback (`scripts/deploy.mjs`)
- [ ] 1.3 Refuse to deploy a commit that is not on GitHub

## 2. Page data

- [ ] 2.1 Load the links to people, quests and text targets only on the pages that use them. Verify that a page's data no longer grows when a person is added
- [ ] 2.2 Give a person one entity with roles instead of a merchant, a person and a character, and let the publication check cover their offers and rewards
- [ ] 2.3 Fail the type check on a misspelled field of the generated types (`scripts/generate-types.mjs`)

## 3. Conversations

- [ ] 3.1 Read a conversation's speakers, lines, conditions and events through `Conversations` for shops, gifts, tags and quest starts, including conversations that an area opens
- [ ] 3.2 Add quests that scripts start, such as Rekindling, and fail on a function that starts a quest and has not been read
- [ ] 3.3 Give quest conditions a state instead of matching English text (`WorldSourceData`)
- [ ] 3.4 Check in the lab whether a script still gives Whipslash, The Embersnap, Unstable Managem, Splintered Shortbow or Jeffery's Silk Pants
- [ ] 3.5 Look for the church shop of the settlement, which a building's conversation opens

## 4. Guide text

- [ ] 4.1 Move guide text, related links and search phrases into content files with optional parts, so that a generated page needs only its facts

## 5. Evidence

- [ ] 5.1 List skills without a damage measurement in `report.json`, and end the catalog with an error when a whole set of evidence is missing
- [ ] 5.2 Print the number of sources per kind beside the previous build's, and fail when a kind drops to zero
- [ ] 5.3 Pin the rare drop chances in `EnemyDropMechanism` and the cities whose respect changes prices in `ShopMechanism`
- [ ] 5.4 Let the photo publishers keep a carried picture that has no new capture, and name the photo steps in the update checklist
- [ ] 5.5 Compare the build named on the command line with the one the lab runs in every sweep, and exit with an error when a sweep recorded failures
- [ ] 5.6 Back up the records, lab runs and audit notes of both game builds

## 6. Checks

- [ ] 6.1 Add one page of each kind to the layout and accessibility checks, and teach the layout check about two columns and clipped pictures

## 7. Reader-facing gaps

- [ ] 7.1 Keep the drops of kinds that share a name apart, such as the two Bandit Swordsmen, whose page promises both weapons at 100%
- [ ] 7.2 Say on an item that needs itself that no way to get the first one is known, such as Candyberry
- [ ] 7.3 Find merchants without a page and spellsongs in search, and answer questions such as "where to buy arrows" and "how to join lionsmane"
- [ ] 7.4 Show the crit spots of the 68 creatures whose page says Unknown
