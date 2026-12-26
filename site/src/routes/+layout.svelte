<script lang="ts">
	import { resolve } from '$app/paths';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import '@fontsource/young-serif/400.css';
	import '@fontsource/arbutus-slab/400.css';
	import '@fontsource-variable/figtree';
	import '../app.css';
	import Search from '#lib/Search.svelte';
	import EntityPreviews from '#lib/entity/EntityPreviews.svelte';
	import { markHydrated } from '#lib/hydration.js';
	import ReleaseInfo from '#lib/ReleaseInfo.svelte';
	import CompendiumSwitcher from '#lib/CompendiumSwitcher.svelte';
	import BrowseMenu from '#lib/BrowseMenu.svelte';
	import { iconUrl, otherCompendiums } from '#lib/compendiums.js';
	import { browseKinds } from '#lib/entities.js';
	import { wrongFactHref } from '#lib/seo.js';
	let { data, children } = $props();
	// The menu groups destinations while the footer lists them in registry order.
	const browse = $derived(browseKinds(data.kinds));
	// Home opens with the game's art, so its header sits on the art and its search sits in the hero.
	const home = $derived(page.url.pathname === '/');
	// A list with its own name search drops the header's below desktop width, to reach its results sooner.
	const list = $derived(page.data.ownSearch === true);
	const current = (path: string) => (page.url.pathname.startsWith(path) ? 'page' : undefined);
	const reportHref = $derived(wrongFactHref(page.url.pathname));
	function revealFragment() {
		if (!window.location.hash) return;
		let id: string;
		try {
			id = decodeURIComponent(window.location.hash.slice(1));
		} catch {
			return;
		}
		const target = document.getElementById(id);
		if (!target) return;
		let ancestor = target.parentElement;
		while (ancestor) {
			if (ancestor instanceof HTMLDetailsElement) ancestor.open = true;
			ancestor = ancestor.parentElement;
		}
		target.scrollIntoView();
	}
	afterNavigate(revealFragment);
	onMount(() => {
		markHydrated();
		revealFragment();
		window.addEventListener('hashchange', revealFragment);
		return () => window.removeEventListener('hashchange', revealFragment);
	});
</script>

