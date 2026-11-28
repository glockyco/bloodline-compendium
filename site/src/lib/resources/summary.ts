import { differentItems, formatNumber } from '../format.js';
import type { ResourceSummary } from '../site-data.js';

/**
 * What a resource needs and gives, as its list card and its preview say it. Its loot counts different items, and a
 * harvest gives some of them, so the line says it can give them.
 */
export function resourceLine(resource: ResourceSummary): string {
	if (!resource.loot) return 'No known harvests';
	const gives = differentItems(resource.loot);
	return resource.level
		? `Needs ${resource.profession} level ${formatNumber(resource.level)} and can give ${gives}`
		: `Can give ${gives}`;
}
