import type { CreaturePortrait, CreaturePortraitSet } from '#lib/site-data.js';

export type PortraitCrop = 'full' | 'bust';

/** A list or source portrait needs geometry but not the creature's crit spots or bone names. */
export type BustPortrait = Pick<CreaturePortrait, 'hash' | 'width' | 'height' | 'bounds'> & {
	head: { x: number; y: number } | null;
};

export type CreatureReferences = Record<string, { portrait: BustPortrait | null; level?: number }>;

export function bustPortrait(image: CreaturePortrait): BustPortrait {
	const { hash, width, height, bounds, head } = image;
	return { hash, width, height, bounds, head: head && { x: head.x, y: head.y } };
}

export function firstPortrait(creature: {
	portraits?: CreaturePortraitSet[] | null;
}): CreaturePortrait | null {
	return creature.portraits?.[0]?.images[0] ?? null;
}

export function cropBox(image: BustPortrait, crop: PortraitCrop) {
	const { bounds, head } = image;
	const uprightBust = crop === 'bust' && bounds.height > 1.25 * bounds.width;
	const side = uprightBust
		? Math.max(0.9 * bounds.width, 0.5 * bounds.height)
		: 1.04 * Math.max(bounds.width, bounds.height);
	const centerX = (uprightBust ? head?.x : null) ?? bounds.x + bounds.width / 2;
	const top = uprightBust ? bounds.y - 0.04 * side : bounds.y + (bounds.height - side) / 2;
	return {
		x: fitAxis(centerX - side / 2, side, image.width),
		y: fitAxis(top, side, image.height),
		width: side,
		height: side
	};
}

function fitAxis(start: number, side: number, limit: number): number {
	return side <= limit ? Math.min(Math.max(0, start), limit - side) : start;
}
