// Tells which game packages an update left alone, from the packages.json that extraction writes for each build.

/**
 * A check whether everything a package draws is the same in both builds: the package itself and the models, materials,
 * textures and animations it loads, however deep. Blueprints and levels that it loads are not followed, because nearly
 * every Blueprint reaches the player and through it the whole game, while a picture shows only its own subject.
 */
export function unchangedPackages(before, after, isBlueprint) {
  const old = new Map(before.map(({ path, hash }) => [path, hash]));
  const position = new Map(after.map(({ path }, index) => [path, index]));
  const same = ({ path, hash }) => old.get(path) === hash;
  const settled = new Map();
  /** Packages can load each other, so a walk visits each one once. */
  return (path) => {
    if (settled.has(path)) return settled.get(path);
    const start = position.get(path);
    const seen = new Set([start]);
    const open = [start];
    let result = start !== undefined;
    while (result && open.length) {
      const entry = after[open.pop()];
      if (!same(entry)) result = false;
      for (const next of entry.imports)
        if (!seen.has(next) && !isBlueprint(after[next].path)) {
          seen.add(next);
          open.push(next);
        }
    }
    settled.set(path, result);
    return result;
  };
}

// Every build rolls the faces and hair of passers-by anew, so the parts they wear say nothing about the scenery.
const looks = /\/(ModularCharacters|Characters)\//i;

/** The models and materials that a level loads in only one of the builds or that changed, by name. */
export function sceneryChanges(before, after, isBlueprint) {
  const unchanged = unchangedPackages(before, after, isBlueprint);
  const scenery = (packages) => {
    const byPath = new Map(packages.map((entry) => [entry.path, entry]));
    return (level) =>
      new Set(
        byPath
          .get(level)
          ?.imports.map((index) => packages[index].path)
          .filter((path) => !isBlueprint(path) && !looks.test(path)),
      );
  };
  const [old, now] = [scenery(before), scenery(after)];
  return (level) =>
    [...old(level).symmetricDifference(now(level))]
      .concat(
        [...old(level).intersection(now(level))].filter(
          (path) => !unchanged(path),
        ),
      )
      .sort();
}
