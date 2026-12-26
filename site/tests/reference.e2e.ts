import { expect, test } from '@playwright/test';
import graph from '../fixtures/site-data/graph.json' with { type: 'json' };
test('filters items with counted facets, preserves URL state and sorts numeric values', async ({
	page
}) => {
	await page.goto('/items/');
	await expect(page.locator('.entity-name[href="/items/hollow-prism/"]')).toHaveCount(0);
	const categories = page.getByRole('complementary', { name: 'Item filters' });
	const weapons = categories.getByRole('checkbox', { name: /^Weapons\s/ });
	await weapons.check();
	await expect(page.locator('.entity-name')).toHaveText(['Lanternedge']);
	await expect(page).toHaveURL(/category=weapon/);
	await page.reload();
	// A list opened with a category starts with that group closed, so its own filters come into view.
	await expect(categories.locator('details', { hasText: 'Category' })).not.toHaveAttribute(
		'open',
		''
	);
	await categories.locator('summary', { hasText: 'Category' }).click();
	await expect(weapons).toBeChecked();
	await expect(page.locator('.entity-name')).toHaveText(['Lanternedge']);
	await weapons.uncheck();
	await page.getByRole('button', { name: 'Sells for', exact: true }).click();
	await expect(page.getByRole('columnheader', { name: 'Sells for' })).toHaveAttribute(
		'aria-sort',
		'descending'
	);
	await expect(page.locator('.entity-name')).toHaveText([
		'Mosswoven Coat',
		'Lanternedge',
		'Mistglass Blade',
		'Cinderpear'
	]);
	await page.getByRole('button', { name: 'Show 3 more without a known way to get them' }).click();
	await expect(page.locator('.entity-name', { hasText: 'Hollow Prism' })).toHaveText(
		'Hollow Prism'
	);
	await expect(page.locator('tr', { hasText: 'Hollow Prism' })).toContainText('No known source');
	await expect(page.locator('tbody [data-ui=slot] img').first()).toHaveAttribute(
		'src',
		/-48.webp$/
	);
	await page.getByRole('button', { name: 'Item', exact: true }).click();
	await page.getByRole('button', { name: 'Item', exact: true }).click();
	await expect(page.locator('.entity-name').first()).toContainText('Twin Lantern');
});

test('name filtering combines with facets and empty results can be cleared', async ({ page }) => {
	await page.goto('/items/');
	await page.waitForLoadState('networkidle');
	const categories = page.getByRole('complementary', { name: 'Item filters' });
	await categories.getByRole('checkbox', { name: /^Weapons\s/ }).check();
	const name = page.getByRole('searchbox', { name: 'Search by name' });
	await name.fill('Lantern');
	await name.press('Enter');
	await expect(page.locator('.entity-name')).toHaveText([
		'Lanternedge',
		'Twin Lantern',
		'Twin Lantern'
	]);
	await expect(page).toHaveURL(/name=Lantern/);
	await name.fill('No invented match');
	await name.press('Enter');
	await expect(page.locator('.entity-name')).toHaveCount(0);
	await expect(page.getByText('No items match these filters.', { exact: false })).toBeVisible();
	await page.getByRole('button', { name: 'Clear all', exact: true }).click();
	await expect(name).toHaveValue('');
	await expect(page.locator('.entity-name')).toHaveCount(4);
	await expect(page).toHaveURL('/items/');
});

test('combines filters, restores them from a shared URL and adds stat columns', async ({
	page
}) => {
	await page.goto('/items/?category=weapon&category=food&weaponType=Sword');
	const facets = page.getByRole('complementary', { name: 'Item filters' });
	const category = facets
		.locator('details')
		.filter({ has: page.locator('summary', { hasText: 'Category' }) });
	// The static page starts unfiltered. Wait for the shared URL to select a category and close its group.
	await expect(page.getByRole('button', { name: 'Weapons Remove Category filter' })).toBeVisible();
	await expect(category).toHaveJSProperty('open', false);
	await category.locator('summary').click();
	await expect(facets.getByRole('checkbox', { name: /^Weapons\s/ })).toBeChecked();
	await expect(facets.getByRole('checkbox', { name: /^Food\s/ })).toBeChecked();
	await expect(facets.getByRole('checkbox', { name: /^Sword\s/ })).toBeChecked();
	await expect(page.locator('.entity-name')).toHaveText(['Lanternedge']);
	// A list opened from a filtered address shows each row with its own icon.
	await expect(page.locator('tbody [data-ui=slot] img')).toHaveAttribute(
		'src',
		'/icons/lanternedge-48.webp'
	);
	await facets.getByRole('checkbox', { name: /^Sword\s/ }).uncheck();
	await expect(page.locator('.entity-name')).toHaveText(['Cinderpear', 'Lanternedge']);
	await page.reload();
	await expect(page.locator('.entity-name')).toHaveText(['Cinderpear', 'Lanternedge']);
	await page.goto('/items/');
	await facets.locator('summary', { hasText: 'Stats' }).click();
	await facets.getByRole('combobox', { name: 'Add a stat filter' }).selectOption('armor');
	await expect(page.getByRole('columnheader', { name: 'Armor' })).toHaveAttribute(
		'aria-sort',
		'descending'
	);
	await expect(page.locator('.entity-name')).toHaveText(['Mosswoven Coat']);
	await expect(page).toHaveURL(/stat=armor/);
});

test('name search finds items without a known way to get them', async ({ page }) => {
	await page.goto('/items/?name=prism');
	await expect(page.locator('.entity-name')).toHaveText(['Hollow Prism']);
	await expect(page.locator('tr', { hasText: 'Hollow Prism' })).toContainText('No known source');
});

test('an item link covers its icon and name, not the rest of its cell', async ({ page }) => {
	await page.goto('/items/');
	const link = page.locator('.entity-name', { hasText: 'Lanternedge' });
	const linkBox = (await link.boundingBox())!;
	const cellBox = (await page.locator('td', { has: link }).boundingBox())!;
	expect(linkBox.width).toBeLessThan(cellBox.width - 40);
	await page.mouse.move(cellBox.x + cellBox.width - 10, cellBox.y + cellBox.height / 2);
	await page.waitForTimeout(400);
	await expect(page.locator('#entity-preview')).toHaveCount(0);
	await page.mouse.move(linkBox.x + linkBox.width / 2, linkBox.y + linkBox.height / 2);
	await expect(page.locator('#entity-preview')).toContainText('Lanternedge');
	await expect(page.locator('#entity-preview')).not.toContainText(/Attack Speed/i);
});

