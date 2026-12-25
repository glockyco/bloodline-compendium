// Opens every page of a served site with JavaScript and reports each that answers with an error or throws a script error.
// The build gates read static HTML, so they cannot see a page that breaks when its scripts take over.
// Usage: bun run pages:check [base URL] [part of the paths to check]
// PAGES_CHECK_TABS sets how many pages it opens at once, 6 without it.
import { chromium } from '@playwright/test';

const [base = 'http://localhost:5190', part = ''] = process.argv.slice(2);
const sitemap = await (await fetch(base + '/sitemap.xml')).text();
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
	.map(([, address]) => new URL(address).pathname)
	.filter((path) => path.includes(part));
if (!paths.length) throw new Error('The sitemap lists no page to check.');
const browser = await chromium.launch();
const waiting = [...paths];
let failures = 0;
await Promise.all(
	Array.from({ length: Number(process.env.PAGES_CHECK_TABS ?? 6) }, async () => {
		const page = await browser.newPage();
		let current = '';
		const report = (problem) => {
			failures++;
			console.log(`${current}: ${problem}`);
		};
		page.on('pageerror', (error) => report(error.message.split('\n')[0]));
		// Pictures do not run code, and leaving them out keeps the check short.
		await page.route(/\.(webp|png|jpg)(\?|$)/, (route) => route.abort());
		while (waiting.length) {
			current = waiting.pop();
			const response = await page.goto(base + current, { waitUntil: 'networkidle' });
			if (response?.status() !== 200) report(`answered ${response?.status()}`);
			if (await page.getByRole('heading', { name: 'Something went wrong' }).count())
				report('shows the error page');
		}
	})
);
await browser.close();
console.log(`Pages: ${paths.length} opened, ${failures} problems.`);
if (failures) process.exitCode = 1;
