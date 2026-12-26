<script lang="ts">
	import Section from '../ui/Section.svelte';
	import type { weaponsWith } from './comparison.js';
	/** The weapon types a part goes into, each with links to the other parts it needs. */
	let { weapons, id }: { weapons: ReturnType<typeof weaponsWith>; id: string } = $props();
	const list = (kind: string) =>
		`/items/?category=weapon-part&weaponPart=${encodeURIComponent(kind)}`;
</script>

{#snippet part(
	kind: string,
	text = kind
)}<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the item list with its filters set --><a
		href={list(kind)}
	>
		{text}
	</a>{/snippet}

<Section {id} title="Used In" count={weapons.length > 1 ? weapons.length : undefined}>
	{#if weapons.length === 1}{@const [first, second, third] = weapons[0].others}
		<p>
			<strong data-game>{weapons[0].name}</strong>, together with a {@render part(
				first,
				first.toLowerCase()
			)}, a {@render part(second, second.toLowerCase())} and a {@render part(
				third,
				third.toLowerCase()
			)}.
		</p>{:else}<ul class:thirds={weapons.length % 3 === 0}>
			{#each weapons as weapon (weapon.name)}<li>
					<strong data-game>{weapon.name}</strong>
					<span>
						{#each weapon.others as kind, index (kind)}{index ? ', ' : ''}{@render part(
								kind
							)}{/each}
					</span>
				</li>{/each}
		</ul>{/if}
	<p class="rule">
		The damage and speed of the four parts are added up. The smithing grade multiplies the result by
		0.8 for F, 1 for C and up to 1.3 for S.
	</p>
</Section>

<style>
	p {
		margin: 0;
	}
	ul {
		display: grid;
		grid-template-columns: repeat(4, minmax(0, 1fr));
		gap: 0 var(--gap-section);
		max-width: none;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.thirds {
		grid-template-columns: repeat(3, minmax(0, 1fr));
	}
	@media (width < 40rem) {
		ul,
		.thirds {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	li {
		padding: var(--inset-cell) 0;
		border-top: var(--border-width) solid var(--border);
	}
	li span {
		display: block;
		font-size: var(--type-meta);
	}
	.rule {
		max-width: var(--size-measure);
		color: var(--text-soft);
	}
</style>
