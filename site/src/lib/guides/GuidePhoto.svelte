<script lang="ts">
	import GuideText from './GuideText.svelte';
	import type { EntityReference } from '#lib/site-data.js';
	import type { ResolvedPathname } from '$app/types';
	let {
		slug,
		alt,
		width = 1600,
		height = 900,
		mobile,
		refs = [],
		caption
	}: {
		slug: string;
		alt: string;
		width?: number;
		height?: number;
		mobile?: { name: string; width: number; height: number };
		refs?: EntityReference[];
		caption?: string;
	} = $props();
	// The asset step copies reviewed files to this origin-root directory.
	function photoPath(name: string): ResolvedPathname {
		if (!/^[a-z0-9-]+$/.test(name)) throw new Error('Invalid guide photo slug');
		return ('/renders/guides/' + name + '.webp') as ResolvedPathname;
	}
	const path = $derived(photoPath(slug));
</script>

{#if caption}
	<figure>
		<a
			href={path}
			data-sveltekit-reload
			aria-label="{mobile ? 'Open full screenshot' : 'Enlarge screenshot'} · {alt}"
		>
			<picture>
				{#if mobile}<source
						media="(width < 40rem)"
						srcset={photoPath(mobile.name)}
						width={mobile.width}
						height={mobile.height}
					/>{/if}
				<img src={path} {width} {height} {alt} loading="lazy" />
			</picture>
		</a>
		<figcaption><GuideText text={caption} {refs} /></figcaption>
	</figure>
{:else}
	<a href={path} data-sveltekit-reload aria-label="Enlarge photograph · {alt}">
		<img src={path} {width} {height} {alt} />
	</a>
{/if}

<style>
	figure {
		margin: 0;
		display: grid;
		gap: var(--gap-line);
		grid-template-columns: minmax(0, 1fr);
		justify-items: start;
		min-width: 0;
	}
	figure a {
		max-width: 100%;
	}
	figure img {
		width: auto;
		max-width: 100%;
	}
	figcaption {
		color: var(--text-muted);
		font-size: var(--type-meta);
	}
	a,
	img {
		display: block;
	}
	img {
		width: 100%;
		height: auto;
		border-radius: var(--radius-1);
	}
</style>