test('phone filters open as a keyboard-accessible sheet and apply without navigation', async ({
	page
}) => {
	await page.setViewportSize({ width: 390, height: 900 });
	await page.goto('/items/');
	await page.waitForLoadState('networkidle');
	const open = page.getByRole('button', { name: 'Filters', exact: true });
	await open.focus();
	await page.keyboard.press('Enter');
	const dialog = page.getByRole('dialog', { name: 'Filters' });
	await expect(dialog).toBeVisible();
	const weapon = dialog.getByRole('checkbox', { name: /^Weapons\s/ });
	await weapon.focus();
	await page.keyboard.press('Space');
	await expect(weapon).toBeChecked();
	await dialog.getByRole('button', { name: 'Show 1 item', exact: true }).click();
	await expect(dialog).not.toBeVisible();
	await expect(page.locator('.entity-name')).toHaveText(['Lanternedge']);
	await expect(page).toHaveURL(/category=weapon/);
});
test('answers acquisition first and exposes facts, quantities and uncertainty', async ({
	page
}) => {
	await page.goto('/items/lanternedge/');
	// The ways to get the item lead the sources, without a summary that repeats them.
	await expect(page.getByRole('heading', { name: 'How to Get It', exact: true })).toHaveCount(0);
	const order = await page
		.locator('.item-relations section')
		.evaluateAll((sections) => sections.map((section) => section.getAttribute('aria-labelledby')));
	expect(order.slice(0, 2)).toEqual(['recipes', 'source-shop']);
	if (order.includes('used-for'))
		expect(order.indexOf('used-for')).toBeGreaterThan(order.lastIndexOf('source-shop'));
	const card = page.getByRole('complementary', { name: 'Game card' });
	await expect(card).toContainText('Damage: 12');
	// The card's first stat line is the one the game prints large, here the weapon's attack speed.
	await expect(card.getByText('Average', { exact: true })).toBeVisible();
	// The facts the game's tooltip does not print open the main column as Details, not under the card.
	const details = page.getByRole('region', { name: 'Details' });
	await expect(details).not.toContainText(/Attack Speed/i);
	await expect(details).toContainText(/Magazine Size\s*Unknown/);
	await expect(card).not.toContainText('Magazine Size');
	const delivery = page.locator('section').filter({
		has: page.getByRole('heading', { name: 'Delivered by Settlements' })
	});
	await expect(delivery.locator('header .line')).toHaveText(
		'Completed buildings in your settlement add resources every game week. Collect them under Resources Ready in the settlement overview.'
	);
	for (const summary of await page.locator('.item-relations details > summary').all())
		await summary.click();
	for (const text of [
		'Glass Reach',
		'63',
		'Cinderpear',
		'1 to 2',
		'50.8% to 86.6%',
		'Chance per Container',
		'Makes',
		'Silverglass shard',
		'Requires a lit forge',
		'Location unknown'
	])
		await expect(page.locator('article')).toContainText(text);
	await expect(card.locator('img[src^="/icons/"]')).toHaveAttribute('src', /-160.webp$/);
	await expect(page.locator('article')).not.toContainText('Selection weight');
	await page.goto('/items/mosswoven-coat/');
	await expect(page.locator('.source-group')).toContainText('20%');
	await expect(page.locator('.source-group')).toContainText('in 1 place');
	await page.goto('/items/cinderpear/');
	// A merchant that takes the item as payment is listed apart from the recipes that use it.
	await expect(page.getByRole('table', { name: 'Used for' })).not.toContainText('Orris');
	const shop = page.getByRole('table', { name: 'Orris the Collector' });
	await expect(shop.getByRole('columnheader').last()).toContainText('Cinderpear');
	await expect(shop.getByRole('rowheader')).toHaveText('Orris the Collector');
	await expect(shop.getByRole('row').last()).toContainText(/Lanternedge\s*3/);
	const unknown = page.locator('.source-group').getByRole('button', { name: 'Unknown' });
	await expect(page.getByRole('tooltip')).toBeHidden();
	await unknown.focus();
	await expect(page.getByRole('tooltip')).toHaveText('How often the orchard yields it is unknown.');
	await page.goto('/items/hollow-prism/');
	await expect(page.getByText('No known source.')).toBeVisible();
});

test('keeps gameplay together before console help on item pages', async ({ page }) => {
	for (const width of [1440, 390]) {
		await page.setViewportSize({ width, height: 844 });
		await page.goto('/items/cinderpear/');
		const headings = page.locator('.item-relations h2');
		await expect(headings).toHaveText([/^Gathered/, /^Used For/, /^Buys/, 'Console Command']);
		const command = page.getByRole('region', { name: 'Console Command' });
		await expect(command.getByRole('button', { name: 'Copy' })).toBeHidden();
		await command.locator('summary').click();
		await expect(command.getByRole('button', { name: 'Copy' })).toBeVisible();
		await expect(command.locator('code').first()).toHaveText('AddItem Cinderpear');
		await page.goto('/items/hollow-prism/');
		await expect(headings.first()).toHaveText('Console Command');
		await expect(headings.nth(1)).toHaveAttribute('id', 'only-in-game-files');
		await expect(command).toContainText('cannot give this item');
	}
});

