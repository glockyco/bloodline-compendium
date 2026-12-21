import { it, expect } from 'vitest';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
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
		const guides = join(site, 'fixtures/renders/guides');
		await mkdir(guides, { recursive: true });
		const name = 'ui-' + 'a'.repeat(24);
		const index = join(guides, '../guide-interfaces.json');
		await writeFile(join(guides, name + '.webp'), replacement);
		const mobile = { name: 'ui-' + 'b'.repeat(24) };
		await writeFile(join(guides, mobile.name + '.webp'), replacement);
		await writeFile(index, JSON.stringify({ images: [{ name, mobile }] }));
		expect((await build()).files).toBe(files + 2);
		const selected = join(directory, 'renders/guides', name + '.webp');
		expect(await readFile(selected)).toEqual(replacement);
		const detail = join(directory, 'renders/guides', mobile.name + '.webp');
		expect(await readFile(detail)).toEqual(replacement);
		await writeFile(index, JSON.stringify({ images: [] }));
		expect((await build()).files).toBe(files);
		await expect(readFile(selected)).rejects.toMatchObject({ code: 'ENOENT' });
		await expect(readFile(detail)).rejects.toMatchObject({ code: 'ENOENT' });
		expect(await readFile(join(directory, 'renders/places', file))).toEqual(replacement);
		for (const [i, name] of shares.entries())
			expect((await readFile(join(directory, 'share', name))).equals(original[i])).toBe(true);
	} finally {
		await rm(site, { recursive: true, force: true });
	}
}, 20000);
