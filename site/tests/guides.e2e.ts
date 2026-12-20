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
