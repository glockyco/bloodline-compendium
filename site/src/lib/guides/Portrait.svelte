<script lang="ts">
	let { slug, small = false }: { slug: string | null; small?: boolean } = $props();
</script>

{#if slug}<img class:small src="/renders/people/{slug}.webp" alt="" width="160" height="200" />{/if}

<style>
	img {
		background: var(--surface-portrait);
		object-fit: cover;
		object-position: center top;
		width: var(--size-profile);
		height: 100%;
		position: absolute;
		inset: 0 auto 0 0;
	}
	img.small {
		position: static;
		width: var(--size-profile-small);
		height: var(--size-profile-small-height);
		border-radius: var(--radius-1);
		flex: none;
	}
</style>
