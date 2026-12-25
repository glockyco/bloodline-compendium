import type { QuestGuide } from '../site-data.js';

// Several locations can advance the same counter and share a single reward.
export function hasMultipleStages(q: Pick<QuestGuide, 'entity' | 'stops'>) {
	return q.stops?.some((stop) => stop.stageKey !== q.entity.key) ?? false;
}
