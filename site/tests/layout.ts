import type { Page } from '@playwright/test';

/**
 * Layout defects a reader can see, measured in the rendered page:
 * - the page scrolls sideways,
 * - content leaves a card or tooltip, except a picture that fills it from border to border,
 * - the rows of cards that share a line do not start at the same height,
 * - visible text is smaller than step 0 of the type scale,
 * - text touches the edge of the colour or frame painted behind it, also in the row under the pointer,
 * - a numeric cell or heading in a column of a table is not right-aligned,
 * - a comma in site text has no space after it,
 * - a name under a picture breaks inside a word on a window as wide as a phone's, or a face leaves its row,
 * - sibling sections of one column sit at different distances from each other,
 * - a link with a preview reaches past its text, so its preview opens away from what the reader points at,
 * - an entity link is not underlined in the link colour, a figure's name is, or a name without a page takes the
 *   link colour.
 */
export async function layoutProblems(page: Page): Promise<string[]> {
	// Search and other components render after load, and their text counts too.
	await page.waitForLoadState('networkidle');
	await page.evaluate(() => document.fonts.ready);
	return [...(await staticProblems(page)), ...(await paintProblems(page))];
}

/**
 * Text that touches the edge of the colour or frame painted behind it, at rest and in one row of each table under the
 * pointer. It measures what is painted, so it holds for every component and not only for those it knows.
 */
async function paintProblems(page: Page): Promise<string[]> {
	const problems = new Set(await touching(page));
	for (const row of await page
		.locator('main table')
		.locator('tbody:first-of-type > tr:not(.group-heading, .controls) >> nth=0')
		.all()) {
		if (!(await row.isVisible())) continue;
		const { height } = (await row.boundingBox())!;
		await row.hover({ position: { x: 2, y: height / 2 } });
		for (const problem of await touching(page)) problems.add(`${problem} under the pointer`);
	}
	await page.mouse.move(0, 0);
	return [...problems];
}

function touching(page: Page): Promise<string[]> {
	return page.evaluate(() => {
		const root = getComputedStyle(document.documentElement);
		const least = parseFloat(root.getPropertyValue('--inset-line')) * parseFloat(root.fontSize);
		const clear = (colour: string) => /^(transparent|rgba\(.*, 0\))$/.test(colour);
		const painted = (style: CSSStyleDeclaration) =>
			!clear(style.backgroundColor) ||
			style.backgroundImage !== 'none' ||
			(parseFloat(style.borderLeftWidth) > 0 && !clear(style.borderLeftColor));
		/** The left and right edge of what an element paints, itself or as a table row. */
		const paint = (element: Element): [number, number] | null => {
			const box = element.getBoundingClientRect();
			if (painted(getComputedStyle(element))) return [box.left, box.right];
			// A table row is painted by a layer in its first cell.
			const cell = element.tagName === 'TR' ? element.firstElementChild : null;
			const layer = cell && getComputedStyle(cell, '::before');
			return layer && layer.position === 'absolute' && painted(layer)
				? [box.left + parseFloat(layer.left), box.right - parseFloat(layer.right)]
				: null;
		};
		const problems: string[] = [];
		const main = document.querySelector('main')!;
		const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			const parent = node.parentElement!;
			if (!node.textContent!.trim() || parent.closest('.sr-only, script, style, option')) continue;
			if (!parent.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
			const range = document.createRange();
			range.selectNodeContents(node);
			// Only what a reader sees counts: a shortened title and a column that scrolls sideways end at their clip.
			let [from, to] = [-Infinity, Infinity];
			for (let clip: Element | null = parent; clip && clip !== main; clip = clip.parentElement)
				if (getComputedStyle(clip).overflowX !== 'visible') {
					const box = clip.getBoundingClientRect();
					[from, to] = [Math.max(from, box.left), Math.min(to, box.right)];
				}
			const lines = [...range.getClientRects()].filter(
				(line) => line.width > 1 && line.left >= from - 1 && line.right <= to + 1
			);
			if (!lines.length) continue;
			for (
				let element: Element | null = parent;
				element && element !== main;
				element = element.parentElement
			) {
				const edges = paint(element);
				if (!edges) continue;
				const room = Math.min(
					...lines.map((line) => line.left - edges[0]),
					...lines.map((line) => edges[1] - line.right)
				);
				if (room < least - 0.5)
					problems.push(
						`"${node.textContent!.trim().slice(0, 40)}" stands ${Math.round(room)}px from the edge of ${element.tagName.toLowerCase()}.${element.classList[0] ?? ''}`
					);
				break;
			}
		}
		return problems;
	});
}

