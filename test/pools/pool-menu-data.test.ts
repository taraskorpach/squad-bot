import { describe, expect, it } from 'vitest';
import {
	decodeMenu,
	encodeCancel,
	encodeMenu,
	type MenuState,
} from '../../src/pools/pool-menu-data';

const AUTHOR = 441458421;

const atGame: MenuState = { author: AUTHOR, time: { kind: 'unset' } };
const atSeats: MenuState = { ...atGame, game: 1 };
const atTime: MenuState = { ...atSeats, seats: 8 };
const atHour: MenuState = { ...atTime, time: { kind: 'other' } };
const atMinute: MenuState = { ...atTime, time: { kind: 'other-hour', hour: 21 } };

describe('the menu’s button data', () => {
	it.each([
		['the game step', atGame, `m:${AUTHOR}:-:-:-`],
		['the seats step', atSeats, `m:${AUTHOR}:1:-:-`],
		['the time step', atTime, `m:${AUTHOR}:1:8:-`],
		['no limit', { ...atTime, seats: 'no-limit' }, `m:${AUTHOR}:1:0:-`],
		['the other time’s hour step', atHour, `m:${AUTHOR}:1:8:o`],
		['the minutes for 21', atMinute, `m:${AUTHOR}:1:8:o21`],
		['now', { ...atTime, time: { kind: 'now' } }, `m:${AUTHOR}:1:8:n`],
		['a full hour', { ...atTime, time: { kind: 'hour', hour: 9 } }, `m:${AUTHOR}:1:8:t09`],
		[
			'another time',
			{ ...atTime, time: { kind: 'at', time: { hour: 21, minute: 5 } } },
			`m:${AUTHOR}:1:8:2105`,
		],
	] as const)('carries %s', (_case, state, data) => {
		expect(encodeMenu(state)).toBe(data);
		expect(decodeMenu(data)).toEqual({ kind: 'state', state });
	});

	it('cancels', () => {
		expect(encodeCancel(AUTHOR)).toBe(`m:${AUTHOR}:x`);
		expect(decodeMenu(`m:${AUTHOR}:x`)).toEqual({ kind: 'cancel', author: AUTHOR });
	});

	it.each([
		'p:1:in',
		'hi',
		'm:1',
		`m:${AUTHOR}:2:-:-`,
		`m:${AUTHOR}:1:1:-`,
		`m:${AUTHOR}:1:11:-`,
		`m:${AUTHOR}:1:8:t24`,
		`m:${AUTHOR}:1:8:2160`,
		`m:${AUTHOR}:-:8:-`,
		`m:${AUTHOR}:1:-:n`,
	])('leaves %s alone', (data) => {
		expect(decodeMenu(data)).toBeUndefined();
	});

	it('stays far under Telegram’s 64 bytes, whoever opens it', () => {
		const longest: MenuState = {
			author: Number.MAX_SAFE_INTEGER,
			game: 1,
			seats: 10,
			time: { kind: 'other-hour', hour: 23 },
		};

		expect(new TextEncoder().encode(encodeMenu(longest)).length).toBeLessThanOrEqual(64);
	});
});
