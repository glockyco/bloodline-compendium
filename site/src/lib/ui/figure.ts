import type { Users } from '@lucide/svelte';
import type { BustPortrait } from '#lib/creatures/portrait.js';

/** The picture of something with a page: how it is framed says what kind of thing it is. */
export type FigurePicture =
	/** A thing or creature cut out of its surroundings stands whole in the arch, and a person from the waist up. */
	| { shape: 'thing' | 'person'; src: string }
	/** A creature's render, cut to the creature so that a small one is as large as the others. */
	| { shape: 'creature'; portrait: BustPortrait }
	/** Stands in the arch for someone the site has no portrait of. */
	| { shape: 'symbol'; symbol: typeof Users }
	/** The game's own square icon, by its hash. */
	| { shape: 'icon'; icon: string | null }
	/** A photograph of a place or an event. */
	| { shape: 'photo'; src: string | null };
