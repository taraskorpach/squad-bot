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
const THURSDAY = { year: 2030, month: 11, day: 21 };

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
		['the seven dates', { ...atTime, time: { kind: 'days' } }, `m:${AUTHOR}:1:8:d`],
		[
			'a chosen day',
			{ ...atTime, time: { kind: 'day', day: THURSDAY } },
			`m:${AUTHOR}:1:8:d20301121`,
		],
		[
			'the day’s hour step',
			{ ...atTime, time: { kind: 'other', day: THURSDAY } },
			`m:${AUTHOR}:1:8:d20301121o`,
		],
		[
			'the day’s minutes for 21',
			{ ...atTime, time: { kind: 'other-hour', hour: 21, day: THURSDAY } },
			`m:${AUTHOR}:1:8:d20301121o21`,
		],
		[
			'a time on that day',
			{ ...atTime, time: { kind: 'at', time: { hour: 21, minute: 5 }, day: THURSDAY } },
			`m:${AUTHOR}:1:8:d203011212105`,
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
		`m:${AUTHOR}:1:-:d`,
		`m:${AUTHOR}:1:8:d20300230`,
		`m:${AUTHOR}:1:8:d20301301o`,
		`m:${AUTHOR}:1:8:d20301100`,
		`m:${AUTHOR}:1:8:d2030112`,
		`m:${AUTHOR}:1:8:d20301121n`,
		`m:${AUTHOR}:1:8:d20301121t21`,
		`m:${AUTHOR}:1:8:d20301121o24`,
		`m:${AUTHOR}:1:8:d203011212160`,
	])('leaves %s alone', (data) => {
		expect(decodeMenu(data)).toBeUndefined();
	});

	it('stays far under Telegram’s 64 bytes, whoever opens it', () => {
		const longest: MenuState = {
			author: 9092183208,
			game: 1,
			seats: 10,
			time: { kind: 'at', time: { hour: 21, minute: 30 }, day: THURSDAY },
		};
		const bytes = (state: MenuState): number => new TextEncoder().encode(encodeMenu(state)).length;

		expect(encodeMenu(longest)).toBe('m:9092183208:1:10:d203011212130');
		expect(decodeMenu('m:9092183208:1:10:d203011212130')).toEqual({
			kind: 'state',
			state: longest,
		});
		expect(bytes(longest)).toBe(31);
		expect(bytes({ ...longest, author: Number.MAX_SAFE_INTEGER })).toBeLessThanOrEqual(64);
	});
});
