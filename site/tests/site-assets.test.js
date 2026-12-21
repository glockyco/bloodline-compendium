import { it, expect } from 'vitest';
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { writeSiteAssets } from '../../scripts/site-assets.mjs';

it('reuses content-named images before decoding while refreshing named scenes', async () => {
	// Stay below the site package so createRequire can resolve its pinned sharp.
	const site = await mkdtemp(join(process.cwd(), '.test-assets-'));
	try {
		await cp('fixtures', join(site, 'fixtures'), { recursive: true });
		await cp('brand', join(site, 'brand'), { recursive: true });
		const dataDirectory = join(site, 'fixtures/site-data');
		const build = () => writeSiteAssets({ site, dataDirectory, fixtures: true });
		const { directory, files } = await build();
		const shares = await readdir(join(directory, 'share'));
		const original = await Promise.all(shares.map((n) => readFile(join(directory, 'share', n))));
		// Unreadable sources would fail if a warm build still decoded them.
		for (const folder of ['icons', 'renders']) {
			const dir = join(dataDirectory, folder);
			for (const entry of await readdir(dir))
				if (/\.(png|webp)$/.test(entry)) await writeFile(join(dir, entry), 'invalid');
		}
		const places = join(site, 'fixtures/renders/places');
		const file = (await readdir(places)).find((n) => n.endsWith('.webp'));
		const replacement = await readFile(join(directory, 'brand/emblem-96.webp'));
		await writeFile(join(places, file), replacement);
		expect((await build()).files).toBe(files);
		expect(await readFile(join(directory, 'renders/places', file))).toEqual(replacement);
		for (const [i, name] of shares.entries())
			expect((await readFile(join(directory, 'share', name))).equals(original[i])).toBe(true);
	} finally {
		await rm(site, { recursive: true, force: true });
	}
}, 20000);
