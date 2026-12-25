import { expect, test } from '@playwright/test';

test('follow the quest and giver by keyboard with previews at both ends', async ({ page }) => {
	await page.goto('/people/');
	await page.getByRole('link', { name: /Etta Vale/ }).press('Enter');
	const quest = page.getByRole('rowheader').getByRole('link', { name: 'A Lost Bell' });
	await quest.focus();
	await expect(page.locator('#entity-preview')).toContainText('Recover the missing bell.');
	await quest.press('Enter');
	const steps = page.getByRole('article').getByRole('list');
	await expect(steps.getByRole('listitem')).toHaveCount(3);
	const person = steps.getByRole('link', { name: 'Etta Vale' });
	await person.focus();
	await expect(page.locator('#entity-preview')).toContainText('Bell keeper');
	await person.press('Enter');
	await expect(page).toHaveURL(/\/people\/etta-vale\/$/);
});

test('follow the handoff from either character without a false return step', async ({ page }) => {
	await page.goto('/people/iris-reed/');
	const article = page.getByRole('article');
	await expect(article.getByRole('row', { name: 'A Sealed Letter Finish' })).toBeVisible();
	await article.getByRole('link', { name: 'A Sealed Letter' }).click();
	await expect(article.getByRole('region', { name: 'Start', exact: true })).toContainText(
		'Etta Vale'
	);
	await expect(article.getByRole('region', { name: 'Finish', exact: true })).toContainText(
		'Iris Reed'
	);
	const steps = article.getByRole('listitem');
	await expect(steps).toHaveCount(4);
	await expect(steps.nth(1)).toContainText('Cross the bridge');
	await expect(steps.nth(1)).toContainText('Follow the river.');
	await expect(steps.nth(2)).toContainText('Find the archive');
	await expect(article.getByRole('list')).not.toContainText('Return to Etta');
	await article.getByRole('list').getByRole('link', { name: 'Etta Vale' }).click();
	await expect(article.getByRole('row', { name: 'A Sealed Letter Start' })).toBeVisible();
	await expect(article.getByRole('row', { name: 'A Lost Bell Start and finish' })).toBeVisible();
});

test('find a contact by first name when the full-text module fails', async ({ page }) => {
	await page.route('**/pagefind/pagefind.js', (r) => r.abort());
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	const input = page.getByRole('combobox', { name: 'Search the compendium' });
	await input.fill('Where can I find Etta?');
	const first = page.getByRole('option').first().locator('a');
	await expect(first).toHaveAttribute('href', '/people/etta-vale/');
	await input.press('Enter');
	await expect(page).toHaveURL('/people/etta-vale/');
	await page.goBack();
	await expect(page).toHaveURL('/');
});

test('return from an empty search to a useful guide without leaving search', async ({ page }) => {
	await page.goto('/');
	await page.waitForLoadState('networkidle');
	const input = page.getByRole('combobox', { name: 'Search the compendium' });
	await input.fill('zzxyqzzxxxq');
	await expect(page.getByText('Try a shorter name', { exact: false })).toBeVisible();
	await input.fill('Where is Iris?');
	await expect(page.getByRole('option').first().locator('a')).toHaveAttribute(
		'href',
		'/people/iris-reed/'
	);
	await input.press('Escape');
	await expect(input).toHaveAttribute('aria-expanded', 'false');
});

test('gold offers without payment IDs keep the condition on the right row', async ({ page }) => {
	await page.goto('/people/');
	await page.getByRole('link', { name: /Iris Reed/ }).press('Enter');
	const shop = page.getByRole('table', { name: 'Shop prices' });
	await expect(shop.getByRole('row')).toHaveCount(2);
	const fruit = shop.getByRole('row').filter({ hasText: 'Cinderpear' });
	await expect(fruit).toContainText('5 gold');
	await expect(fruit).not.toContainText('A Lost Bell');
	const prism = shop.getByRole('row').filter({ hasText: 'Hollow Prism' });
	await expect(prism).toContainText('12 gold');
	await prism.getByRole('link', { name: 'A Lost Bell' }).press('Enter');
	await expect(page).toHaveURL('/quests/a-lost-bell/');
});

test('quest contacts and rewards follow the reading order at each width', async ({ page }) => {
	await page.goto('/people/iris-reed/');
	await page.getByRole('article').getByRole('link', { name: 'A Sealed Letter' }).click();
	for (const width of [390, 1023, 1024, 1440]) {
		await page.setViewportSize({ width, height: 900 });
		const headings = page.locator('article :is(#giver,#finish,#walkthrough,#rewards)');
		await expect(headings).toHaveCount(4);
		const [giver, rewards, walkthrough, finish] = await headings.evaluateAll((nodes) =>
			nodes.map((el) => ({
				id: el.id,
				x: el.getBoundingClientRect().x,
				y: el.getBoundingClientRect().y
			}))
		);
		expect([giver.id, rewards.id, walkthrough.id, finish.id]).toEqual([
			'giver',
			'rewards',
			'walkthrough',
			'finish'
		]);
		if (width < 1024) {
			expect(giver.y).toBeLessThan(rewards.y);
			expect(rewards.y).toBeLessThan(walkthrough.y);
			expect(walkthrough.y).toBeLessThan(finish.y);
		} else {
			expect(giver.x).toBeGreaterThan(walkthrough.x);
			expect(giver.y).toBeLessThan(finish.y);
			expect(finish.y).toBeLessThan(rewards.y);
		}
	}
});
