<script lang="ts">
	import SeoHead from '#lib/SeoHead.svelte';
	import Search from '#lib/Search.svelte';
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { browseKinds, kindPath } from '#lib/entities.js';
	import HomeDoor from './HomeDoor.svelte';
	let { data } = $props();
	const things = $derived(data.doors.filter(({ shape }) => shape !== 'scene'));
	const scenes = $derived(data.doors.filter(({ shape }) => shape === 'scene'));
	const disciplinesPath = $derived(kindPath('discipline', page.data.kinds)!);
	const more = $derived([
		...browseKinds(page.data.kinds)
			.filter(
				({ path }) => path !== disciplinesPath && !data.doors.some(({ href }) => href === path)
			)
			.map(({ label, path }) => ({ href: path, label })),
		{ href: resolve('planner/'), label: 'Character Planner' },
		{ href: resolve('known-issues/'), label: 'Known Issues' }
	]);
</script>

<!-- Players search for a wiki, so the title and description say it. The name stays The Bloodline Compendium, and no text
     suggests that this is the official wiki. -->
<SeoHead
	title="The Bloodline Compendium | Wiki and Reference"
	description="Where to get every item and skill in The Bloodline. A fan-made wiki generated from the game's files."
	website
/>

<section class="hero" aria-labelledby="title">
	<div class="art">
		<img
			src="/art/hero-1920.webp"
			srcset="/art/hero-1280.webp 1280w, /art/hero-1920.webp 1920w, /art/hero-2560.webp 2560w, /art/hero-3840.webp 3840w"
			sizes="100vw"
			width="3840"
			height="1240"
			alt=""
			fetchpriority="high"
		/>
	</div>
	<div class="hero-body">
		<h1 id="title">The Bloodline Compendium</h1>
		<p class="lede">
			A fan-made wiki for The Bloodline, the sandbox fantasy RPG by Shieldbearer Studios.
		</p>
		<div class="hero-search">
			<Search variant="hero" placeholder="Search items, skills and more" />
		</div>
	</div>
</section>

<nav class="content" aria-label="Lists">
	<ul class="things">
		{#each things as door (door.href)}<li><HomeDoor {...door} /></li>{/each}
	</ul>
	<ul class="scenes">
		{#each scenes as door (door.href)}<li><HomeDoor {...door} /></li>{/each}
	</ul>
	{#if data.disciplines.length}<section aria-labelledby="disciplines">
			<h2 id="disciplines"><a href={disciplinesPath}>Disciplines</a></h2>
			<ul class="disciplines">
				{#each data.disciplines as { href, name, icon } (href)}<li>
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the server resolves every address. -->
						<a {href}>
							<img src={`/icons/${icon}-160.webp`} alt="" width="160" height="160" loading="lazy" />
							<span data-game>{name}</span>
						</a>
					</li>{/each}
			</ul>
		</section>{/if}
	<ul class="more">
		{#each more as { href, label } (href)}<li><a {href}>{label}</a></li>{/each}
	</ul>
</nav>

<style>
	.hero {
		position: relative;
		margin: 0;
	}
	.art {
		position: relative;
		aspect-ratio: 3.1 / 1;
		min-height: var(--size-hero-min);
		max-height: var(--size-hero-max);
		overflow: hidden;
		background: var(--surface-raised);
	}
	.art img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: cover;
		object-position: 50% 30%;
	}
	.art::after {
		content: '';
		position: absolute;
		inset: auto 0 0;
		height: 40%;
		background: linear-gradient(var(--surface-fade), var(--surface) 96%);
	}
	.hero-body {
		position: relative;
		max-width: var(--size-page);
		margin: calc(-1 * var(--gap-page)) auto 0;
		padding: 0 var(--gutter);
	}
	h1 {
		margin: 0;
		font-size: var(--type-6);
		line-height: var(--leading-display);
		text-wrap: balance;
		text-shadow: var(--shadow-text);
	}
	.lede {
		max-width: var(--size-measure);
		margin: var(--gap-block) 0 var(--gap-section);
		font-size: var(--type-intro);
		line-height: var(--leading-intro);
		color: var(--text-soft);
	}
	.hero-search {
		max-width: var(--size-hero-search);
	}
	.content {
		display: grid;
		gap: var(--gap-part);
		max-width: var(--size-page);
		margin: 0 auto;
		padding: var(--gap-part) var(--gutter);
	}
	ul {
		display: grid;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.things {
		grid-template-columns: repeat(6, minmax(0, 1fr));
		gap: var(--gap-groups);
	}
	.scenes {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: var(--gap-groups);
	}
	h2 {
		margin: 0 0 var(--gap-section);
		font-size: var(--type-4);
		line-height: var(--leading-title);
		text-align: center;
	}
	h2 a,
	.disciplines a {
		color: var(--text);
		text-decoration: none;
	}
	h2 a:hover,
	.disciplines a:hover {
		color: var(--accent-hover);
	}
	.disciplines {
		grid-template-columns: repeat(7, minmax(0, 1fr));
		gap: var(--gap-section) var(--gap-block);
	}
	.disciplines a {
		display: grid;
		justify-items: center;
		gap: var(--gap-inline);
		line-height: var(--leading-title);
		text-align: center;
		text-wrap: balance;
	}
	.disciplines img {
		width: var(--size-icon-title);
		height: var(--size-icon-title);
		border-radius: var(--radius-2);
	}
	.more {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: var(--gap-block) var(--gap-section);
	}

	@media (width < 40rem) {
		.things {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: var(--gap-groups) var(--gap-block);
		}
		.scenes {
			grid-template-columns: minmax(0, 1fr);
		}
		.disciplines {
			grid-template-columns: repeat(3, minmax(0, 1fr));
			gap: var(--gap-groups) var(--gap-block);
		}
	}
	@media (width < 64rem) {
		.art {
			aspect-ratio: auto;
			height: var(--size-hero-phone);
		}
		.art img {
			object-position: 42% 30%;
		}
		.hero-body {
			margin-top: calc(-1 * var(--gap-page));
		}
	}
</style>
