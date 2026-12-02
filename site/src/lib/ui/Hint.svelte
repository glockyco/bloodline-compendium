<script lang="ts">
	import { onDestroy } from 'svelte';
	import { placeTooltip } from '../floating.js';

	/** A value with an explanation that opens on hover, keyboard focus and tap. */
	let {
		text,
		hint,
		id,
		soft = false,
		start = false
	}: {
		text: string;
		hint: string;
		id: string;
		/** Whether the value reads softer than its neighbours, as a value that is not known does. */
		soft?: boolean;
		/** Whether the hint starts where the text starts, as under a label at the start of a row. */
		start?: boolean;
	} = $props();
	let trigger: HTMLElement;
	let panel: HTMLElement;
	let hovered = $state(false);
	let focused = $state(false);
	let dismissed = $state(false);
	let leaving: ReturnType<typeof setTimeout> | undefined;

	function enter(event: PointerEvent) {
		if (event.pointerType === 'touch') return;
		clearTimeout(leaving);
		if (!hovered) dismissed = false;
		hovered = true;
	}
	function leave(event: PointerEvent) {
		if (event.pointerType === 'touch') return;
		// The pointer can cross the gap from the trigger to the hint without closing it.
		leaving = setTimeout(() => {
			hovered = false;
		}, 150);
	}
	onDestroy(() => clearTimeout(leaving));

	$effect(() => {
		if ((!hovered && !focused) || dismissed) return;
		const tooltip = panel;
		tooltip.showPopover();
		const stop = placeTooltip(trigger, tooltip, false, start);
		const escape = (event: KeyboardEvent) => {
			if (event.key !== 'Escape' || event.defaultPrevented) return;
			event.preventDefault();
			event.stopPropagation();
			dismissed = true;
		};
		document.addEventListener('keydown', escape, true);
		return () => {
			stop();
			tooltip.hidePopover();
			document.removeEventListener('keydown', escape, true);
		};
	});
</script>

<span
	class="hinted"
	class:soft
	bind:this={trigger}
	tabindex="0"
	role="button"
	aria-label={text}
	aria-describedby={id}
	onpointerenter={enter}
	onpointerleave={leave}
	onfocus={() => {
		focused = true;
		dismissed = false;
	}}
	onblur={() => (focused = false)}
	>{text}<span class="hint" role="tooltip" {id} popover="manual" bind:this={panel}>{hint}</span
	></span
>

<style>
	.hinted {
		text-decoration: underline dotted;
		text-underline-offset: var(--underline-offset);
		cursor: help;
	}
	.soft {
		color: var(--text-soft);
	}
	.hint {
		position: fixed;
		inset: 0 auto auto 0;
		margin: 0;
		visibility: hidden;
		width: max-content;
		max-width: var(--size-tooltip);
		max-height: var(--floating-max-height);
		overflow: auto;
		padding: var(--inset-cell) var(--inset);
		border: var(--border-width) solid var(--border-control);
		border-radius: var(--radius-1);
		background: var(--surface-raised);
		box-shadow: var(--shadow-raised);
		color: var(--text);
		font-size: var(--type-1);
		font-weight: var(--weight-regular);
		text-align: start;
		white-space: normal;
		text-wrap: balance;
	}
</style>
