import { error, json } from '@sveltejs/kit';
import { readCrafting, readIndex } from '#lib/server/data.js';
import { itemKind, itemRows, partKind, partRows } from '#lib/items/comparison.js';

export const prerender = true;

const partKinds = async () => [
	...new Set((await readCrafting()).weapons.flatMap((weapon) => weapon.partKinds))
];
const itemKinds = async () =>
	new Map(
		(await readIndex()).items.flatMap((item) => {
			const kind = itemKind(item);
			return kind ? [[kind.slug, kind] as const] : [];
		})
	);
export const entries = async () => [
	...(await partKinds()).map((name) => ({ kind: partKind(name).slug })),
	...[...(await itemKinds()).keys()].map((kind) => ({ kind }))
];

/** Every item of a kind, which a comparison loads when the reader asks for more than its page shows. */
export async function GET({ params }) {
	const part = (await partKinds()).find((name) => partKind(name).slug === params.kind);
	if (part) return json(partRows((await readCrafting()).parts, part));
	const kind = (await itemKinds()).get(params.kind);
	if (!kind) error(404);
	return json(itemRows((await readIndex()).items, kind));
}
