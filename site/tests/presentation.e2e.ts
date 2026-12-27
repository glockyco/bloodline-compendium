import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { layoutProblems } from './layout.js';

const routes = [
	'/design/',
	'/',
	'/items/',
	'/items/lanternedge/',
	'/items/mistglass-blade/',
	'/known-issues/',
	'/about/',
	'/professions/',
	'/professions/starsmithing/',
	'/resources/',
	'/resources/ember-orchard/',
	'/mechanics/',
	'/mechanics/skill-points/',
	'/disciplines/emberlore/'
];

/** One page of every kind. */
const kinds = [
	'/items/lanternedge/',
	'/skills/cinder-flick/',
	'/resources/ember-orchard/',
	'/places/glass-reach/',
	'/creatures/bramble-sentinel/',
	'/disciplines/emberlore/',
	'/professions/starsmithing/',
	'/mechanics/skill-points/',
	'/people/etta-vale/',
	'/quests/a-lost-bell/'
];

for (const width of [390, 768, 1280]) {
	test.describe(`layout at ${width}px`, () => {
		test.use({ viewport: { width, height: 900 } });
		for (const route of routes)
			test(`has no layout problems on ${route}`, async ({ page }) => {
				await page.goto(route);
				expect(await layoutProblems(page)).toEqual([]);
			});
	});
}

test('keeps a wrapping section count beside the final word', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 900 });
	await page.goto('/items/lanternedge/');
	const heading = page.getByRole('heading', { name: /^Other Ways to Get It/ });
	await heading.evaluate((element) => {
		element.style.maxWidth = '180px';
	});
	const geometry = await heading.evaluate((element) => {
		const end = element.querySelector('.heading-end')!;
		const count = end.querySelector('.count')!.getBoundingClientRect();
		const word = document.createRange();
		word.selectNodeContents(end.firstChild!);
		const text = word.getBoundingClientRect();
		return {
			gap: count.left - text.right,
			baselineGap: Math.abs(count.bottom - text.bottom),
			height: element.getBoundingClientRect().height
		};
	});
	expect(geometry.height).toBeGreaterThan(40);
	expect(geometry.gap).toBeGreaterThanOrEqual(-1);
	expect(geometry.gap).toBeLessThan(16);
	expect(geometry.baselineGap).toBeLessThan(10);
});

test.describe('planted defects on the fixture page', () => {
	test.use({ viewport: { width: 1280, height: 900 } });
	for (const [defect, css, message] of [
		['content leaving a card', '[data-ui=card] .card-text { width: 150%; }', 'leaves'],
		[
			'misaligned card rows',
			'[data-ui=card]:first-child > * { display: flex; flex-direction: column; }',
			'starts at'
		],
		['text below the smallest step', '[data-ui=card] h3 { font-size: 12px; }', 'below'],
		['a page wider than the window', 'main { min-width: 2000px; }', 'scrolls sideways'],
		[
			'one section further from its siblings',
			'section:has(#tables) { margin-top: 40px; }',
			'spaces its sections'
		],
		[
			'a link wider than its text',
			'a[data-preview] { display: inline-block; width: 30rem !important; }',
			'reaches past its text'
		]
	])
		test(`reports ${defect}`, async ({ page }) => {
			await page.goto('/design/');
			await page.addStyleTag({ content: css });
			expect((await layoutProblems(page)).join('\n')).toContain(message);
		});

	test('reports text at the edge of its painted row and a comma without a space', async ({
		page
	}) => {
		await page.goto('/items/lanternedge/');
		// Hydration can rebuild server-rendered nodes, so plant text only after enhancement is visible.
		await expect(
			page.getByRole('button', { name: 'Show 5 More in Sold by', exact: true })
		).toBeVisible();
		await page.addStyleTag({ content: 'tbody tr > :first-child::before { inset: 0 !important; }' });
		const places = page.locator('.source-places').first();
		await places.evaluate((element) => {
			element.textContent = 'Glass Reach,Amber Coast';
		});
		const problems = (await layoutProblems(page)).join('\n');
		await expect(places).toHaveText('Glass Reach,Amber Coast');
		expect(problems).toContain('under the pointer');
		expect(problems).toContain('comma without a space');
	});

	test('reports low contrast through axe', async ({ page }) => {
		await page.goto('/design/');
		await page.addStyleTag({ content: '[data-ui=card] .card-text { color: #2a2433; }' });
		const result = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
		expect(result.violations.map((violation) => violation.id)).toContain('color-contrast');
	});
});

