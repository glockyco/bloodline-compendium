import { ScrollText, Users } from '@lucide/svelte';
import { kindLabel } from '../entities.js';

export const guideDestinations = {
	character: { line: 'Quest givers and merchants', icon: Users },
	questGuide: { line: 'Walkthroughs and rewards', icon: ScrollText }
};

export const guideSymbols = new Map(
	Object.entries(guideDestinations).map(([kind, entry]) => [
		kindLabel(kind as keyof typeof guideDestinations),
		entry.icon
	])
);
