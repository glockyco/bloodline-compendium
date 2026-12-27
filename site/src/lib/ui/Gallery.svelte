<script lang="ts" module>
	/** How many figures a line holds, by what they show. A photograph needs more room than a cut-out figure. */
	export type GalleryKind = 'figures' | 'photos' | 'icons';
	/** Full lines at desktop width, which also fill their lines on a tablet and a phone. */
	const previews: Record<GalleryKind, number> = { figures: 12, photos: 8, icons: 24 };
</script>

<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import MoreToggle from '#lib/MoreToggle.svelte';
	import { formatNumber } from '#lib/format.js';
	import { isHydrated } from '#lib/hydration.js';
	/**
	 * The one grid of figures, so that arches, photographs and icons keep the same columns on every page. A part of a
	 * page shows its first lines and opens the rest on demand. A list page shows everything.
	 */
	let {
		items,
		kind,
		label,
		whole = false,
		children
	}: {
		items: readonly T[];
		kind: GalleryKind;
		label: string;
		/** Whether a reader came for all of them, as on a list page. */
		whole?: boolean;
		children: Snippet<[T]>;
	} = $props();
	// A reader sees a middling group whole, because opening it would only double what is there.
	const preview = $derived(
		whole || items.length <= previews[kind] * 2 ? items.length : previews[kind]
	);
	// The columns suit what a reader sees first, so the lines above the button are full.
	const few = $derived(preview % 4 !== 0 && preview % 3 === 0);
	let shown = $state(!isHydrated());
</script>

<div class="gallery">
	<ul class={kind} class:few aria-label={label}>
		{#each items.slice(0, preview) as item, index (index)}<li>{@render children(item)}</li>{/each}
		{#if shown}{#each items.slice(preview) as item, index (index)}<li class="more">
					{@render children(item)}
				</li>{/each}{/if}
	</ul>
	{#if items.length > preview}<MoreToggle
			more={`Show ${formatNumber(items.length - preview)} More`}
			less="Show Fewer"
			{label}
			onshow={(value) => (shown = value)}
		/>{/if}
</div>

<style>
	.gallery {
		container-type: inline-size;
		display: grid;
		gap: var(--gap-block);
		min-width: 0;
	}
	ul {
		display: grid;
		gap: var(--gap-section) var(--gap-groups);
		padding: 0;
		list-style: none;
	}
	li {
		min-width: 0;
	}
	.figures {
		grid-template-columns: repeat(6, minmax(0, 1fr));
	}
	.photos {
		grid-template-columns: repeat(4, minmax(0, 1fr));
	}
	.photos.few {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	.icons {
		grid-template-columns: repeat(8, minmax(0, 1fr));
	}
	@container (width < 64rem) {
		.figures {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.figures.few,
		.photos {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.icons {
			grid-template-columns: repeat(6, minmax(0, 1fr));
		}
	}
	@container (width < 40rem) {
		ul {
			gap: var(--gap-groups) var(--gap-block);
		}
		.figures {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
		.icons {
			grid-template-columns: repeat(4, minmax(0, 1fr));
		}
		.photos,
		.photos.few {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@container (width < 32rem) {
		.icons {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
</style>
