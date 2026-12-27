import { expect, test } from '@playwright/test';

test('keeps the same inclusive creature level range in Table and Gallery', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/creatures/');
	const view = page.getByRole('group', { name: 'Creature view' });
	const results = page.locator('#results');
	const filters = page.getByRole('complementary', { name: 'Creature filters' });
	const from = filters.getByRole('spinbutton', { name: 'From Level' });
	const to = filters.getByRole('spinbutton', { name: 'To Level' });
	const sentinel = results.getByRole('link', { name: /Bramble sentinel/ });
	const search = results.getByRole('searchbox', { name: 'Search by name' });

	// A list opens with its pictures, and its table is one click away.
	await expect(view.getByRole('button', { name: 'Gallery' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(sentinel).toContainText('Level 3+, 125 health');
	await page.waitForLoadState('networkidle');
	await view.getByRole('button', { name: 'Table' }).click();
	await expect(results.getByRole('table')).toBeVisible();
	await search.fill('Bramble');
	await expect(page).toHaveURL(/name=Bramble/);
	await filters.getByText('Place', { exact: true }).click();
	const place = filters.getByRole('checkbox', { name: /Glass Reach/ });
	await place.check();
	await expect(page).toHaveURL(/place=Glass\+Reach/);
	await results.getByRole('button', { name: 'Drops' }).click();
	await expect(results.getByRole('columnheader', { name: 'Drops' })).toHaveAttribute(
		'aria-sort',
		'descending'
	);
	await from.fill('4');
	await expect(page).toHaveURL(/levelFrom=4/);
	await to.fill('4');
	await expect(page).toHaveURL(/levelTo=4/);
	await expect(sentinel).toBeVisible();

	const filteredUrl = page.url();
	await view.getByRole('button', { name: 'Gallery' }).click();
	await expect(view.getByRole('button', { name: 'Gallery' })).toHaveAttribute(
		'aria-pressed',
		'true'
	);
	await expect(results.getByRole('table')).toHaveCount(0);
	await expect(page).toHaveURL(filteredUrl);
	await expect(search).toHaveValue('Bramble');
	await expect(place).toBeChecked();
	await expect(sentinel).toBeVisible();
	await expect(sentinel).not.toContainText('places');

	await to.fill('6');
	await expect(page).toHaveURL(/levelTo=6/);
	await from.fill('6');
	await expect(page).toHaveURL(/levelFrom=6/);
	await expect(results.getByText(/^No creatures match/)).toBeVisible();
	await view.getByRole('button', { name: 'Table' }).click();
	await expect(results.getByText(/^No creatures match/)).toBeVisible();
	await expect(from).toHaveValue('6');
	await expect(to).toHaveValue('6');
	await results.getByRole('button', { name: /Remove creature level filter/i }).click();
	await expect(sentinel).toBeVisible();
	await expect(results.getByRole('columnheader', { name: 'Drops' })).toHaveAttribute(
		'aria-sort',
		'descending'
	);
});

test('home leads to every list once', async ({ page }) => {
	await page.goto('/');
	const links = page.getByRole('navigation', { name: 'Lists' }).getByRole('link');
	const paths = await links.evaluateAll((all) => all.map((link) => link.getAttribute('href')));
	expect(new Set(paths).size).toBe(paths.length);
	expect(paths).toEqual(expect.arrayContaining(['/items/', '/places/', '/quests/', '/planner/']));
	await links.filter({ hasText: 'Places' }).click();
	await expect(page).toHaveURL('/places/');
});

test('lists places by what is there and reopens the chosen table without its gallery', async ({
	page
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/places/');
	await page.waitForLoadState('networkidle');
	const results = page.locator('#results');
	await expect(results.getByRole('link', { name: /Glass Reach/ })).toContainText('1 creature');
	await expect(results.getByRole('table')).toHaveCount(0);
	const filters = page.getByRole('complementary', { name: 'Place filters' });
	await filters.getByRole('checkbox', { name: /Skills to Learn/ }).check();
	await expect(results.getByRole('link', { name: /Ashford/ })).toBeVisible();
	await expect(results.getByRole('link', { name: /Glass Reach/ })).toHaveCount(0);
	await filters.getByRole('checkbox', { name: /Skills to Learn/ }).uncheck();

	await page
		.getByRole('group', { name: 'Place view' })
		.getByRole('button', { name: 'Table' })
		.click();
	await expect(results.getByRole('columnheader')).toHaveText([
		/Place/,
		/People/,
		/Creatures/,
		/Resources/,
		/Containers/
	]);
	const glass = results.getByRole('row', { name: /Glass Reach/ });
	await expect(glass.getByRole('cell')).toHaveText(['Glass Reach', '2', '1', '', ''], {
		useInnerText: true
	});

	// The gallery never shows while the page loads again, and the choice belongs to this list alone.
	await page.addInitScript(() =>
		document.addEventListener('DOMContentLoaded', () => {
			const list = document.querySelector('[data-list-results]')!;
			(window as unknown as { galleryShown: boolean }).galleryShown =
				getComputedStyle(list).visibility === 'visible' && list.querySelector('table') === null;
		})
	);
	await page.reload();
	await expect(glass).toBeVisible();
	expect(
		await page.evaluate(() => (window as unknown as { galleryShown: boolean }).galleryShown)
	).toBe(false);
	await page.goto('/creatures/');
	await expect(
		page.getByRole('group', { name: 'Creature view' }).getByRole('button', { name: 'Gallery' })
	).toHaveAttribute('aria-pressed', 'true');
});
