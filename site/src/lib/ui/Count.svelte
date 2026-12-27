<script lang="ts">
	import { formatNumber } from '../format.js';
	let { value, label }: { value: number; label?: string } = $props();
</script>

<span class="count" aria-label={label}>{formatNumber(value)}</span>

<style>
	.count {
		color: var(--text-muted);
		font-family: var(--font-body);
		font-size: var(--type-1);
		font-weight: var(--weight-regular);
		line-height: var(--leading-snug);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
</style>
