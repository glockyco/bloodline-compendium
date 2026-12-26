import { error, json } from '@sveltejs/kit';
import { readCrafting } from '#lib/server/data.js';
import { partRows, partSlug } from '#lib/items/parts.js';

export const prerender = true;

const kinds = async () => [
	...new Set((await readCrafting()).weapons.flatMap((weapon) => weapon.partKinds))
];
export const entries = async () => (await kinds()).map((kind) => ({ kind: partSlug(kind) }));

/** Every part of a kind that a player can make, which a part's comparison loads when the reader asks for more. */
export async function GET({ params }) {
	const kind = (await kinds()).find((entry) => partSlug(entry) === params.kind);
	if (!kind) error(404);
	return json(partRows((await readCrafting()).parts, kind));
}
