import { expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtemp, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import {
	assertDeployment,
	assertPublicCommit,
	awaitScripts,
	requiredFiles,
	scriptsOf,
	securityHeaders,
	smokeDeployment,
	stageRelease
} from '../../scripts/deploy.mjs';
import { graphFile, writePublication } from './fixtures/publication.js';

async function stage(action) {
	const repo = await mkdtemp(join(tmpdir(), 'bloodline-deploy-'));
	try {
		execFileSync('git', ['init', '-q', repo]);
		await writeFile(join(repo, '.gitignore'), 'stage/\ngraph.json\n');
		execFileSync('git', ['add', '.'], { cwd: repo });
		execFileSync(
			'git',
			['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'fixture'],
			{ cwd: repo }
		);
		const commit = execFileSync('git', ['rev-parse', 'HEAD'], {
			cwd: repo,
			encoding: 'utf8'
		}).trim();
		const directory = join(repo, 'stage');
		for (const file of [...requiredFiles, 'items/invented/index.html']) {
			await mkdir(dirname(join(directory, file)), { recursive: true });
			await writeFile(
				join(directory, file),
				'<title>Invented reference</title><h1>Invented item</h1>'
			);
		}
		await writePublication(directory);
		const build = { commit, dirty: false, buildId: 90000001 };
		await writeFile(join(directory, 'build-info.json'), JSON.stringify(build));
		await action({ repo, directory, build });
	} finally {
		await rm(repo, { recursive: true, force: true });
	}
}

it('accepts a complete stage and rejects absent assets, both hosting limits and stale or dirty provenance', async () => {
	await stage(async ({ repo, directory, build }) => {
		expect(
			(await assertDeployment(directory, repo, graphFile(directory))).pages.map((page) => page.path)
		).toEqual(['/', '/items/', '/items/invented/', '/known-issues/', '/about/']);
		await expect(
			assertDeployment(directory, repo, graphFile(directory), { maxFiles: 1 })
		).rejects.toThrow('Asset limits exceeded');
		await expect(
			assertDeployment(directory, repo, graphFile(directory), { maxBytes: 1 })
		).rejects.toThrow('Asset limits exceeded');
		await rm(join(directory, 'icons/invented-160.webp'));
		await expect(assertDeployment(directory, repo, graphFile(directory))).rejects.toThrow(
			'/icons/invented-160.webp'
		);
		await writeFile(join(directory, 'icons/invented-160.webp'), 'invented icon');
		await rm(join(directory, 'pagefind/pagefind.js'));
		await expect(assertDeployment(directory, repo, graphFile(directory))).rejects.toThrow(
			'pagefind/pagefind.js'
		);
		await writeFile(join(directory, 'pagefind/pagefind.js'), 'search');
		await writeFile(
			join(directory, 'build-info.json'),
			JSON.stringify({ ...build, commit: 'old' })
		);
		await expect(assertDeployment(directory, repo, graphFile(directory))).rejects.toThrow(
			'differs from HEAD'
		);
		await writeFile(join(directory, 'build-info.json'), JSON.stringify({ ...build, dirty: true }));
		await expect(assertDeployment(directory, repo, graphFile(directory))).rejects.toThrow(
			'dirty working tree'
		);
		await writeFile(join(directory, 'build-info.json'), JSON.stringify(build));
		await writeFile(join(repo, 'uncommitted.txt'), 'changed');
		await expect(assertDeployment(directory, repo, graphFile(directory))).rejects.toThrow(
			'clean working tree'
		);
	});
});

it('smokes real HTTP responses, retries old builds and rejects broken content, search, status and security headers', async () => {
	const build = { commit: 'invented-commit', dirty: false, buildId: 90000001 };
	const pages = ['/', '/items/', '/items/invented/', '/known-issues/', '/about/'].map((path) => ({
		path,
		title: '<title>Invented reference</title>',
		heading: '<h1>Invented item</h1>'
	}));
	let fault = '';
	let stale = 1;
	const requests = [];
	const server = createServer((request, response) => {
		const url = new URL(request.url, 'http://localhost');
		requests.push({
			path: url.pathname,
			fresh: url.searchParams.has('smoke'),
			cache: request.headers['cache-control']
		});
		for (const [name, value] of Object.entries(securityHeaders))
			if (fault !== name) response.setHeader(name, value);
		if (url.pathname === '/build-info.json') {
			response.end(
				JSON.stringify(stale-- > 0 || fault === 'identity' ? { ...build, buildId: 1 } : build)
			);
		} else if (url.pathname === '/pagefind/pagefind.js') {
			response.setHeader(
				'content-type',
				fault === 'search' ? 'text/html' : 'application/javascript'
			);
			response.end('export const search = true;');
		} else if (url.pathname.startsWith('/_app/immutable/')) {
			response.statusCode = 404;
			response.setHeader(
				'cache-control',
				fault === 'kept' ? 'public, max-age=31536000, immutable' : 'public, max-age=600'
			);
			response.end('Page not found');
		} else if (url.pathname.startsWith('/missing-')) {
			response.statusCode = fault === '404' ? 200 : 404;
			response.end('Page not found');
		} else {
			response.statusCode = fault === 'status' ? 503 : 200;
			response.end(fault === 'content' ? '<h1>Wrong page</h1>' : pages[0].title + pages[0].heading);
		}
	});
	await new Promise((done) => server.listen(0, '127.0.0.1', done));
	const origin = 'http://127.0.0.1:' + server.address().port;
	try {
		await smokeDeployment(origin, { build, pages }, { timeout: 1000, interval: 1 });
		expect(
			requests.filter((request) => request.path === '/build-info.json').length
		).toBeGreaterThan(1);
		expect(requests.every((request) => request.fresh && request.cache === 'no-cache')).toBe(true);
		for (fault of [
			'identity',
			'content',
			'status',
			'search',
			'404',
			'kept',
			...Object.keys(securityHeaders)
		]) {
			await expect(
				smokeDeployment(origin, { build, pages }, { timeout: 40, interval: 1 })
			).rejects.toThrow();
		}
	} finally {
		await new Promise((done) => server.close(done));
	}
});

async function withFiles(trees, action) {
	const root = await mkdtemp(join(tmpdir(), 'bloodline-release-'));
	try {
		for (const [tree, files] of Object.entries(trees))
			for (const [file, text] of Object.entries(files)) {
				await mkdir(dirname(join(root, tree, file)), { recursive: true });
				await writeFile(join(root, tree, file), text);
			}
		await action(root);
	} finally {
		await rm(root, { recursive: true, force: true });
	}
}

it('stages new files beside the published pages before the new pages, which keep the published scripts', async () => {
	await withFiles(
		{
			live: {
				_headers: 'old',
				'index.html': 'old page',
				'icons/a.webp': 'old icon',
				'_app/immutable/chunks/old.js': 'old',
				'pagefind/index/old.pf_index': 'old'
			},
			next: {
				_headers: 'new',
				'index.html': 'new page',
				'items/b/index.html': 'new page',
				'items/b/__data.json': 'new data',
				'icons/a.webp': 'new icon',
				'icons/b.webp': 'new icon',
				'_app/immutable/chunks/new.js': 'new',
				'pagefind/index/new.pf_index': 'new'
			}
		},
		async (root) => {
			const { first, second } = await stageRelease(
				join(root, 'live'),
				join(root, 'next'),
				join(root, 'release')
			);
			const read = (directory, file) =>
				readFile(join(directory, file), 'utf8').catch(() => undefined);
			expect(await read(first, 'index.html')).toBe('old page');
			expect(await read(first, 'icons/a.webp')).toBe('old icon');
			expect(await read(first, 'icons/b.webp')).toBe('new icon');
			expect(await read(first, '_app/immutable/chunks/new.js')).toBe('new');
			expect(await read(first, '_app/immutable/chunks/old.js')).toBe('old');
			expect(await read(first, '_headers')).toBe('new');
			expect(await read(first, 'items/b/index.html')).toBeUndefined();
			expect(await read(first, 'items/b/__data.json')).toBeUndefined();
			expect(await read(second, 'index.html')).toBe('new page');
			expect(await read(second, 'icons/a.webp')).toBe('new icon');
			expect(await read(second, '_app/immutable/chunks/old.js')).toBe('old');
			expect(await read(second, 'pagefind/index/old.pf_index')).toBe('old');
		}
	);
});

it('waits for scripts that arrive late and names the ones that never do', async () => {
	await withFiles(
		{ next: { '_app/immutable/chunks/late.js': 'late', '_app/immutable/entry/start.js': 'start' } },
		async (root) => {
			let refusals = 2;
			const server = createServer((request, response) => {
				if (request.url.includes('late.js') && refusals-- > 0) response.statusCode = 404;
				response.end();
			});
			await new Promise((done) => server.listen(0, '127.0.0.1', done));
			const origin = 'http://127.0.0.1:' + server.address().port;
			try {
				await awaitScripts(origin, await scriptsOf(join(root, 'next')), {
					timeout: 5000,
					interval: 1
				});
				expect(refusals).toBeLessThan(0);
				refusals = Infinity;
				await expect(
					awaitScripts(origin, await scriptsOf(join(root, 'next')), { timeout: 20, interval: 1 })
				).rejects.toThrow('late.js');
			} finally {
				await new Promise((done) => server.close(done));
			}
		}
	);
});

it('publishes only commits that are on the main branch of GitHub', async () => {
	await stage(async ({ repo, build }) => {
		await withFiles({ remote: { empty: '' } }, async (root) => {
			const git = (...args) => execFileSync('git', args, { cwd: repo });
			execFileSync('git', ['init', '-q', '--bare', join(root, 'origin.git')]);
			git('remote', 'add', 'origin', join(root, 'origin.git'));
			git('push', '-q', 'origin', 'HEAD:refs/heads/main');
			expect(() => assertPublicCommit(repo, build.commit)).not.toThrow();
			git(
				...['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid'],
				...['commit', '-q', '--allow-empty', '-m', 'local only']
			);
			const local = execFileSync('git', ['rev-parse', 'HEAD'], {
				cwd: repo,
				encoding: 'utf8'
			}).trim();
			expect(() => assertPublicCommit(repo, local)).toThrow('is not on GitHub');
		});
	});
});
