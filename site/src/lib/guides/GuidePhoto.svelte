<script lang="ts">
	import type { ResolvedPathname } from '$app/types';
	let { slug, alt }: { slug: string; alt: string } = $props();
	// The asset step copies reviewed files to this origin-root directory.
	function photoPath(name: string): ResolvedPathname {
		if (!/^[a-z0-9-]+$/.test(name)) throw new Error('Invalid guide photo slug');
		return ('/renders/guides/' + name + '.webp') as ResolvedPathname;
	}
	const path = $derived(photoPath(slug));
</script>

<a href={path} data-sveltekit-reload aria-label="Enlarge photograph · {alt}">
	<img src={path} width="1600" height="900" {alt} />
</a>

<style>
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