<a class="skip" href="#main">Skip to content</a>
<header class="site-header" class:over-art={home}>
	<div class="bar">
		<a class="brand" href={resolve('/')}>
			<img
				class="emblem"
				src="/brand/emblem-48.webp"
				srcset="/brand/emblem-48.webp 1x, /brand/emblem-96.webp 2x"
				width="96"
				height="96"
				alt=""
			/>
			<span class="brand-name">
				<span class="game">The Bloodline</span><span class="kind">Compendium</span>
			</span>
		</a>
		<BrowseMenu {browse} {current} />
		{#if !home}<div class="header-search" class:on-list={list}><Search /></div>{/if}
		<div class="tools">
			<CompendiumSwitcher />
			<a class="support" href="https://ko-fi.com/wowmuch">Support</a>
		</div>
	</div>
</header>
<main id="main" tabindex="-1" class:shell={!home}>{@render children()}</main>
<EntityPreviews />
<footer class="site-footer">
	<div class="footer-inner">
		<h2 class="sr-only">The Bloodline Compendium</h2>
		<section aria-labelledby="footer-site">
			<h3 id="footer-site">This Site</h3>
			<ul class="site-links">
				{#each browse as entry (entry.path)}<li><a href={entry.path}>{entry.label}</a></li>{/each}
				<li><a href={resolve('planner/')}>Character Planner</a></li>
				<li><a href={resolve('known-issues/')}>Known Issues</a></li>
				<li><a href={resolve('about/')}>About</a></li>
			</ul>
		</section>
		<section aria-labelledby="footer-project">
			<h3 id="footer-project">Project</h3>
			<ul>
				<li><a href="https://github.com/glockyco/bloodline-compendium">Code on GitHub</a></li>
				<li><a href="https://ko-fi.com/wowmuch">Support on Ko-fi</a></li>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an address on GitHub, not on this site. -->
				<li><a href={reportHref}>Report a wrong fact</a></li>
			</ul>
		</section>
		<section aria-labelledby="footer-game">
			<h3 id="footer-game">Game &amp; Community</h3>
			<ul>
				<li>
					<a href="https://store.steampowered.com/app/1159290/The_Bloodline/">
						The Bloodline on Steam
					</a>
				</li>
				<li>
					<a href="https://discord.gg/the-bloodline-615569967588573194">The Bloodline Discord</a>
				</li>
			</ul>
		</section>
		<section aria-labelledby="footer-others">
			<h3 id="footer-others">Other Compendiums</h3>
			<ul class="others">
				{#each otherCompendiums as compendium (compendium.icon)}
					<li>
						<a href={compendium.url} rel="external">
							<img src={iconUrl(compendium)} alt="" width="128" height="128" loading="lazy" />
							{compendium.name}
						</a>
					</li>
				{/each}
			</ul>
		</section>
		<div class="notes">
			<ReleaseInfo release={data.release} />
			<p>
				Unofficial fan project, not affiliated with Shieldbearer Studios, 505 Pulse or 505 Games.
			</p>
			<p>Art on the home page is from The Bloodline's Steam page.</p>
		</div>
	</div>
</footer>

<style>
	.site-header {
		position: relative;
		z-index: var(--layer-search);
		background: var(--surface);
		border-bottom: var(--border-width) solid var(--border);
	}
	.site-header.over-art {
		position: absolute;
		inset: 0 0 auto;
		background: linear-gradient(var(--surface-veil), var(--surface-fade));
		border-bottom: 0;
	}
	.bar {
		display: flex;
		align-items: center;
		gap: var(--gap-section);
		max-width: var(--size-page);
		min-height: var(--size-header);
		margin: 0 auto;
		padding: var(--inset) var(--gutter);
	}
	.brand {
		display: flex;
		align-items: center;
		gap: var(--gap-block);
		color: var(--text);
		text-decoration: none;
	}
	.emblem {
		display: block;
		flex: none;
		width: var(--size-emblem);
		height: var(--size-emblem);
	}
	.brand-name {
		display: grid;
		font-family: var(--font-heading);
		line-height: var(--leading-display);
	}
	.game {
		font-size: var(--type-2);
	}
	.kind {
		font-size: var(--type-1);
		color: var(--gold);
	}
	.support {
		display: inline-flex;
		align-items: center;
		min-height: var(--size-control);
		color: var(--text);
		font-weight: var(--weight-strong);
		text-decoration: none;
	}
	.support:hover {
		color: var(--text);
		text-decoration: underline;
	}
	.header-search {
		flex: 1;
		max-width: var(--size-header-search);
		margin-left: auto;
	}
	/* The compendium switcher and Support end the bar together. */
	.tools {
		display: flex;
		align-items: center;
		gap: var(--gap-block);
		margin-left: auto;
	}
	.header-search + .tools {
		margin-left: 0;
	}
	.support {
		color: var(--text-soft);
	}
	/* The page fills the window, and the main region takes the room the footer leaves. */
	main {
		flex: 1 0 auto;
	}
	/* An opening's scene lies behind the breadcrumbs and the words, and never above the header's search. */
	main.shell {
		position: relative;
		isolation: isolate;
		width: 100%;
		max-width: var(--size-page);
		margin: 0 auto;
		padding: var(--inset-loose) var(--gutter) var(--gap-page);
	}
	.site-footer {
		border-top: var(--border-width) solid var(--border);
		color: var(--text-muted);
	}
	/* The footer is quieter and shorter than the page: columns of links, then what the site says about itself. */
	.footer-inner {
		display: grid;
		grid-template-columns: 2fr 1fr 1fr 2fr;
		gap: var(--gap-section) var(--gap-groups);
		max-width: var(--size-page);
		margin: 0 auto;
		padding: var(--inset-loose) var(--gutter);
		font-size: var(--type-meta);
		line-height: var(--leading-meta);
	}
	.footer-inner h3 {
		margin-bottom: var(--gap-line);
		color: var(--text);
		font-size: var(--type-1);
	}
	.footer-inner ul {
		padding: 0;
		list-style: none;
	}
	.footer-inner li {
		line-height: inherit;
	}
	.footer-inner .site-links,
	.footer-inner .others {
		columns: 2;
		column-gap: var(--gap-groups);
	}
	.site-footer a {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-inline);
		min-height: var(--size-chip);
		color: var(--text-soft);
		text-decoration: none;
	}
	.site-footer a:hover {
		color: var(--text);
		text-decoration: underline;
	}
	.others img {
		flex: none;
		width: var(--size-icon-row);
		height: var(--size-icon-row);
	}
	.notes {
		display: flex;
		flex-wrap: wrap;
		grid-column: 1 / -1;
		gap: var(--gap-line) var(--gap-section);
		padding-top: var(--gap-block);
		border-top: var(--border-width) solid var(--border);
	}
	.notes p {
		line-height: inherit;
		text-wrap: pretty;
	}
	/* Below desktop width the search takes a row of its own under the brand and navigation, and the footer
	   has two columns. */
	@media (width < 64rem) {
		.footer-inner {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
		.bar {
			flex-wrap: wrap;
			gap: var(--gap-block) var(--gap-section);
		}
		.header-search {
			order: 4;
			flex-basis: 100%;
			max-width: none;
		}
		.header-search + .tools {
			margin-left: auto;
		}
		.header-search.on-list {
			display: none;
		}
	}
	/* On phones the Browse button and compendium switcher share the brand's row. Search sits below them. */
	@media (width < 40rem) {
		.footer-inner section:is(:first-of-type, :last-of-type) {
			grid-column: 1 / -1;
		}
		.site-footer a {
			min-height: var(--size-control);
		}
		.bar {
			gap: var(--gap-line) var(--gap-inline);
		}
		/* The brand gives way first, so the row holds on a 360 px phone. */
		.brand {
			gap: var(--gap-inline);
		}
		.game {
			font-size: var(--type-1);
		}
		.kind {
			font-size: var(--type-meta);
		}
		.tools,
		.header-search + .tools {
			order: 2;
			margin-left: auto;
		}
		.support {
			display: none;
		}
	}
</style>
