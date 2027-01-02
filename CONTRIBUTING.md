# Contributing

You can work on the website without the game. You need your own copy of The Bloodline only if you want to read new data from it.

Run all commands from the root of the repository.

## Set up

If you use [Nix](https://nixos.org/download/) on macOS or Linux, this installs the right versions of Bun, Node and the .NET SDK:

```sh
nix develop
bun install --frozen-lockfile
```

Without Nix, install Bun, Node 26 and the .NET SDK yourself. The right versions of Bun and the SDK are in [`package.json`](package.json) and [`global.json`](global.json). Then run `git config core.hooksPath .githooks` once. This turns on the Git hook that stops a commit with unformatted files. Nix turns it on for you.

The checks in a browser need Chromium:

```sh
bun run --cwd site playwright install chromium
```

To run all checks or to work on the C# program, also install the .NET packages:

```sh
dotnet tool restore
dotnet restore --locked-mode
```

## Run the website

The repository contains a small set of invented items, creatures and places. Build the website once so that it has their pictures. Then start it:

```sh
bun run --cwd site build:fixtures
bun run --cwd site dev
```

To see the real website, download its data. This is about 150 MB and doesn't need the game:

```sh
bun scripts/published-data.mjs install artifacts/published
site_data="$PWD/artifacts/published/site"
BLOODLINE_SITE_DATA="$site_data" bun run --cwd site dev
```

You won't see any icons until you [build the website](#review-real-data-locally) from this data once. To download newer data later, delete `artifacts/published` first.

Other commands below use `site_data` too. To see data that you [read from the game](#read-the-game) yourself, set it to `"$PWD/artifacts/BUILD_ID/site"`.

Most of the text on the website is in [`site/src`](site/src/). The quest walkthroughs are in [`GuideProducer.cs`](src/Bloodline/Catalog/GuideProducer.cs), and the Mechanics pages are in [`mechanics.json`](src/Bloodline/Content/mechanics.json). You can correct these two without the game, but you won't see the change on your own website, because their text is part of the downloaded data.

## Review real data locally

Build the website from the real data and serve it at `http://127.0.0.1:8787`:

```sh
BLOODLINE_SITE_DATA="$site_data" bun run --cwd site build:preview
bun run --cwd site review
```

Keep it running and check the pages in a second shell, where you also have to set `site_data`:

```sh
bun run --cwd site layout:check "$site_data" http://127.0.0.1:8787
bun run --cwd site offers:check "$site_data" http://127.0.0.1:8787
bun run --cwd site pages:check http://127.0.0.1:8787
```

The first command looks for broken layout on screens from phone to desktop width. The second checks the offers where you pay with an item, and follows their links in both directions. The third opens every page and reports the ones whose scripts fail. Run them on the built website. They fail on the development server, because it has no search.

The build also counts names that could be links but aren't, and it fails if the number changes. If the number rises, link the names in the message or add pages for them. If it falls, run the command in the message to save the lower number.

## Check a change

[GitHub runs these checks](.github/workflows/ci.yml) for every pull request, and it also builds the real website:

```sh
dotnet csharpier check . && dotnet build --no-restore && dotnet test --no-build
bun run types:check && bun run guard && node --test tools/runtime/*.test.mjs
bun run --cwd site lint && bun run --cwd site format:check && bun run --cwd site check
bun run --cwd site test:unit && bun run --cwd site build:fixtures && bun run --cwd site test:e2e
```

If you only changed the website, the last two lines are enough.

Run `bun run types` after you change [`SiteDataModel.cs`](src/Bloodline/SiteData/SiteDataModel.cs). It writes the types that the website uses for this data.

[`AGENTS.md`](AGENTS.md) has the rules for the code. They are written for coding agents, but please follow them too. The [plan](openspec/plan.md) sets the order of work, and [`openspec/changes`](openspec/changes/) has the details of each larger change.

Renovate updates the dependencies with the [settings that my projects share](https://github.com/glockyco/renovate-config). Small updates are merged once the checks pass, and major ones wait for a review. CUE4Parse reads the files of the game, so a new version can change facts on the website. The maintainer compares the data before approving such an update on the Dependency Dashboard.

## Read the game

Copy [`bloodline.example.json`](bloodline.example.json) to `bloodline.local.json` and fill in the path to your Steam library. Then read the files of the game:

```sh
dotnet run --project src/Bloodline -- extract
```

The command prints the Steam build ID of the game, and its results are in `artifacts/BUILD_ID`. If it reports that the installation changed, wait until Steam has finished the update and run it again.

If [`releases.json`](releases.json) doesn't have this build ID yet, add it. Then write the data of the website:

```sh
dotnet run --project src/Bloodline -- catalog
```

You can't build the website from this data yet. The texts of the tooltips are still missing, and they come from the running game.

Don't commit files of the game or anything that these commands write. Git ignores `artifacts/`.

### Run the game for pictures and counts

The pictures, the texts of the tooltips and the number of resources in each area come from here. The scripts only work on a Mac that runs Steam in CrossOver, and they need the default `outputDirectory`. They use a separate copy of the game and don't change your installation. Set `build` to the build ID, and `save_name` to an unused name of at most 20 characters:

```sh
build=BUILD_ID
save_name=SAVE_NAME
bun tools/runtime/lab.mjs prepare
bun tools/runtime/lab.mjs launch
bun tools/runtime/lab.mjs new-save "$save_name"
bun tools/runtime/lab.mjs close-tutorials
bun tools/runtime/tooltip-sweep.mjs "$build"
bun tools/runtime/harvest-sweep.mjs "$build"
bun tools/runtime/lab.mjs quit
bun tools/runtime/render-sweep.mjs "$build"
bun tools/runtime/render-sweep.mjs "$build" female
bun tools/runtime/creature-sweep.mjs "$build"
bun tools/runtime/lab.mjs quit
bun tools/runtime/publish-renders.mjs "$build"
bun tools/runtime/publish-creature-renders.mjs "$build"
dotnet run --project src/Bloodline -- catalog
```

The [instructions for the running game](.agents/skills/runtime-checks/SKILL.md) explain the scripts and how to check a single fact.

### Check the results

Look at these files in `artifacts/BUILD_ID` before you publish the data:

- `renders/check.json` and `renders/creatures/check.json` list problems with the pictures.
- `report.json` lists problems with the data. Its `unreachableItemInputs` are items that seem impossible to get. One example is a crop that you can only grow from its own seeds. Check whether the data is missing a way to get one of the ingredients or currencies. The list doesn't cover amounts, skill levels or places that players can't reach.
- `map.json` lists every package of the game and the system that it belongs to. Each system has the lists `openPlaced` and `openWindows`, with objects and windows that players can meet and the website doesn't mention yet. [`coverage/game-map.json`](coverage/game-map.json) assigns the packages to the systems.

### After a game update

1. Run `extract` and add the new build to [`releases.json`](releases.json). Set `build` to its ID and `previous_build` to the ID from before the update.
2. [Compare the new build with the previous one](#see-what-an-update-changed).
3. Run `catalog`. Then copy the pictures and counts that the update didn't affect:

   ```sh
   bun tools/runtime/carry-evidence.mjs "$previous_build" "$build"
   ```

   The command lists what it couldn't copy. If it lists levels, the [comment in the script](tools/runtime/carry-evidence.mjs) explains when to run it again with `--same-looks`.

4. [Run the scripts for pictures and counts](#run-the-game-for-pictures-and-counts). They skip what you already copied.
5. Check the [known issues](.agents/skills/game-issues/SKILL.md) again, and repeat the [checks of skills and gathering](.agents/skills/runtime-checks/SKILL.md#checks). Then run `catalog` again.
6. Run `bun tools/runtime/rule-sweep.mjs` and then `bun run rules:check "$build"`. They compare the rules on the website with the game.
7. [Check the results](#check-the-results) and [review the website](#review-real-data-locally).

### See what an update changed

```sh
dotnet run --project src/Bloodline -- compare "artifacts/$previous_build" "artifacts/$build"
```

`changedCitations` lists facts on the website that may be out of date, because the code of the game behind them changed or is gone. `changedCode` lists every function that differs.

To read a function, set `package` to the path of its Blueprint package and `function` to its name. The first command prints JSON, and the second prints lines that are easier to read. The second one needs Python and a finished `dotnet build`:

```sh
dotnet run --project src/Bloodline -- script "$package" "$function"
python3 tools/script-view.py "$package" "$function"
```

Leave out the function to list all functions of the package.

## Publish the website

Only the maintainer can publish. Coding agents have to ask first.

### Publish new data

GitHub builds the website from the data that [`published-data.json`](published-data.json) names. When the data changes, commit the code first and run `catalog` again. Set `site_data` to `"$PWD/artifacts/BUILD_ID/site"` and upload the data as a public GitHub release. Then commit the changed `published-data.json`:

```sh
bun scripts/published-data.mjs release "$site_data"
```

Keep the old releases, because older commits are built from them.

### Deploy

Commit or remove all your changes and push `main`. Sign in to the [GitHub CLI](https://cli.github.com/) and run this:

```sh
bun run --cwd site deploy:production
```

It starts the workflow [`deploy.yml`](.github/workflows/deploy.yml), waits for it and checks the live website.

To look at a build on a staging address first, build it from a commit without other changes:

```sh
BLOODLINE_SITE_DATA="$site_data" bun run --cwd site build
bun run --cwd site deploy:preview
```

If GitHub can't run the workflow, `bun run --cwd site deploy:production --direct` uploads this build from your computer. It still needs the releases on GitHub. The staging address, `--direct` and the commands below need `bunx wrangler login` in `site/` once.

The workflow needs the secret `CLOUDFLARE_API_TOKEN` and the variable `CLOUDFLARE_ACCOUNT_ID`. Both are in the GitHub environment `cloudflare`, which only `main` may use. The token may only edit the Worker `bloodline-compendium-site`.

The shorter address `bloodline.compendiums.org` has [its own Worker](site/src/redirect-worker.ts), which sends visitors to the website. Deploy it when its code or configuration changes:

```sh
bun run --cwd site deploy:redirect
```

### Go back to an older version

List the versions and choose one:

```sh
bun run --cwd site deploy:versions
bun run --cwd site deploy:rollback -- VERSION_ID --message "Reason for rollback"
```

After a rollback, you also have to update the release [`live-site`](https://github.com/glockyco/bloodline-compendium/releases/tag/live-site), because the next deployment starts from its files. Check out the commit that is now live in a new folder, and run this there:

```sh
bun install --frozen-lockfile
bun scripts/published-data.mjs install artifacts/published
BLOODLINE_SITE_DATA="$PWD/artifacts/published/site" bun run --cwd site build
tar -czf site.tar.gz -C site/.stage/production .
gh release upload live-site site.tar.gz --clobber
```
