<script lang="ts">
	import { page } from '$app/state';
	import type { EntityReference } from '#lib/site-data.js';
	import CreatureBust from './CreatureBust.svelte';

	let { entity, size = 'var(--size-emblem)' }: { entity: EntityReference; size?: string } =
		$props();
</script>

<CreatureBust image={page.data.creaturePortraits[entity.slug ?? ''] ?? null} {size} />
