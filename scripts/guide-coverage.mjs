// Private planning report. A placed speaker or linked conversation is a
// candidate for a runtime check, never sufficient for automatic publication.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export function guideCoverage(index, guides, levels) {
  // Public place keys group levels. Evidence keeps the original level path.
  const matchedProfiles = new Set();
  const matchedSteps = new Set();
  const profiles = new Map(guides.people.map((p) => [p.entity.key, p]));
  const covered = new Map();
  const contacts = new Map();
  for (const q of guides.quests) {
    for (const key of new Set([
      q.entity.key,
      ...(q.alternativeStageKey ? [q.alternativeStageKey] : []),
      ...(q.stops ?? []).map((s) => s.stageKey),
    ])) {
      if (covered.has(key)) throw Error("Multiple owners for " + key);
      covered.set(key, q.entity.slug);
    }
    for (const s of q.stops ?? []) {
      if (!s.contact) continue;
      const links = contacts.get(s.contact.key) ?? [];
      links.push({
        place: s.destination.slug,
        step: q.entity.slug + "#" + s.slug,
      });
      contacts.set(s.contact.key, links);
    }
  }
  const stages = new Map(index.stages.map((s) => [s.key, s]));
  for (const key of covered.keys())
    if (!stages.has(key)) throw Error("Missing guide stage " + key);
  const events = Map.groupBy(index.events, (e) => e.dialogue);
  const placements = Map.groupBy(index.speakers, (s) => s.dialogue);
  const hubs = new Map();
  for (const s of index.speakers) {
    const linked = events.get(s.dialogue) ?? [];
    const profile = profiles.get(s.person.key);
    const page =
      profile && levels[profile.place.slug]?.includes(s.place?.key)
        ? profile.entity.slug
        : null;
    const steps = (contacts.get(s.person.key) ?? [])
      .filter((c) => levels[c.place]?.includes(s.place?.key))
      .map((c) => c.step);
    if (page) matchedProfiles.add(page);
    for (const step of steps) matchedSteps.add(step);
    if (!linked.length && !page && !steps.length) continue;
    const place = s.place?.key ?? null;
    const hub = hubs.get(place) ?? {
      place: s.place?.name ?? null,
      key: place,
      people: [],
    };
    const roles = new Map();
    for (const event of linked) {
      const stage = stages.get(event.questKey);
      const role = {
        role: event.role,
        row: event.row,
        title: stage?.title ?? null,
        guide: covered.get(event.questKey) ?? null,
        resolved: !!stage,
      };
      roles.set(JSON.stringify([event.role, event.questKey, event.row]), role);
    }
    hub.people.push({
      name: s.person.name,
      placement: s.placement,
      profile: page,
      steps,
      sharedDialogue: placements.get(s.dialogue).length > 1,
      events: [...roles.values()],
    });
    hubs.set(place, hub);
  }
  for (const p of guides.people)
    if (!matchedProfiles.has(p.entity.slug))
      throw Error("Missing placement for " + p.entity.slug);
  for (const links of contacts.values())
    for (const c of links)
      if (!matchedSteps.has(c.step))
        throw Error("Missing placement for " + c.step);
  const places = [...hubs.values()]
    .map((h) => ({
      ...h,
      unreviewed: h.people.filter((p) => !p.profile && !p.steps.length).length,
    }))
    .sort(
      (a, b) =>
        b.unreviewed - a.unreviewed ||
        String(a.key).localeCompare(String(b.key)),
    );
  return {
    build: index.buildId,
    profiles: profiles.size,
    guides: guides.quests.length,
    coveredStages: covered.size,
    stageRows: stages.size,
    unresolvedEvents: index.events.filter((e) => !stages.has(e.questKey))
      .length,
    unplacedEvents: index.events.filter((e) => !placements.has(e.dialogue))
      .length,
    places,
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = process.argv[2];
  if (!dir) throw Error("Supply the private build directory");
  const read = async (f) => JSON.parse(await readFile(join(dir, f), "utf8"));
  const index = await read("people-quests.json");
  if (index.buildId !== (await read("site/build.json")).buildId)
    throw Error("Mismatched guide builds");
  console.log(
    JSON.stringify(
      guideCoverage(
        index,
        await read("site/guides.json"),
        await read("place-levels.json"),
      ),
      null,
      2,
    ),
  );
}
