import { expect, it } from 'vitest';
import fixture from '../../../fixtures/site-data/guides.json';
import type { GuideIndex } from '../site-data.js';
import { hasMultipleStages } from './stages.js';
it('distinguishes a five-location objective from a chain', () => {
	const [quest, other] = (fixture as GuideIndex).quests;
	const stops = Array.from({ length: 4 }, (_, i) => ({
		slug: String(i),
		stageKey: quest.entity.key!,
		heading: 'Visit',
		directions: 'Go',
		destination: quest.destination,
		received: null
	}));
	expect(hasMultipleStages({ ...quest, stops })).toBe(false);
	expect(
		hasMultipleStages({ ...quest, stops: [...stops, { ...stops[0], stageKey: other.entity.key! }] })
	).toBe(true);
});
