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

for (const width of [1440, 390])
	test(`every kind of page keeps its parts between the same two edges at ${width}px`, async ({
		page
	}) => {
		await page.setViewportSize({ width, height: 900 });
		const besideArch = new Set<number>();
		const frames = new Set<string>();
		for (const route of kinds) {
			await page.goto(route);
			await page.waitForLoadState('networkidle');
			const found = await page.evaluate(() => {
				const box = (element: Element) => element.getBoundingClientRect();
				const frame = box(document.querySelector('.open-page')!);
				const title = box(document.querySelector('main h1')!);
				const starts = [
					...document.querySelectorAll(
						'main .breadcrumbs, main article h2, .open-page section > .body'
					)
				].map((element) => Math.round(box(element).left - frame.left));
				// The first and last thing on a line of pictures, and the text of a table's outer cells.
				const lines = [
					...[...document.querySelectorAll('.open-page .gallery > ul')].map((list) => {
						const first = list.querySelector('.picture')!;
						const columns = getComputedStyle(list).gridTemplateColumns.split(' ').length;
						const last = list.children[columns - 1]?.querySelector('.picture');
						return [box(first).left, last ? box(last).right : null, 'pictures'] as const;
					}),
					...[...document.querySelectorAll('.open-page [data-ui=table] table')].map(
						(table) => [box(table).left, box(table).right, 'table'] as const
					)
				];
				return {
					frame: `${Math.round(frame.left)} to ${Math.round(frame.right)}`,
					title: Math.round(title.left - frame.left),
					arched: document.querySelector('.lead .arch') !== null,
					starts,
					beside: lines.flatMap(([left, right, what]) => [
						...(Math.abs(left - frame.left) > 1 ? [`${what} start at ${left}`] : []),
						...(right !== null && Math.abs(right - frame.right) > 1
							? [`${what} end at ${right}`]
							: [])
					])
				};
			});
			frames.add(found.frame);
			// A name beside an arch starts further in, and every other name at the page's own edge.
			if (found.arched) besideArch.add(found.title);
			else expect(found.title, route).toBe(0);
			expect(new Set(found.starts), route).toEqual(new Set([0]));
			expect(found.beside, route).toEqual([]);
		}
		expect([...frames]).toHaveLength(1);
		expect([...besideArch]).toHaveLength(1);
		expect([...besideArch][0]).toBeGreaterThan(0);
	});