test('starts a side column level with the first card of the main column', async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	for (const route of ['/known-issues/', '/about/']) {
		await page.goto(route);
		await page.waitForLoadState('networkidle');
		const [side, card] = await page.evaluate(() => {
			const layout = document.querySelector('.detail-layout, .text-layout')!;
			const main = [...layout.querySelectorAll(':scope > [data-main]')].find(
				(block) => block.firstElementChild
			)!;
			const first = main.firstElementChild!;
			const target = first.matches('.section') ? first.querySelector(':scope > .body')! : first;
			return [
				layout.querySelector(':scope > [data-side]')!.getBoundingClientRect().top,
				target.getBoundingClientRect().top
			];
		});
		expect(Math.abs(side - card), route).toBeLessThan(1);
	}
});

for (const width of [1440, 390]) {
	test(`item strip controls match the tiles and gaps at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 900 });
		await page.goto('/design/');
		await page.waitForLoadState('networkidle');
		const strip = page.getByRole('list', { name: 'Test items', exact: true });
		const toggle = strip.getByRole('button');
		for (const label of ['+13', 'Less']) {
			await expect(toggle).toHaveText(label);
			const geometry = await strip.evaluate((list) => {
				const tiles = [...list.querySelectorAll('[data-ui="slot"], button')].map((tile) =>
					tile.getBoundingClientRect()
				);
				const tops = [...new Set(tiles.map((tile) => tile.top))];
				const button = list.querySelector('button')!;
				const text = document.createRange();
				text.selectNodeContents(button);
				const label = text.getBoundingClientRect();
				const control = button.getBoundingClientRect();
				return {
					sizes: [...new Set(tiles.map(({ width, height }) => `${width}x${height}`))],
					gaps: tops.slice(1).map((top, index) => top - tops[index] - tiles[0].height),
					labelFits: label.width <= button.clientWidth,
					labelOffset: Math.abs((control.left + control.right - label.left - label.right) / 2),
					gap: parseFloat(getComputedStyle(list).rowGap)
				};
			});
			expect(geometry.sizes).toHaveLength(1);
			expect(geometry.labelFits).toBe(true);
			expect(geometry.labelOffset).toBeLessThan(1);
			expect(geometry.gaps).not.toHaveLength(0);
			for (const gap of geometry.gaps) expect(gap).toBeCloseTo(geometry.gap);
			await toggle.click();
		}
	});
}

for (const width of [1440, 390])
	test(`every kind of page starts its name and sections at the same edges at ${width}px`, async ({
		page
	}) => {
		await page.setViewportSize({ width, height: 900 });
		const edges = new Set<number>();
		const besideArch = new Set<number>();
		for (const route of kinds) {
			await page.goto(route);
			const found = await page.evaluate(() => {
				const left = (selector: string) => {
					const element = document.querySelector(selector);
					return element ? [Math.round(element.getBoundingClientRect().left)] : [];
				};
				return {
					name: left('main h1'),
					rest: [...left('main article h2'), ...left('main .breadcrumbs li')],
					arched: document.querySelector('.lead .arch') !== null
				};
			});
			expect(found.name.length + found.rest.length, route).toBeGreaterThan(1);
			// A name beside an arch starts further in, and every other name at the page's own edge.
			for (const left of found.name) (found.arched ? besideArch : edges).add(left);
			for (const left of found.rest) edges.add(left);
		}
		expect([...edges]).toHaveLength(1);
		expect([...besideArch]).toHaveLength(1);
		expect([...besideArch][0]).toBeGreaterThan([...edges][0]);
	});
