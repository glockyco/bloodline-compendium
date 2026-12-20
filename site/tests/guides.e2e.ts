import { expect, test } from '@playwright/test';

test('follow the quest and giver by keyboard with previews at both ends', async ({ page }) => {
	await page.goto('/people/');
	await page.getByRole('link', { name: /Etta Vale/ }).press('Enter');
	const quest = page.getByRole('link', { name: 'A Lost Bell' });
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
