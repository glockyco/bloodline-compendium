<script lang="ts">
	import { page } from '$app/state';
	import type { EntityReference } from '#lib/site-data.js';
	import { entityPath } from '#lib/entities.js';
	import { previewKinds, previewPath } from '#lib/entity/previews.js';
	import type { Snippet } from 'svelte';
	let {
		entity: source,
		offer,
		class: className,
		icon = false,
		pictured = false,
		children
	}: {
		entity: EntityReference;
		offer?: string | null;
		class?: string;
		/** Shows the entity's icon before its name, inside the same link, because players recognize items by it. */
		icon?: boolean;
		/** Whether the link shows the entity's own picture, so its preview leaves the picture out. */
		pictured?: boolean;
		children?: Snippet;
	} = $props();
	const entity = $derived(page.data.guideLinks?.[source.kind + ':' + source.key] ?? source);
	const href = $derived(entityPath(entity, page.data.kinds, offer));
	const shownIcon = $derived(icon && entity.icon ? entity.icon : null);
</script>

{#snippet content()}{#if shownIcon}<img
			class="entity-icon"
			src="/icons/{shownIcon}-48.webp"
			alt=""
			width="24"
			height="24"
			loading="lazy"
		/>{/if}{#if children}{@render children()}{:else}<span>{entity.name}</span>{/if}{/snippet}

<!-- A name without a page carries its kind, which a link's address already shows, so the link coverage check can
count it. A name is its text, so only an entity shown with other text carries its name. -->
{#if href}<a
		{href}
		class={[className, shownIcon && 'with-icon', !children && 'name-link']}
		data-game
		data-name={children ? entity.name : undefined}
		data-pictured={pictured || undefined}
		data-preview={!previewKinds.has(entity.kind) || !(entity.slug ?? entity.host?.slug)
			? undefined
			: entity.host
				? previewPath(entity.kind, entity.host.slug!, entity.fragment ?? null)
				: ''}
	>
		{@render content()}
	</a>{:else}<span
		class={[className, shownIcon && 'with-icon']}
		data-game
		data-kind={entity.kind}
		data-name={children ? entity.name : undefined}
	>
		{@render content()}
	</span>{/if}

<style>
	/* A name in a grid or a column of rows links only across its content. */
	.name-link {
		width: fit-content;
	}
	/* The icon and name are one target, and only the name wraps. The underline marks the link as it does without
	   an icon, so every entity link looks the same. */
	.with-icon {
		display: inline-flex;
		align-items: center;
		gap: var(--gap-inline);
		vertical-align: middle;
	}
	.entity-icon {
		flex: none;
		width: var(--size-icon-inline);
		height: var(--size-icon-inline);
		object-fit: contain;
	}
</style>
