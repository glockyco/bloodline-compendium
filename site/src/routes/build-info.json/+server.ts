import { readBuild } from '#lib/server/data.js';
export const prerender = true;
export async function GET() {
	const { commit, dirty, appId, buildId, depots } = await readBuild();
	// A production build names the commit of the site, which has published-data.json and so fixes the data too.
	const source = process.env.BLOODLINE_COMMIT
		? { commit: process.env.BLOODLINE_COMMIT, dirty: false }
		: { commit, dirty };
	return new Response(JSON.stringify({ ...source, appId, buildId, depots }, null, 2) + '\n', {
		headers: { 'content-type': 'application/json' }
	});
}
