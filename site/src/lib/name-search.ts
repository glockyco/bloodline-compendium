// Preserve exact spelling as the strongest signal. Some distinct items differ by one apostrophe.
export function searchKey(text: string): string {
	return text.normalize('NFKC').toLowerCase().replaceAll('’', "'").trim().replace(/\s+/gu, ' ');
}

/** Alternate spellings of a normalized name. Preserve words, version numbers and symbols like +. */
export function nameForms(key: string): string[] {
	if (!key) return [];
	if (!/['"“”():‐‑–—-]/u.test(key)) return [key];
	const plain = key
		.replace(/['"“”]/gu, '')
		.replace(/[():]/gu, ' ')
		.replace(/[‐‑–—]/gu, '-');
	const forms = [plain.replaceAll('-', ' ')];
	if (plain.includes('-')) forms.push(plain.replace(/ *- */gu, ''));
	return [...new Set(forms.map((text) => text.trim().replace(/\s+/gu, ' ')).filter(Boolean))];
}