test('keeps unconfirmed sources at the end without advertising a way to get the item', async ({
	page
}) => {
	for (const width of [1280, 390]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/items/hollow-prism/');
		await expect(page.locator('.answer')).toContainText('No known source.');
		await expect(page.locator('.answer')).not.toContainText('The Silent Curator');
		await expect(page.locator('.answer')).not.toContainText('Unplaced prism');
		await expect(page.locator('#source-dialogue, #source-pickup')).toHaveCount(0);
		await expect(page.locator('.item-relations > section').last()).toHaveAttribute(
			'aria-labelledby',
			'only-in-game-files'
		);
		const files = page.getByRole('table', { name: 'Only in the Game Files' });
		await expect(files.getByRole('columnheader')).toHaveText(['Interaction']);
		// Each way keeps its place and says beside it why it is not a way in the world.
		const dialogue = files.getByRole('row').filter({ hasText: 'The Silent Curator' });
		await expect(dialogue).toContainText('Glass Reach');
		await expect(dialogue).toContainText('This dialogue is marked unused in the game files.');
		await expect(files.getByRole('row').filter({ hasText: 'Unplaced prism' })).toContainText(
			'No placed instance was found for this pickup.'
		);
		await expect(page.locator('meta[name="description"]')).toHaveAttribute(
			'content',
			/No known source\./
		);
		await expect(page.locator('meta[name="description"]')).not.toHaveAttribute(
			'content',
			/Silent Curator|Unplaced prism|Picked up/
		);
	}
	await page.goto('/items/?name=prism');
	await page.waitForLoadState('networkidle');
	await page.locator('.entity-name', { hasText: 'Hollow Prism' }).focus();
	const preview = page.locator('#entity-preview');
	await expect(preview).toContainText('No known source.');
	await expect(preview).not.toContainText('The Silent Curator');
	await expect(preview).not.toContainText('Unplaced prism');
	await page.keyboard.press('Escape');
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	await page.getByRole('combobox', { name: 'Search the compendium' }).fill('Hollow');
	const result = page
		.getByRole('listbox', { name: 'Search results' })
		.getByRole('option', { name: /Hollow Prism/ });
	await expect(result).toBeVisible();
	await expect(result).not.toContainText('The Silent Curator');
	await expect(result).not.toContainText('Unplaced prism');
});

test('names Picked Up rows by their place, with spawn-point chances, and never as containers', async ({
	page
}) => {
	for (const width of [1280, 390]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/items/lanternedge/');
		const pickups = page.locator('section[aria-labelledby="source-pickup"]');
		const table = pickups.getByRole('table');
		await expect(table.getByRole('columnheader')).toHaveText([
			'Location',
			'Chance per Spawn Point'
		]);
		const rows = table.locator('tbody tr');
		await expect(rows).toHaveCount(2);
		await expect(rows.filter({ hasText: 'Glass Reach' })).toHaveCount(2);
		await expect(rows.filter({ hasText: '25%' })).toHaveCount(1);
		await expect(pickups).not.toContainText('Stargazer loose loot');
		await expect(pickups).not.toContainText('Loose items lying on the ground');
		await expect(page.locator('section[aria-labelledby="source-containerLoot"]')).not.toContainText(
			'Stargazer loose loot'
		);
	}
});

test('separates container spawns from loot chances on desktop and labelled phone cards', async ({
	page
}) => {
	for (const width of [1280, 390]) {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/items/lanternedge/');
		const containers = page.locator('section[aria-labelledby="source-containerLoot"]');
		const table = containers.getByRole('table');
		await expect(table.getByRole('columnheader', { includeHidden: true })).toHaveText([
			'Container',
			'Quantity',
			'Spawns',
			'Chance per Container'
		]);
		const row = table.locator('.source-row').filter({ hasText: 'Stargazer cache' });
		// The cell shows the percent. Its hint, hidden until hover, focus or tap, reads the chance as 1 in N.
		await expect(row.locator('.spawn-value')).toHaveText('25% to 100%', { useInnerText: true });
		await expect(
			row.locator('.spawn-value').getByRole('tooltip', { includeHidden: true })
		).toHaveText('about 1 in 4 to always');
		await expect(row.locator('.context-value')).toHaveText('50.8% to 86.6%', {
			useInnerText: true
		});
		if (width === 390) {
			await expect(table).toHaveClass(/stacked/);
			await expect(row.locator('.spawn-value')).toBeVisible();
			expect(
				await row
					.locator('.spawn-value')
					.evaluate((cell) => getComputedStyle(cell, '::before').content)
			).toBe('"Spawns"');
			expect(
				await row
					.locator('.context-value')
					.evaluate((cell) => getComputedStyle(cell, '::before').content)
			).toBe('"Chance per Container"');
		}
	}
	await page.goto('/items/mosswoven-coat/');
	await expect(page.getByRole('columnheader', { name: 'Spawns', exact: true })).toHaveCount(0);
});
test('previews an item link on keyboard focus and hover', async ({ page }) => {
	await page.goto('/items/lanternedge/');
	// Previews listen from hydration on, so a focus before the scripts run would show nothing.
	await page.waitForLoadState('networkidle');
	const ingredient = page.locator('.recipe').getByRole('link', { name: 'Cinderpear' });
	await ingredient.focus();
	const preview = page.locator('#entity-preview');
	await expect(preview).toContainText('Cinderpear');
	await expect(ingredient).toHaveAttribute('aria-describedby', 'entity-preview');
	await page.keyboard.press('Escape');
	await expect(preview).toBeHidden();
	await ingredient.hover();
	await expect(preview).toContainText('Cinderpear');
	// Following a link leaves no tooltip behind on the next page.
	await ingredient.click();
	await expect(page).toHaveURL('/items/cinderpear/');
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Cinderpear');
	await page.waitForTimeout(400);
	await expect(preview).toHaveCount(0);
});