function staticProblems(page: Page): Promise<string[]> {
	return page.evaluate(() => {
		const problems: string[] = [];
		const tolerance = 1;
		const describe = (element: Element) =>
			element.tagName.toLowerCase() +
			(element.getAttribute('data-ui') ? `[data-ui=${element.getAttribute('data-ui')}]` : '') +
			(element.className && typeof element.className === 'string'
				? '.' + element.className.trim().split(/\s+/)[0]
				: '') +
			` "${(element.textContent ?? '').trim().slice(0, 40)}"`;
		const visible = (element: Element) => {
			const style = getComputedStyle(element);
			const box = element.getBoundingClientRect();
			return (
				style.visibility !== 'hidden' && style.display !== 'none' && box.width > 0 && box.height > 0
			);
		};

		if (document.documentElement.scrollWidth > window.innerWidth + tolerance)
			problems.push(
				`page scrolls sideways: ${document.documentElement.scrollWidth}px wide at ${window.innerWidth}px`
			);

		for (const container of document.querySelectorAll('[data-ui=card] > *, [data-ui=tooltip]')) {
			const style = getComputedStyle(container);
			const box = container.getBoundingClientRect();
			const left = box.left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth);
			const right = box.right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth);
			for (const child of container.querySelectorAll('*')) {
				// A table's wrapper is wider than its text by the room a painted row takes.
				if (!visible(child) || child.closest('.sr-only') || child.matches('[data-ui=table]'))
					continue;
				const inner = child.getBoundingClientRect();
				if (
					child.tagName === 'IMG' &&
					Math.abs(inner.left - box.left - parseFloat(style.borderLeftWidth)) <= tolerance &&
					Math.abs(box.right - parseFloat(style.borderRightWidth) - inner.right) <= tolerance
				)
					continue;
				if (inner.left < left - tolerance || inner.right > right + tolerance)
					problems.push(`${describe(child)} leaves ${describe(container)}`);
			}
		}

		// Cards on one line of a grid must start each shared row at the same height.
		for (const grid of new Set(
			[...document.querySelectorAll('[data-ui=card]')].map((card) => card.parentElement)
		)) {
			if (!grid) continue;
			const lines = new Map<number, Element[]>();
			for (const card of grid.querySelectorAll(':scope > [data-ui=card]')) {
				const top = Math.round(card.getBoundingClientRect().top);
				lines.set(top, [...(lines.get(top) ?? []), card]);
			}
			for (const cards of lines.values()) {
				if (cards.length < 2) continue;
				const rows = cards.map((card) => [...(card.firstElementChild?.children ?? [])]);
				const count = Math.max(...rows.map((row) => row.length));
				for (let index = 0; index < count; index++) {
					const tops = rows.map((row) =>
						row[index] ? Math.round(row[index].getBoundingClientRect().top) : null
					);
					const known = tops.filter((top): top is number => top !== null);
					if (Math.max(...known) - Math.min(...known) > tolerance)
						problems.push(
							`row ${index + 1} of cards on one line starts at ${known.join(', ')}px: ${cards.map(describe).join(' | ')}`
						);
				}
			}
		}

		// A phone shows some tables as rows of labelled values, where a number follows its label instead of a column.
		for (const cell of document.querySelectorAll('td.numeric, th.numeric')) {
			const row = cell.parentElement;
			if (!row || getComputedStyle(row).display !== 'table-row') continue;
			if (visible(cell) && getComputedStyle(cell).textAlign !== 'right')
				problems.push(`${describe(cell)} is a number that is not right-aligned`);
		}

		const root = getComputedStyle(document.documentElement);
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		// Labels, counts and secondary lines use step 0, .875rem, as in Afallon, and nothing is smaller.
		const minimum = parseFloat(root.fontSize) * 0.875;
		for (let node = walker.nextNode(); node; node = walker.nextNode()) {
			const parent = node.parentElement;
			if (
				!parent ||
				!node.textContent?.trim() ||
				!visible(parent) ||
				parent.closest('.sr-only, script, style, noscript')
			)
				continue;
			const size = parseFloat(getComputedStyle(parent).fontSize);
			if (size < minimum - 0.01)
				problems.push(`${describe(parent)} is ${size}px, below ${minimum}px`);
			// Game text keeps its own punctuation.
			if (!parent.closest('[data-game]') && /,[^\s\d]/.test(parent.innerText ?? ''))
				problems.push(`${describe(parent)} has a comma without a space after it`);
		}
		// Sections stacked in one column share one rhythm, so a reader never sees one gap wider than its neighbours.
		for (const parent of new Set(
			[...document.querySelectorAll('main section')].map((s) => s.parentElement!)
		)) {
			const sections = [...parent.children].filter((c) => c.tagName === 'SECTION' && visible(c));
			if (sections.length < 3) continue;
			const gaps = sections
				.slice(1)
				.map((s, i) =>
					Math.round(s.getBoundingClientRect().top - sections[i].getBoundingClientRect().bottom)
				);
			if (Math.max(...gaps) - Math.min(...gaps) > tolerance)
				problems.push(
					`${describe(parent)} spaces its sections ${[...new Set(gaps)].join(', ')}px apart`
				);
		}
		// The invented page holds a word that fits no picture.
		if (!location.pathname.startsWith('/design'))
			for (const name of document.querySelectorAll('main [data-ui=figure] .name')) {
				const words = document.createTreeWalker(name, NodeFilter.SHOW_TEXT);
				for (let node = words.nextNode(); node; node = words.nextNode())
					for (const word of node.textContent!.matchAll(/[^\s-]+/g)) {
						const range = document.createRange();
						range.setStart(node, word.index);
						range.setEnd(node, word.index + word[0].length);
						if (new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size > 1)
							problems.push(`${describe(name)} breaks inside "${word[0]}"`);
					}
			}
		for (const face of document.querySelectorAll('main td .face')) {
			if (!visible(face)) continue;
			const [inner, row] = [face, face.closest('tr')!].map((e) => e.getBoundingClientRect());
			if (inner.top < row.top - tolerance || inner.bottom > row.bottom + tolerance)
				problems.push(`a face leaves its row ${describe(face.closest('tr')!)}`);
		}
		for (const link of document.querySelectorAll('a[data-preview]')) {
			if (!visible(link) || link.getClientRects().length !== 1) continue;
			const text = document.createRange();
			text.selectNodeContents(link);
			const lines = [...text.getClientRects()];
			// A name that wraps leaves its box wider than its longest line, which no style can prevent.
			if (
				Math.max(...lines.map((rect) => rect.top)) >= Math.min(...lines.map((rect) => rect.bottom))
			)
				continue;
			const right = Math.max(...lines.map((rect) => rect.right));
			if (link.getBoundingClientRect().right - right > 4)
				problems.push(`${describe(link)} reaches past its text`);
		}
		// Every entity name looks one way: a link is underlined in the link colour, with or without its icon, and a
		// name without a page never takes the link colour, so a reader can tell which names lead somewhere. The name
		// under a figure's picture is plain, because the whole figure is the link.
		const sample = document.body.appendChild(document.createElement('a'));
		sample.href = '/';
		const linkColour = getComputedStyle(sample).color;
		sample.remove();
		for (const link of document.querySelectorAll('main a[data-preview]')) {
			if (!visible(link)) continue;
			const underlined = [link, ...link.querySelectorAll('*')].find((element) =>
				getComputedStyle(element).textDecorationLine.includes('underline')
			);
			if (link.matches('.figure-body')) {
				if (underlined || getComputedStyle(link).color === linkColour)
					problems.push(`${describe(link)} is a figure whose name looks like a link in text`);
			} else if (!underlined || getComputedStyle(underlined).color !== linkColour)
				problems.push(`${describe(link)} is not underlined in the link colour`);
		}
		for (const name of document.querySelectorAll('main span[data-kind]')) {
			if (visible(name) && getComputedStyle(name).color === linkColour)
				problems.push(`${describe(name)} has no page but takes the link colour`);
		}
		return problems;
	});
}
