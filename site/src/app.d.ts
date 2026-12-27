// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { CreatureReferences } from '#lib/creatures/portrait.js';

declare global {
	namespace App {
		// interface Error {}
		// interface Locals {}
		interface PageData {
			creatureReferences?: CreatureReferences;
			/** The portrait's name by the key of each person and merchant the page names who has one. */
			portraits?: Record<string, string>;
			sceneSlugs?: { places: string[]; events: string[]; grounds?: string[] };
		}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