for (const width of [1440, 390]) {
	test(`a one-row source table does not clip its hint at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/items/cinderpear/');
		await page.waitForLoadState('networkidle');
		const table = page.getByRole('table', { name: 'Gathered' });
		await table.getByRole('button', { name: 'Unknown' }).hover();
		const hint = page.getByRole('tooltip');
		await expect(hint).toHaveText('How often the orchard yields it is unknown.');
		await expect(hint).toBeVisible();
		const tableBox = (await table.boundingBox())!;
		const hintBox = (await hint.boundingBox())!;
		expect(
			hintBox.y < tableBox.y || hintBox.y + hintBox.height > tableBox.y + tableBox.height
		).toBe(true);
		expect(
			await hint.evaluate((element) => {
				const { top, bottom, left, right } = element.getBoundingClientRect();
				return [top + 2, bottom - 2].every((y) =>
					element.contains(document.elementFromPoint((left + right) / 2, y))
				);
			})
		).toBe(true);
		await page.keyboard.press('Escape');
		await expect(hint).toBeHidden();
	});
}

test('a drop preview opens beside the link text and leaves the sell price on the item page', async ({
	page
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/creatures/bramble-sentinel/');
	await page.waitForLoadState('networkidle');
	const drops = page.getByRole('region', { name: /^Drops/ });
	const link = drops.getByRole('link', { name: 'Mosswoven Coat' });
	const name = link.getByText('Mosswoven Coat', { exact: true });
	await name.hover();
	const preview = page.locator('#entity-preview');
	await expect(preview).toBeVisible();
	await expect(preview).toContainText('Mosswoven Coat');
	await expect(preview).not.toContainText('Sells for');
	const text = (await name.boundingBox())!;
	const panel = (await preview.boundingBox())!;
	const gap = panel.x - (text.x + text.width);
	expect(gap).toBeGreaterThanOrEqual(0);
	expect(gap).toBeLessThan(16);
	await link.click();
	await expect(page.getByRole('region', { name: 'Details' })).toContainText('Sells for');
});

test('a first tap previews an item link and a second tap follows it', async ({
	browser,
	baseURL
}) => {
	const context = await browser.newContext({
		baseURL,
		hasTouch: true,
		isMobile: true,
		viewport: { width: 390, height: 844 }
	});
	try {
		const page = await context.newPage();
		await page.goto('/items/lanternedge/');
		await page.waitForLoadState('networkidle');
		const ingredient = page.locator('.recipe').getByRole('link', { name: 'Cinderpear' });
		await ingredient.tap();
		await expect(page.locator('#entity-preview')).toContainText('Cinderpear');
		await expect(page).toHaveURL('/items/lanternedge/');
		await ingredient.tap();
		await expect(page).toHaveURL('/items/cinderpear/');
	} finally {
		await context.close();
	}
});
test('a preview docked at the top of a phone screen is not hidden under the header', async ({
	browser,
	baseURL
}) => {
	const context = await browser.newContext({
		baseURL,
		hasTouch: true,
		isMobile: true,
		viewport: { width: 390, height: 844 }
	});
	try {
		const page = await context.newPage();
		await page.goto('/items/lanternedge/');
		await page.waitForLoadState('networkidle');
		const ingredient = page.locator('.recipe').getByRole('link', { name: 'Cinderpear' });
		// A link in the lower half of the screen docks its preview at the top, where the sticky header sits.
		await ingredient.evaluate((link) => window.scrollBy(0, link.getBoundingClientRect().top - 700));
		expect((await ingredient.boundingBox())!.y).toBeGreaterThan(422);
		await ingredient.tap();
		const preview = page.locator('#entity-preview');
		await expect(preview).toContainText('Cinderpear');
		const covered = await preview.evaluate((panel) => {
			const box = panel.getBoundingClientRect();
			// The preview ignores the pointer, so hit-testing needs it to take part for this one check.
			panel.style.pointerEvents = 'auto';
			return !panel.contains(document.elementFromPoint(box.left + box.width / 2, box.top + 8));
		});
		expect(covered).toBe(false);
	} finally {
		await context.close();
	}
});
test('finds items by word prefix from the shared search', async ({ page }) => {
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	const search = page.getByRole('combobox', { name: 'Search the compendium' });
	await search.fill('Lanter');
	await expect(
		page
			.getByRole('listbox', { name: 'Search results' })
			.getByRole('option', { name: /Lanternedge/ })
			.first()
	).toBeVisible();
});
test('leads a type word from the shared search to the filtered item list', async ({ page }) => {
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	await page.getByRole('combobox', { name: 'Search the compendium' }).fill('swords');
	await page
		.getByRole('listbox', { name: 'Search results' })
		.getByRole('option', { name: /Weapons: Sword/ })
		.first()
		.click();
	await expect(page).toHaveURL('/items/?category=weapon&weaponType=Sword');
	await expect(page.locator('.entity-name')).toHaveText(['Lanternedge']);
});
test('release labels, provenance and static 404', async ({ page, request }) => {
	for (const route of ['/', '/items/', '/items/lanternedge/', '/known-issues/', '/missing/page']) {
		await page.goto(route);
		await expect(page.locator('footer').getByText('Invented Fixture Release')).toBeVisible();
		await expect(page.locator('footer').getByRole('link', { name: 'Patch Notes' })).toHaveAttribute(
			'href',
			'https://example.com/invented-bloodline-patch'
		);
		await expect(page.locator('footer time').first()).toHaveAttribute('datetime', '2026-10-01');
		await expect(page.locator('footer time').last()).toHaveAttribute('datetime', '2026-10-02');
	}
	await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
	// The missing page loads the site's styles and scripts at a nested address too.
	expect(
		await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)
	).not.toBe('rgba(0, 0, 0, 0)');
	await expect(page.getByRole('combobox', { name: 'Search the compendium' })).toBeVisible();
	const missing = await request.get('/missing/page');
	expect(missing.status()).toBe(404);
	expect((await request.get('/coverage/')).status()).toBe(404);
	const info = await (await request.get('/build-info.json')).json();
	expect(Object.keys(info).sort()).toEqual(['appId', 'buildId', 'commit', 'depots', 'dirty']);
	expect(info.buildId).toBe(90000001);
});
test('a missing address offers the pages its words match', async ({ page }) => {
	await page.goto('/items/lanternedge-blade/');
	const matches = page.getByRole('region', { name: 'Possible Matches' });
	await expect(matches.getByRole('link').first()).toContainText('Lanternedge');
	await expect(page.getByRole('main').getByRole('link', { name: 'Items' })).toBeVisible();
});

test('reference layouts stay readable on desktop and phone', async ({ page }, testInfo) => {
	for (const [name, width] of [
		['desktop', 1280],
		['phone', 390]
	] as const) {
		await page.setViewportSize({ width, height: 900 });
		for (const [label, route] of [
			['list', '/items/'],
			['item', '/items/lanternedge/'],
			['issues', '/known-issues/']
		]) {
			await page.goto(route);
			expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
				true
			);
			await page.screenshot({
				path: testInfo.outputPath(label + '-' + name + '.png'),
				fullPage: true
			});
		}
	}
});

test('renders rows past the preview only when asked', async ({ page }) => {
	await page.goto('/items/lanternedge/');
	const shops = page.locator('.source-group').filter({
		has: page.getByRole('heading', { name: /^Sold by/ })
	});
	await expect(shops.locator('.source-row')).toHaveCount(8);
	const toggle = shops.getByRole('button', { name: /^Show 5 More/ });
	await expect(toggle).toHaveAttribute('aria-expanded', 'false');
	await toggle.click();
	await expect(shops.locator('.source-row')).toHaveCount(13);
	await shops.getByRole('button', { name: /^Show Fewer/ }).click();
	await expect(shops.locator('.source-row')).toHaveCount(8);
});
test('source disclosures work without JavaScript', async ({ browser, baseURL }) => {
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	try {
		const page = await context.newPage();
		await page.goto('/items/lanternedge/');
		const shops = page.locator('.source-group').filter({
			has: page.getByRole('heading', { name: /^Sold by/ })
		});
		const rows = shops.locator('.source-row');
		const total = await rows.count();
		expect(total).toBeGreaterThan(10);
		await expect(shops.locator('.source-row:visible')).toHaveCount(8);
		await shops.locator('.more-entries > summary').click();
		await expect(shops.locator('.source-row:visible')).toHaveCount(total);
		await shops.locator('.more-entries > summary').click();
		await expect(shops.locator('.source-row:visible')).toHaveCount(8);
	} finally {
		await context.close();
	}
});

test('each public page has production identity, social metadata and generated browser icons', async ({
	page,
	request
}) => {
	const origin = 'https://the-bloodline.compendiums.org';
	const routes = [
		'/',
		'/items/',
		'/people/',
		'/people/etta-vale/',
		'/people/iris-reed/',
		'/quests/',
		'/quests/a-lost-bell/',
		'/quests/a-sealed-letter/',
		'/items/lanternedge/',
		'/items/hollow-prism/',
		'/known-issues/',
		'/about/'
	];
	for (const route of routes) {
		await page.goto(route + '?review=1');
		const title = await page.title();
		const description = await page.locator('meta[name="description"]').getAttribute('content');
		expect(description?.length).toBeGreaterThan(10);
		await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', origin + route);
		for (const prefix of ['og', 'twitter']) {
			const attribute = prefix === 'og' ? 'property' : 'name';
			await expect(page.locator(`meta[${attribute}="${prefix}:title"]`)).toHaveAttribute(
				'content',
				title
			);
			await expect(page.locator(`meta[${attribute}="${prefix}:description"]`)).toHaveAttribute(
				'content',
				description!
			);
			// An item with a render shares that render, and pages without one share the emblem banner.
			await expect(page.locator(`meta[${attribute}="${prefix}:image"]`)).toHaveAttribute(
				'content',
				origin +
					(route === '/items/lanternedge/'
						? '/share/render-e63ab07e5b00300d6a000df2f6d7102b180c78adda508a04e3cf068b0f8dc64f.png'
						: '/og-default.png')
			);
		}
	}
	await page.goto('/items/lanternedge/');
	await expect(page.locator('meta[name="description"]')).toHaveAttribute(
		'content',
		/Lanternedge.*The Bloodline/
	);
	await page.goto('/items/hollow-prism/');
	await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /Hollow Prism/);
	for (const icon of [
		'brand/emblem-48.webp',
		'brand/emblem-96.webp',
		'favicon-16x16.png',
		'favicon-32x32.png',
		'favicon-192x192.png',
		'favicon-512x512.png',
		'apple-touch-icon.png',
		'og-default.png',
		'share/lanternedge.png',
		'share/render-e63ab07e5b00300d6a000df2f6d7102b180c78adda508a04e3cf068b0f8dc64f.png',
		'renders/e63ab07e5b00300d6a000df2f6d7102b180c78adda508a04e3cf068b0f8dc64f-320.webp'
	]) {
		const response = await request.get('/' + icon);
		expect(response.status()).toBe(200);
		expect(response.headers()['content-type']).toContain(
			icon.endsWith('.webp') ? 'image/webp' : 'image/png'
		);
	}
	const sitemap = await (await request.get('/sitemap.xml')).text();
	const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
	expect(locations.sort()).toEqual(
		[
			'/',
			'/items/',
			'/known-issues/',
			'/items/cinderpear/',
			'/about/',
			'/planner/',
			'/items/hollow-prism/',
			'/items/lanternedge/',
			'/items/mistglass-blade/',
			'/items/mosswoven-coat/',
			'/items/twin-lantern/',
			'/disciplines/',
			'/disciplines/emberlore/',
			'/disciplines/songcraft/',
			'/skills/',
			'/skills/cinder-flick/',
			'/skills/forgotten-spark/',
			'/skills/lanternedge-flare/',
			'/skills/lost-chant/',
			'/skills/moss-ward/',
			'/professions/',
			'/professions/starsmithing/',
			'/resources/',
			'/resources/ember-orchard/',
			'/creatures/',
			'/creatures/bramble-sentinel/',
			'/places/',
			'/places/ashford/',
			'/people/',
			'/people/etta-vale/',
			'/people/iris-reed/',
			'/quests/',
			'/quests/a-lost-bell/',
			'/quests/a-sealed-letter/',
			'/places/glass-reach/',
			'/mechanics/',
			'/mechanics/discipline-levels/',
			'/mechanics/skill-points/',
			'/mechanics/proficiency-points/'
		]
			.map((route) => origin + route)
			.sort()
	);
	expect(await (await request.get('/robots.txt')).text()).toContain(
		'Sitemap: ' + origin + '/sitemap.xml'
	);
});

test('renders typed references and every relation without JavaScript', async ({
	browser,
	baseURL,
	request
}) => {
	const kinds = await (await request.get('/kinds.json')).json();
	const itemKind = kinds.find((kind: { kind: string }) => kind.kind === 'item');
	const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
	try {
		const page = await context.newPage();
		for (const document of graph.entities.filter(
			(entry: { entity: { kind: string } }) => entry.entity.kind === 'item'
		)) {
			await page.goto(`/${itemKind.route}/${document.entity.slug}/`);
			for (const relation of document.relations)
				await expect(
					page.locator(
						`[data-relation-id~="${relation.id}"][data-relation-direction="${relation.direction}"]`
					)
				).toHaveCount(1);
		}
		await page.goto('/items/lanternedge/');
		const source = page.locator('#source-shop-1');
		await expect(source).toContainText('Mira at the Glass Market');
		await expect(source.locator('a')).toHaveCount(0);
		// Merchants sharing a place stand under one heading for it.
		await expect(
			page
				.locator('.source-group', { has: page.locator('#source-shop') })
				.locator('th[scope="colgroup"]')
				.first()
		).toContainText('Glass Reach');
		await expect(source).toContainText('Stock refresh conditions are unknown.');
		await expect(page.locator('article')).toHaveAttribute(
			'data-pagefind-filter',
			`kind:${itemKind.searchFilter}`
		);
		const structured = await page.locator('script[type="application/ld+json"]').allTextContents();
		expect(structured.map((value) => JSON.parse(value))).toContainEqual(
			expect.objectContaining({
				'@type': itemKind.structuredDataType,
				identifier: '/Invented/Items/Lanternedge'
			})
		);
		const sitemap = await (await request.get('/sitemap.xml')).text();
		for (const document of graph.entities.filter(
			(entry: { entity: { kind: string } }) => entry.entity.kind === 'item'
		))
			expect(sitemap).toContain(`/${itemKind.route}/${document.entity.slug}/`);
	} finally {
		await context.close();
	}
});

test('Pagefind searches with the registry kind filter', async ({ page, request }) => {
	const kinds = await (await request.get('/kinds.json')).json();
	const label = kinds.find((kind: { kind: string }) => kind.kind === 'item').searchFilter;
	await page.goto('/');
	const count = await page.evaluate(async (label) => {
		const path = '/pagefind/pagefind.js';
		// Pagefind is generated at build time and exists only in the served browser bundle.
		const pagefind = await import(/* @vite-ignore */ path);
		const result = await pagefind.search('Lanter', { filters: { kind: label } });
		return result.results.length;
	}, label);
	expect(count).toBeGreaterThan(0);
});

test('shows an item render above Details and switches the body where it has two', async ({
	page
}) => {
	await page.goto('/items/mosswoven-coat/');
	const figure = page.locator('figure.item-model');
	const render = figure.locator('img');
	await expect(render).toHaveAttribute('alt', 'Mosswoven Coat on the male body');
	const renderBox = await figure.boundingBox();
	const detailsBox = await page
		.getByRole('heading', { name: 'Details', exact: true })
		.boundingBox();
	expect(renderBox!.y + renderBox!.height).toBeLessThanOrEqual(detailsBox!.y);
	const male = await render.getAttribute('src');
	await figure.getByRole('button', { name: 'Female' }).click();
	await expect(render).toHaveAttribute('alt', 'Mosswoven Coat on the female body');
	await expect(figure.getByRole('button', { name: 'Female' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	expect(await render.getAttribute('src')).not.toBe(male);
	// An item with one render shows no body choice, and its shared link previews that render.
	await page.goto('/items/lanternedge/');
	await expect(page.locator('figure.item-model img')).toHaveAttribute('alt', 'Lanternedge');
	await expect(page.getByRole('group', { name: 'Body' })).toHaveCount(0);
	await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
		'content',
		/\/share\/render-e63ab07e[0-9a-f]+\.png$/
	);
	await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
		'content',
		'summary_large_image'
	);
	// An item without a render keeps its icon as the preview.
	await page.goto('/items/cinderpear/');
	await expect(page.locator('figure.item-model')).toHaveCount(0);
	await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary');
});

test('compares a weapon part with the others its reader can make', async ({ page }) => {
	await page.goto('/items/mistglass-blade/');
	await expect(page.locator('main')).toContainText('One Handed Sword, together with a guard');
	const table = page.getByRole('table', { name: 'Other blades' });
	await expect(table).toContainText('Same or Better in Both');
	await expect(table).toContainText('Plain Blade');
	await expect(table).not.toContainText('Broad Blade');
	const level = page.getByLabel('Your Weaponsmithing level');
	await level.fill('12');
	await expect(table).toContainText('More Damage, Slower');
	await expect(table).toContainText('Broad Blade');
});

test('notes a known issue on the affected item and explains it on a linked, searchable page', async ({
	page
}) => {
	await page.goto('/items/mosswoven-coat/');
	const note = page.getByRole('region', { name: 'Bugs 1', exact: true });
	await expect(note.getByRole('heading', { name: 'Bugs 1' })).toBeVisible();
	await expect(note.locator('ul.surface > li')).toHaveCount(1);
	await expect(note.locator('li > span')).toHaveText([
		'Wearing the Mosswoven Coat adds no armor, although the tooltip shows ARMOR: 8.',
		'Workaround: Wear another coat.'
	]);
	await expect(note.locator('li > small')).toHaveText(['Read about this issue']);
	const card = page.getByRole('complementary', { name: 'Game card' });
	await expect(card.locator('#bugs')).toHaveCount(0);
	await expect(page.locator('article section').last()).toHaveAttribute('aria-labelledby', 'bugs');
	await expect(card).toContainText('ARMOR: 0');
	await expect(card).not.toContainText("The game's tooltip shows");
	await expect(note.getByRole('link', { name: 'Read about this issue' })).toHaveAttribute(
		'href',
		'/known-issues/#invented-coat-armor'
	);
	await note.getByRole('link', { name: 'Read about this issue' }).click();
	await expect(page).toHaveURL(/\/known-issues\/#invented-coat-armor$/);
	const entry = page.locator('#invented-coat-armor');
	await expect(entry).toBeInViewport();
	await expect(
		entry.locator('.affected-list').getByRole('link', { name: 'Mosswoven Coat' })
	).toHaveAttribute('href', '/items/mosswoven-coat/');
	const steps = entry.getByRole('list').filter({
		hasText: 'Armor on the character sheet does not change.'
	});
	await expect(steps).toBeHidden();
	await entry.getByText('Steps to Reproduce').click();
	const step = steps.getByRole('listitem');
	await expect(step).toHaveCount(1);
	await expect(step).toContainText('Equip the Mosswoven Coat.');
	await expect(step.getByText('Armor on the character sheet does not change.')).toHaveCSS(
		'display',
		'block'
	);
	await expect(entry.getByText('Confirmed on')).toBeHidden();
	await entry.getByText('For Developers').click();
	await expect(entry.getByText('Confirmed on')).toBeVisible();
	// An issue nobody has reported says nothing about reporting.
	await expect(entry).not.toContainText('Report');
	await page.goto('/known-issues/');
	await page.getByRole('navigation', { name: 'On This Page' }).getByRole('link').first().click();
	await expect(page).toHaveURL(/\/known-issues\/#invented-coat-armor$/);
	await page.goto('/about/');
	for (const region of ['main', 'footer'])
		await expect(page.locator(region).getByRole('link', { name: 'Known Issues' })).toHaveAttribute(
			'href',
			'/known-issues/'
		);
	const urls = await page.evaluate(async () => {
		const path = '/pagefind/pagefind.js';
		// Pagefind is generated at build time and exists only in the served browser bundle.
		const pagefind = await import(/* @vite-ignore */ path);
		const result = await pagefind.search('Mosswoven');
		return Promise.all(
			result.results.map(
				async (found: { data: () => Promise<{ url: string }> }) => (await found.data()).url
			)
		);
	});
	expect(urls).toContain('/known-issues/');
});

test('condition prose links its entity without repeating the name or threshold', async ({
	page
}) => {
	await page.goto('/design/');
	const condition = page.locator('#condition-fixture li');
	const name = await condition.getByRole('link').innerText();
	const text = await condition.innerText();
	expect(text.split(name)).toHaveLength(2);
	expect(text.match(/13/g)).toHaveLength(1);
});

test('a creature page reads its figures and defences at one level, then its attacks and behaviour', async ({
	page
}) => {
	await page.goto('/creatures/bramble-sentinel/');
	await expect(page.locator('article h2')).toHaveText([
		/^Attacks/,
		'Behaviour',
		/^Counts For/,
		/^Drops/,
		/^Where to Find It/
	]);
	const hero = page.getByRole('region', { name: 'Bramble sentinel at a Glance' });
	// At character level 1 the likeliest draw lands on the lowest level, 3.
	await expect(hero.getByRole('spinbutton', { name: 'Creature level' })).toHaveValue('3');
	await expect(hero.getByText('125', { exact: true })).toBeVisible();
	await hero.getByRole('button', { name: 'Next Creature Level' }).click();
	await expect(hero.getByText('130', { exact: true })).toBeVisible();
	const attacks = page.getByRole('table', { name: 'Attacks of Bramble sentinel' });
	await expect(attacks.locator('tbody tr').first()).toContainText('25.38 at level 4');
	await expect(attacks).toContainText('Thorn Lash');
	await expect(attacks.getByRole('link', { name: 'Mosswoven Coat' })).toBeVisible();
	// Every defence stands once in the hero, with the moves and disciplines it names linked where they have pages.
	await expect(hero.getByRole('link', { name: 'Cinder Flick' })).toBeVisible();
	await expect(hero).toContainText('Pyromancy');
	await expect(hero.getByRole('link', { name: 'Emberlore' })).toHaveAttribute(
		'href',
		'/disciplines/emberlore/'
	);
	const drops = page.getByRole('region', { name: /^Drops/ });
	await drops.getByText('In 1 of its places', { exact: true }).click();
	await expect(drops.getByRole('link', { name: 'Glass Reach' })).toHaveAttribute(
		'href',
		'/places/glass-reach/'
	);
	const behaviour = page.locator('section[aria-labelledby="behaviour"]');
	// A defence of its own heads Behaviour as a short line.
	await expect(behaviour).toContainText('Has bark plates on its arms.');
	await expect(behaviour).toContainText('Notices you within 25\u00a0m if it can see you.');
	// It climbs no ledge and kicks objects, which a player would not assume, and nothing says it never runs away.
	await expect(behaviour).toContainText('Does not climb after you.');
	await expect(behaviour).toContainText('Can kick objects at you.');
	await expect(behaviour).not.toContainText('run away');
});

test('limits creature places to eight until the reader opens the list, but always shows events', async ({
	page
}) => {
	await page.goto('/creatures/bramble-sentinel/');
	await page.waitForLoadState('networkidle');
	const where = page.getByRole('region', { name: /^Where to Find It/ });
	const show = where.getByRole('button', { name: 'Show 1 More Place', exact: true });
	const places = where.locator('#creature-places').getByRole('listitem');
	const event = where.getByText('Bramble Patrol');
	await expect(places).toHaveCount(8);
	await expect(places.first()).toHaveText('Alder Ridge');
	await expect(event).toBeVisible();
	await expect(where.getByRole('link', { name: 'Glass Reach' })).toHaveCount(0);
	await expect(show).toHaveAttribute('aria-expanded', 'false');
	await show.press('Enter');
	const hide = where.getByRole('button', { name: 'Show Fewer Places' });
	await expect(hide).toHaveAttribute('aria-expanded', 'true');
	await expect(places).toHaveCount(9);
	await expect(places.last().getByRole('link', { name: 'Glass Reach' })).toBeFocused();
	for (const width of [1440, 390]) {
		await page.setViewportSize({ width, height: 900 });
		const first = await places.first().boundingBox();
		const last = await places.last().boundingBox();
		expect(last!.y).toBeGreaterThan(first!.y);
		expect(last!.x).toBeCloseTo(first!.x);
		expect(last!.width).toBeCloseTo(first!.width);
	}
	await expect(event).toBeVisible();
	await hide.click();
	await expect(places).toHaveCount(8);
	await expect(show).toHaveAttribute('aria-expanded', 'false');
	await expect(event).toBeVisible();
});

test('a place revealed under a stationary pointer does not open a preview', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/creatures/bramble-sentinel/');
	await page.waitForLoadState('networkidle');
	const show = page.getByRole('button', { name: 'Show 1 More Place', exact: true });
	await show.scrollIntoViewIfNeeded();
	const box = (await show.boundingBox())!;
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;
	await page.clock.install();
	await page.mouse.click(x, y);
	const place = page.getByRole('link', { name: 'Glass Reach', exact: true });
	await expect(place).toBeVisible();
	expect(
		await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('a')?.pathname, {
			x,
			y
		})
	).toBe('/places/glass-reach/');
	await page.clock.runFor(200);
	const preview = page.locator('#entity-preview');
	await expect(preview).toBeHidden();
	await page.mouse.move(x + 1, y);
	await page.clock.runFor(200);
	await expect(preview).toContainText('Glass Reach');
});

test('a place with a scene shows it on its page and in the preview of its links', async ({
	page
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/places/glass-reach/');
	const scene = page.locator('.place .scene img');
	await expect(scene).toHaveAttribute('src', '/renders/places/glass-reach.webp');
	// The scene stands between the title and the overview, in a band that keeps the overview on the first screen.
	expect((await scene.boundingBox())!.height).toBeLessThanOrEqual(288);
	await page.goto('/places/ashford/');
	await expect(page.locator('.place .scene')).toHaveCount(0);

	await page.goto('/places/');
	await page.getByRole('link', { name: 'Glass Reach', exact: true }).hover();
	const preview = page.locator('#entity-preview');
	await expect(preview.locator('img[src="/renders/places/glass-reach.webp"]')).toBeVisible();
	await page.mouse.move(0, 0);
	await page.getByRole('link', { name: 'Ashford', exact: true }).hover();
	await expect(preview).toContainText('Ashford');
	await expect(preview.locator('img')).toHaveCount(0);

	// A place card already shows the scene, so its preview shows only what is there.
	await page.goto('/');
	await page
		.getByRole('region', { name: 'Places' })
		.getByRole('link', { name: 'Glass Reach' })
		.hover();
	await expect(preview).toContainText('Glass Reach');
	await expect(preview.locator('img')).toHaveCount(0);
});

test('follows the same merchant payment in both directions and on reload', async ({ page }) => {
	await page.goto('/items/cinderpear/');
	const merchant = page.locator('tr[data-offer]').filter({ hasText: 'Orris the Collector' });
	await page
		.getByRole('table', { name: 'Orris the Collector' })
		.getByRole('link', { name: 'Lanternedge' })
		.press('Enter');
	await expect(page).toHaveURL(/\/items\/lanternedge\/\?offer=fixture%3Acinderpear%3Ause%3A1/);
	await expect(merchant).toBeFocused();
	await expect(merchant).toBeInViewport();
	await page.reload();
	await expect(merchant).toBeFocused();
	await merchant.getByRole('link', { name: 'Cinderpear' }).click();
	await expect(page).toHaveURL(/\/items\/cinderpear\/\?offer=/);
	await expect(merchant).toBeFocused();
	await expect(merchant).toBeInViewport();
	await page.goto('/items/lanternedge/?offer=missing');
	await expect(page.getByRole('heading', { name: 'Lanternedge', level: 1 })).toBeInViewport();
	await expect(merchant).not.toBeFocused();
});

test('exact destinations lead search and Enter follows only the current result', async ({
	page
}) => {
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	const input = page.getByRole('combobox', { name: 'Search the compendium' });
	const results = page.getByRole('option').locator('a');
	for (const [query, url] of [
		['Lanternedge', '/items/lanternedge/'],
		['Weapons', '/items/?category=weapon'],
		['Planner', '/planner/'],
		['Character Planner', '/planner/'],
		['Places', '/places/']
	]) {
		await input.fill(query);
		await expect(results.first()).toHaveAttribute('href', url);
		await expect(page.getByRole('option').locator('a[href="' + url + '"]')).toHaveCount(1);
	}
	await input.press('Enter');
	await expect(page).toHaveURL('/places/');
});

test('full text still finds entries when the title file is missing', async ({ page }) => {
	await page.route('**/pagefind/titles-l.json', (route) => route.abort());
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	await page.getByRole('combobox', { name: 'Search the compendium' }).fill('Lanternedge');
	await expect(page.getByRole('option').locator('a[href="/items/lanternedge/"]')).toBeVisible();
});

test('typing a new query invalidates the previously selected destination immediately', async ({
	page
}) => {
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	const input = page.getByRole('combobox', { name: 'Search the compendium' });
	await input.fill('Planner');
	await expect(page.getByRole('option').first().locator('a')).toHaveAttribute('href', '/planner/');
	await input.fill('zzzznonexistent');
	await input.press('Enter');
	await expect(page.getByText(/Nothing found for/)).toBeVisible();
	await expect(page).toHaveURL('/');
});

test('keeps the first result visible on a short desktop homepage', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 720 });
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	await page.getByRole('combobox', { name: 'Search the compendium' }).fill('Planner');
	await expect(page.getByRole('option').first()).toBeInViewport({ ratio: 1 });
});

test('search preserves both spellings and Enter opens the literal match', async ({ page }) => {
	const result = (title: string, url: string) => ({
		title,
		url,
		kind: 'Item',
		detail: null,
		icon: null
	});
	await page.route('**/pagefind/titles-s.json', (route) =>
		route.fulfill({
			json: [
				["smith's hammer", result("Smith's Hammer", '/items/lanternedge/')],
				['smiths hammer', result('Smiths Hammer', '/items/cinderpear/')]
			]
		})
	);
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	const input = page.getByRole('combobox', { name: 'Search the compendium' });
	const options = page.getByRole('option');
	await input.fill('Smiths Hammer');
	await expect(options.first()).toContainText('Smiths Hammer');
	await expect(options.nth(1)).toContainText("Smith's Hammer");
	await input.fill('Smith’s Hammer');
	await expect(options.first()).toContainText("Smith's Hammer");
	await input.press('Enter');
	await expect(page).toHaveURL('/items/lanternedge/');
});
