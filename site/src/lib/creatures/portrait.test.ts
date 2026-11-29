import { expect, test } from 'vitest';
import type { CreaturePortrait } from '#lib/site-data.js';
import { bustPortrait, cropBox, firstPortrait } from './portrait.js';

const humanoid: CreaturePortrait = {
	hash: 'humanoid',
	width: 600,
	height: 600,
	bounds: { x: 200, y: 70, width: 200, height: 400 },
	head: { x: 330, y: 90, bone: 'head' },
	critSpots: { head: [], torso: [], arms: [], legs: [] }
};

test('the first image of the first portrait set is the thumbnail', () => {
	const other = { ...humanoid, hash: 'other' };
	const set = { images: [humanoid, other], varies: true };
	expect(firstPortrait({ portraits: [set] })).toBe(humanoid);
	expect(firstPortrait({ portraits: [{ ...set, images: [] }, set] })).toBeNull();
	expect(firstPortrait({})).toBeNull();
});

test('source busts carry only the image and geometry needed for the same crop', () => {
	const bust = bustPortrait(humanoid);
	expect(bust).toEqual({
		hash: humanoid.hash,
		width: humanoid.width,
		height: humanoid.height,
		bounds: humanoid.bounds,
		head: { x: 330, y: 90 }
	});
	expect(cropBox(bust, 'bust')).toEqual(cropBox(humanoid, 'bust'));
});

test('a humanoid has a centered full crop and a bust centered on the head', () => {
	expect(cropBox(humanoid, 'full')).toEqual({ x: 92, y: 62, width: 416, height: 416 });
	expect(cropBox(humanoid, 'bust')).toEqual({ x: 230, y: 62, width: 200, height: 200 });
});

test('a wide animal keeps its full crop, shifting it only on axes it fits', () => {
	const animal = {
		...humanoid,
		width: 420,
		height: 260,
		bounds: { x: 15, y: 20, width: 400, height: 200 }
	};
	const full = cropBox(animal, 'full');
	expect(full).toEqual({ x: 4, y: -88, width: 416, height: 416 });
	expect(cropBox(animal, 'bust')).toEqual(full);
});

test('an upright portrait without a head uses the center of its bounds', () => {
	const headless = { ...humanoid, head: null, bounds: { ...humanoid.bounds, y: 3 } };
	expect(cropBox(headless, 'bust')).toEqual({ x: 200, y: 0, width: 200, height: 200 });
});
