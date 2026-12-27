import { expect, it } from 'vitest';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { voiceGate } from '../../scripts/voice-gate.mjs';

async function page(body, action) {
	const directory = await mkdtemp(join(tmpdir(), 'bloodline-voice-'));
	try {
		await writeFile(
			join(directory, 'index.html'),
			`<!doctype html><html><head><title>A title; with a semicolon</title></head><body>${body}</body></html>`
		);
		await action(directory);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
}

it('accepts plain site text and leaves the title alone', async () => {
	await page('<p>Sold by 90 merchants.</p>', async (directory) => {
		expect((await voiceGate(directory)).pages).toBe(1);
	});
});

it('reads the description that search engines show', async () => {
	const directory = await mkdtemp(join(tmpdir(), 'bloodline-voice-'));
	try {
		await writeFile(
			join(directory, 'index.html'),
			'<!doctype html><html><head><meta name="description" content="Simply every item."></head><body><p>Items</p></body></html>'
		);
		await expect(voiceGate(directory)).rejects.toThrow('Filler');
		// The name of the page is the game's own, whatever words it uses.
		await writeFile(
			join(directory, 'index.html'),
			'<!doctype html><html><head><meta name="description" content="Simply Red Pick is a mace head."></head><body><h1 data-game>Simply Red Pick</h1></body></html>'
		);
		expect((await voiceGate(directory)).pages).toBe(1);
	} finally {
		await rm(directory, { recursive: true, force: true });
	}
});

it.each([
	['a line that announces the page', '<p>84 places, with who and what is there.</p>', 'announce'],
	['filler', '<p>Simply browse the list.</p>', 'Filler'],
	['a cute label', '<h2>Lying around</h2>', 'Cute labels'],
	['a defensive aside', '<p>Items we cannot trace yet.</p>', 'Defensive'],
	['an em dash', '<p>Items \u2014 all of them.</p>', 'dashes'],
	['a semicolon', '<p>Sold by merchants; found in chests.</p>', 'Semicolons']
])('rejects %s in the site text', async (_, body, reason) => {
	await page(body, async (directory) => {
		await expect(voiceGate(directory)).rejects.toThrow(reason);
	});
});

it('accepts armor weight but rejects a loot weight', async () => {
	await page(
		'<p>Armor Weight Reduction: 1.96%</p><p>An armor weight of 3 has no effect.</p><p>12 with less armor, more weight or both.</p>',
		async (directory) => {
			expect((await voiceGate(directory)).pages).toBe(1);
		}
	);
	await page('<p>Each item has a loot weight of 3.</p>', async (directory) => {
		await expect(voiceGate(directory)).rejects.toThrow('Pipeline words');
	});
});

it('accepts picking up an item but rejects a loot table pick', async () => {
	await page('<p>You pick up the crossbow in Squalls End.</p>', async (directory) => {
		expect((await voiceGate(directory)).pages).toBe(1);
	});
	await page('<p>Each crate makes 3 picks.</p>', async (directory) => {
		await expect(voiceGate(directory)).rejects.toThrow('Pipeline words');
	});
});

it('leaves game text marked with data-game alone', async () => {
	await page(
		'<p data-game>"Just toss these at undead!"</p><p>Given in conversation.</p>',
		async (directory) => {
			expect((await voiceGate(directory)).pages).toBe(1);
		}
	);
});
