export type SceneKind = 'places' | 'events' | 'grounds';
export type SceneSlugs = Partial<Record<SceneKind, string[]>>;

/** A place as someone standing there sees it, from above only where no such photo exists, or an event's photo. */
export function scenePath(
	kind: 'places' | 'events',
	slug: string | null | undefined,
	slugs: SceneSlugs | undefined
): string | null {
	const folders = kind === 'places' ? (['grounds', 'places'] as const) : ([kind] as const);
	const folder = folders.find((name) => slug && slugs?.[name]?.includes(slug));
	return folder ? `/renders/${folder}/${encodeURIComponent(slug!)}.webp` : null;
}
