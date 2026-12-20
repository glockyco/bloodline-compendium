// A fixture can prove the interaction. Only the complete graph covers every repeated merchant and long table.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, expect } from '@playwright/test';

const [directory, baseURL = 'http://127.0.0.1:5190'] = process.argv.slice(2);
if (!directory) throw new Error('Usage: bun run offers:check <site data directory> [base URL]');
const read = async (name) => JSON.parse(await readFile(join(directory, name + '.json'), 'utf8'));
const kinds = await read('kinds');
const { people } = await read('guides');
const payments = (await read('graph')).relations.filter((row) => row.kind === 'Payment');
if (!payments.length) throw new Error('No payments in graph');
function address(entity, id) {
	const kind = kinds.find((kind) => kind.kind === entity.kind);
	if (!kind?.route || !entity.slug) throw new Error('Unroutable payment endpoint ' + id);
	const path =
		'/' + kind.route.replace(/^\/+|\/+$/g, '') + '/' + encodeURIComponent(entity.slug) + '/';
	return (
		path +
		'?offer=' +
		encodeURIComponent(id) +
		(entity.fragment ? '#' + encodeURIComponent(entity.fragment) : '')
	);
}

const browser = await chromium.launch();
async function verify(width) {
	const page = await browser.newPage({ baseURL, viewport: { width, height: 820 } });
	try {
		for (const { id, source, target, attributes } of payments) {
			for (const [from, to] of [
				[source, target],
				[target, source]
			]) {
				const url = address(from, id);
				await page.goto(url, { waitUntil: 'domcontentloaded' });
				const row = page.locator('tr[data-offer]:focus');
				const context = width + 'px ' + url;
				await expect(row, context).toHaveAttribute('data-offer', id);
				await expect(row, context).toBeInViewport();
				const links = await row
					.getByRole('link')
					.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
				expect(links, context).toContain(address(to, id));
				if (from === source) {
					const table = row.locator('xpath=ancestor::table[1]');
					const header = table.locator('tr.group-heading');
					await expect(
						header.locator('[data-kind="merchant"], a[href^="/people/"]'),
						context
					).toHaveText(attributes.entity.name);
					await expect(row.locator('.source-places'), context).toContainText(
						attributes.entity.name
					);
					await expect(table.locator('thead th.numeric small'), context).toHaveText(source.name);
					await expect(row.locator('td.numeric small'), context).toHaveText(source.name);
					expect(
						await row
							.locator('td.numeric')
							.evaluate((cell) => cell.innerText.split('\n')[0].trim()),
						context
					).toEqual(new Intl.NumberFormat('en').format(attributes.price.amount));
					await expect(row.locator('.relation-conditions li'), context).toHaveText(
						attributes.conditions.map((c) => c.label)
					);
					const expected = attributes.places
						.filter((place) => place.slug)
						.map((place) => address(place, id).split('?')[0]);
					const profile = people.find((p) => p.entity.key === attributes.entity.key);
					for (const seller of [row.locator('.source-places'), header]) {
						const links = seller.locator('a[href^="/people/"]');
						if (profile)
							await expect(links, context).toHaveAttribute(
								'href',
								address(profile.entity, id).split('?')[0]
							);
						else await expect(links, context).toHaveCount(0);
						const places = seller.locator('a[href^="/places/"]');
						expect(
							await places.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href'))),
							context
						).toEqual(expected);
					}
				}
			}
		}
		console.log(width + 'px: ' + payments.length + ' payments checked in both directions.');
	} finally {
		await page.close();
	}
}
try {
	await Promise.all([390, 768, 1440].map(verify));
} finally {
	await browser.close();
}
