import { expect, test } from '@playwright/test';

test('keeps the same inclusive creature level range in Table and Gallery', async ({ page }) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/creatures/');
	await expect(page.getByText('1 creature, from level 3 to level 5, in 9 places.')).toBeVisible();

	const view = page.getByRole('group', { name: 'Creature view' });
	const results = page.locator('#results');
	const filters = page.getByRole('complementary', { name: 'Creature filters' });
	const from = filters.getByRole('spinbutton', { name: 'From Level' });
	const to = filters.getByRole('spinbutton', { name: 'To Level' });
	const sentinel = results.getByRole('link', { name: /Bramble sentinel/ });
	const search = results.getByRole('searchbox', { name: 'Search by name' });

	await expect(view.getByRole('button', { name: 'Table' })).toHaveAttribute('aria-pressed', 'true');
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
	await expect(
		page.locator('header', { has: page.getByRole('heading', { level: 1, name: 'Creatures' }) })
	).not.toContainText('in 9 places');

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

test('home links its resource sample and shows only places with a scene', async ({ page }) => {
	await page.goto('/');
	const resources = page.getByRole('region', { name: 'Resources' });
	await expect(resources.getByRole('link', { name: 'All 1 Resources' })).toHaveAttribute(
		'href',
		'/resources/'
	);
	await expect(resources.getByRole('link', { name: /Ember orchard/i })).toHaveAttribute(
		'href',
		'/resources/ember-orchard/'
	);
	await expect(page.locator('.hero .actions').getByRole('link')).toHaveText([
		'Browse Items',
		'Browse Skills'
	]);
	const places = page.getByRole('region', { name: 'Places' });
	await expect(places.getByRole('link', { name: 'Glass Reach', exact: true })).toBeVisible();
	await expect(places.getByRole('link', { name: 'Ashford', exact: true })).toHaveCount(0);
});

test('lists places by what is there and reopens the chosen gallery without its table', async ({
	page
}) => {
	await page.setViewportSize({ width: 1440, height: 900 });
	await page.goto('/places/');
	const results = page.locator('#results');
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

	const filters = page.getByRole('complementary', { name: 'Place filters' });
	await filters.getByRole('checkbox', { name: /Skills to Learn/ }).check();
	await expect(results.getByRole('link', { name: 'Ashford', exact: true })).toBeVisible();
	await expect(results.getByRole('link', { name: 'Glass Reach', exact: true })).toHaveCount(0);
	await filters.getByRole('checkbox', { name: /Skills to Learn/ }).uncheck();

	await page
		.getByRole('group', { name: 'Place view' })
		.getByRole('button', { name: 'Gallery' })
		.click();
	await expect(results.getByRole('link', { name: /Glass Reach/ })).toContainText('1 creature');

	// The table never shows while the page loads again, and the choice belongs to this list alone.
	await page.addInitScript(() =>
		document.addEventListener('DOMContentLoaded', () => {
			const list = document.querySelector('[data-list-results]')!;
			(window as unknown as { tableShown: boolean }).tableShown =
				getComputedStyle(list).visibility === 'visible' && list.querySelector('table') !== null;
		})
	);
	await page.reload();
	await expect(results.getByRole('link', { name: /Glass Reach/ })).toContainText('1 creature');
	await expect(results.getByRole('table')).toHaveCount(0);
	expect(await page.evaluate(() => (window as unknown as { tableShown: boolean }).tableShown)).toBe(
		false
	);
	await page.goto('/creatures/');
	await expect(
		page.getByRole('group', { name: 'Creature view' }).getByRole('button', { name: 'Table' })
	).toHaveAttribute('aria-pressed', 'true');
});
