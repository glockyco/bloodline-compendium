import {
	autoUpdate,
	computePosition,
	flip,
	offset,
	shift,
	size,
	type ReferenceElement
} from '@floating-ui/dom';

const padding = 12;
const gap = 10;

/**
 * Keeps an open tooltip in the viewport as its trigger, content or viewport changes. A tooltip opens below its
 * trigger and ends with it, or starts with it where the trigger sits at the start of its line, such as a label.
 */
export function placeTooltip(
	anchor: ReferenceElement,
	panel: HTMLElement,
	beside = false,
	start = false
): () => void {
	let active = true;
	const stop = autoUpdate(anchor, panel, () => {
		// Let flip measure the panel's natural height before it sizes the chosen side.
		panel.style.removeProperty('--floating-max-height');
		const box = anchor.getBoundingClientRect();
		const width = panel.offsetWidth + gap + padding;
		const right = document.documentElement.clientWidth - box.right;
		let placement: 'right-start' | 'left-start' | 'bottom-end' | 'bottom-start' = start
			? 'bottom-start'
			: 'bottom-end';
		if (beside && right >= width) placement = 'right-start';
		else if (beside && box.left >= width) placement = 'left-start';
		void computePosition(anchor, panel, {
			placement,
			strategy: 'fixed',
			middleware: [
				offset(gap),
				flip({ padding, crossAxis: false }),
				shift({ padding }),
				size({
					padding,
					apply({ availableHeight }) {
						panel.style.setProperty('--floating-max-height', `${Math.max(0, availableHeight)}px`);
					}
				})
			]
		}).then(({ x, y }) => {
			if (!active) return;
			panel.style.left = `${x}px`;
			panel.style.top = `${y}px`;
			panel.style.visibility = 'visible';
		});
	});
	return () => {
		active = false;
		stop();
	};
}

/**
 * Measures the line of link content, not the larger grid area or row the link may fill.
 */
export function linkLine(link: HTMLElement, pointerY: () => number | null): ReferenceElement {
	const content = document.createRange();
	content.selectNodeContents(link);
	return {
		contextElement: link,
		getBoundingClientRect() {
			const rects = content.getClientRects();
			const at = pointerY();
			let line: DOMRect | undefined;
			let y = 0;
			for (const rect of rects) {
				if (!rect.width || !rect.height) continue;
				if (at != null && at >= rect.top && at <= rect.bottom) {
					line = rect;
					y = at;
					break;
				}
				if (!line) {
					line = rect;
					y = rect.top + rect.height / 2;
				}
			}
			if (!line) return link.getBoundingClientRect();
			let { left, right, top, bottom } = line;
			for (const rect of rects) {
				if (!rect.width || y < rect.top || y > rect.bottom) continue;
				left = Math.min(left, rect.left);
				right = Math.max(right, rect.right);
				top = Math.min(top, rect.top);
				bottom = Math.max(bottom, rect.bottom);
			}
			return new DOMRect(left, top, right - left, bottom - top);
		}
	};
}
