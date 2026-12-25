<script lang="ts">
	import {
		Bird,
		ChessKnight,
		Crosshair,
		Eye,
		Footprints,
		Heart,
		Lamp,
		Mountain,
		Shield,
		ShieldHalf,
		Shirt,
		Skull,
		Sword,
		Swords,
		WandSparkles
	} from '@lucide/svelte';
	// Use a Lucide icon where one fits and a game-icons.net drawing only where none does. Those are licensed under CC BY
	// 3.0, so each one needs its entry in the pictogram credits on the About page.
	import kick from './game-icons/boot-kick.svg?url';
	import knockdown from './game-icons/fall-down.svg?url';
	import stagger from './game-icons/knocked-out-stars.svg?url';
	import dismember from './game-icons/severed-hand.svg?url';

	let { kind, size = 'var(--size-icon-inline)' }: { kind: string; size?: string } = $props();
	const icons: Partial<Record<string, typeof Shield | string>> = {
		'Attacks you': Sword,
		'Notices you': Eye,
		'Runs away': Footprints,
		'Climbs after you': Mountain,
		'Kicks objects at you': kick,
		Flies: Bird,
		'Rides a mount': ChessKnight,
		Armor: Shirt,
		'Armor Pieces': Shirt,
		'Breakable Armor': Shirt,
		Guard: ShieldHalf,
		Block: Shield,
		Stagger: stagger,
		Knockdown: knockdown,
		'Disarmed by a Parry': Sword,
		'Disarmed Swings': Sword,
		Dismember: dismember,
		Execute: Skull,
		'Combat Reactions': Swords,
		'Crit Spots': Crosshair,
		'Foot Weak Spots': Crosshair,
		'Mushroom Weak Spot': Crosshair,
		Magic: WandSparkles,
		'Elemental Challenge': WandSparkles,
		'Opening While Casting': WandSparkles,
		'Regenerating Shield': ShieldHalf,
		Shield,
		Lanterns: Lamp,
		'Max health': Heart
	};
	const Icon = $derived(icons[kind] ?? Shield);
</script>

{#if typeof Icon === 'string'}
	<svg
		class="pictogram"
		aria-hidden="true"
		viewBox="0 0 512 512"
		style:width={size}
		style:height={size}
		style:--glyph={`url("${Icon}")`}
	>
		<rect width="512" height="512" fill="currentColor" />
	</svg>
{:else}
	<Icon {size} strokeWidth={1.75} aria-hidden="true" />
{/if}

<style>
	.pictogram {
		flex: none;
		mask: var(--glyph) center / contain no-repeat;
	}
</style>
