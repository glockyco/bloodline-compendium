const overworld = "/Game/Eudros/Overworld_Eudros_Improved";
const terrainTags = new Map([
  ["Pine Forest", "Pine Forest"],
  ["Birch Forest", "Birch Forest"],
  ["Rocky Hills", "Rocky Hills"],
  ["Plains", "Grassy Plains"],
  ["Desert", "Dunes"],
]);
const calendarSubjects = {
  "Rabbit Swarm": {
    classes: ["Rabbit_C"],
    offset: { X: 105, Y: -130, Z: 105 },
    aimHeight: 24,
  },
  "Bandit Horde": {
    classes: [
      "Highwayman_Bandit_C",
      "Highwayman_Offensive_C",
      "BanditPikeman_C",
      "Bandit_Cutter_C",
      "Bandit_Shortbowman_C",
      "BanditAssassin_C",
      "Bandit_Pyromancer_C",
      "Mounted_Horseman_Bandit_C",
    ],
    offset: { X: 250, Y: -365, Z: 165 },
    aimHeight: 60,
  },
};
const calendarPlaceNames = {
  "Glennheim Hills": "The Glennheim Hills",
  "Three Sister's Forest": "Three Sisters Forest",
  "The Three Sisters Forest": "Three Sisters Forest",
  "Hills of Delvenaugh": "The Hills of Delvenaugh",
  "Flowing Sands": "The Flowing Sands",
  "Pale Pass": "The Pale Pass",
  "Pillars of Misrafal": "The Pillars of Misrafal",
  "Scorched Coast": "The Scorched Coast",
  "Molten Crag": "The Molten Crag",
};

export async function captureEventScenes({
  manifest,
  shouldCapture,
  call,
  check,
  travel,
  capture,
  fail,
  save,
  alternate,
  list,
}) {
  const events = Object.entries(manifest.events).filter(([slug, subject]) =>
    shouldCapture(slug, subject),
  );
  const calendar = events.filter(([, subject]) => subject.kind === "calendar");
  let forecast;
  if (calendar.length) {
    try {
      call("begin", "scene-calendar-forecast");
      forecast = check("calendar-events", {});
    } catch (error) {
      for (const [slug, subject] of calendar) await fail(slug, subject, error);
    }
  }
  let mapProbe;
  for (const [slug, subject] of events) {
    if (subject.kind === "calendar" && !forecast) continue;
    try {
      const { run } = call("begin", `scene-${slug}`);
      if (subject.kind === "calendar") {
        mapProbe = undefined;
        const recipe = calendarSubjects[subject.name];
        if (!recipe)
          throw new Error(`No live subject recipe for ${subject.name}`);
        const schedule = list(forecast.entries).filter(
          (row) =>
            (row.event === subject.name ||
              row.title.startsWith(subject.name)) &&
            row.year === forecast.date.year &&
            row.month === forecast.date.month,
        );
        if (!schedule.length)
          throw new Error(
            `${subject.name} was not in this save's current-month ${forecast.foresight}-day forecast`,
          );
        const eligible = schedule
          .map((row) => ({
            row,
            place: Object.values(manifest.places).find(
              (place) =>
                place.name === (calendarPlaceNames[row.area] ?? row.area),
            ),
          }))
          .filter(({ place }) => place);
        if (!eligible.length)
          throw new Error(
            `No catalog package for calendar areas ${schedule.map(({ area }) => area).join(", ")}`,
          );
        const { row, place } = eligible[0];
        check("calendar-events", { day: row.day, open: place.level });
        const probe = await travel(place.level, true);
        const activation = check("scene-calendar", {
          name: subject.name,
          classes: recipe.classes,
          date: row,
          activate: true,
        });
        await Bun.sleep(4500);
        const live = check("scene-calendar", {
          name: subject.name,
          classes: recipe.classes,
          date: row,
          before: activation.before,
        });
        for (const [index, landmark] of live.landmarks.slice(0, 3).entries()) {
          const { X, Y, Z } = recipe.offset;
          const offset = index === 1 ? { X: -X, Y: -Y, Z } : recipe.offset;
          await capture(subject, slug, run, probe, {
            landmarks: [landmark],
            calendar: subject.name,
            offset,
            aimHeight: recipe.aimHeight,
            light: true,
            fov: 64,
          });
        }
      } else {
        const probe = (mapProbe ??= await travel(overworld));
        let match;
        const samples = [];
        for (const terrain of subject.terrains) {
          const tag = terrainTags.get(terrain);
          if (!tag) throw new Error(`No live tag recipe for ${terrain}`);
          const sample = check("scene-event-roll", {
            world: probe.world,
            names: [subject.name],
            terrain: tag,
            attempts: alternate ? 900 : 360,
            reposition: alternate,
          });
          samples.push(
            `${tag}: ${sample.attempts} attempts, ${list(sample.rolled).length} events`,
          );
          if (sample.match) {
            match = sample.match;
            break;
          }
        }
        if (!match)
          throw new Error(
            `No ${subject.name} in weighted rolls (${samples.join("; ")})`,
          );
        await Bun.sleep(alternate ? 2100 : 850);
        const view = {
          event: subject.name,
          light: true,
          fov: 70,
          aimHeight: 100,
          offset: { X: -200, Y: -870, Z: 900 },
        };
        if (alternate) {
          view.focusChild = true;
          view.offset = { X: -560, Y: 440, Z: 600 };
          view.aimHeight = 40;
        }
        if (slug === "airship") {
          view.focusChild = true;
          view.fov = 80;
          view.offset = { X: -2050, Y: -2750, Z: 1650 };
          view.aimHeight = 650;
        }
        if (slug === "hostile-logging-camp") {
          view.focusChild = true;
          view.offset = { X: -1950, Y: -2350, Z: 1500 };
          view.aimHeight = 250;
        }
        if (slug === "ogre-den") {
          view.focusChild = true;
          view.offset = { X: 750, Y: -1000, Z: 760 };
          view.aimHeight = 95;
        }
        await capture(subject, slug, run, probe, view);
      }
      delete subject.failure;
      await save();
      console.log(`${slug}: ${subject.captures.at(-1).file}`);
    } catch (error) {
      await fail(slug, subject, error);
    }
  }
}
