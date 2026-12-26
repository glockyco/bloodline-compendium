import type { ItemPage } from '../site-data.js';

/**
 * Whether an item's page opens with its picture beside the name and figures and continues without boxes. Weapon parts
 * and materials do. Other kinds keep the game card beside their sections until their own layout is chosen.
 */
export const isOpenLayout = (item: Pick<ItemPage, 'category'>) =>
	item.category.slug === 'weapon-part' || item.category.slug === 'material';
