import type { ItemUse, RelationCondition } from '../site-data.js';

function sameCondition(a: RelationCondition, b: RelationCondition) {
	return (
		a.kind === b.kind &&
		a.label === b.label &&
		a.value === b.value &&
		a.entity?.kind === b.entity?.kind &&
		a.entity?.key === b.entity?.key &&
		a.entity?.name === b.entity?.name &&
		a.entity?.fragment === b.entity?.fragment
	);
}

// A merchant may operate in multiple places. A shared display name never proves identity.
function shopKey(use: ItemUse) {
	const places = (use.merchantPlaces ?? []).map((place) => place.key);
	return use.merchantKey && places.every(Boolean)
		? JSON.stringify([use.merchantKey, places.sort()])
		: JSON.stringify([null, use.relationId]);
}

/** Input is the product-ordered payments of one currency version. Preserve original row anchors
 * across grouping and lift only conditions that apply to every payment, even beyond the preview. */
export function paymentTables(payments: ItemUse[]) {
	const shared =
		payments.length < 2
			? []
			: payments[0].conditions.filter((c) =>
					payments.every((use) => use.conditions.some((other) => sameCondition(c, other)))
				);
	const rows = payments.map((use, index) => ({
		use,
		index,
		local: use.conditions.filter((c) => !shared.some((other) => sameCondition(c, other)))
	}));
	const shops = [...Map.groupBy(rows, ({ use }) => shopKey(use))]
		.map(([key, offers]) => {
			const { name, merchantPlaces } = offers[0].use;
			const places = merchantPlaces ?? [];
			return { key, offers, name, places, label: [name, ...places.map((p) => p.name)].join(' · ') };
		})
		.sort((a, b) => a.label.localeCompare(b.label, 'en'));
	return { shared, shops };
}
