import { describe, expect, it } from 'vitest';
import { menuScreen } from '../../src/pools/pool-menu';
import type { MenuState } from '../../src/pools/pool-menu-data';

// Saturday 16.11.2030 in Kyiv, two hours ahead of UTC in winter.
const kyiv = (hour: number, minute = 0) => Date.UTC(2030, 10, 16, hour - 2, minute);
const NOW = kyiv(18, 40);
const AUTHOR = 441458421;

const atGame: MenuState = { author: AUTHOR, time: { kind: 'unset' } };
const atSeats: MenuState = { ...atGame, game: 1 };
const atTime: MenuState = { ...atSeats, seats: 8 };
const atHour: MenuState = { ...atTime, time: { kind: 'other' } };
const atMinute: MenuState = { ...atTime, time: { kind: 'other-hour', hour: 21 } };
const THURSDAY = { year: 2030, month: 11, day: 21 };
const atDays: MenuState = { ...atTime, time: { kind: 'days' } };
const atDay: MenuState = { ...atTime, time: { kind: 'day', day: THURSDAY } };

type Button = { text: string; callback_data: string };

function buttonsOf(state: MenuState, now = NOW): Button[][] {
	return menuScreen(state, now).keyboard.inline_keyboard.map((row) =>
		row.map((button) => button as Button),
	);
}

function labels(state: MenuState, now = NOW): string[][] {
	return buttonsOf(state, now).map((row) => row.map((button) => button.text));
}

function dataOf(state: MenuState, label: string, now = NOW): string | undefined {
	return buttonsOf(state, now)
		.flat()
		.find((button) => button.text === label)?.callback_data;
}

const twoDigits = (value: number): string => String(value).padStart(2, '0');
const hourRow = (from: number): string[] =>
	Array.from({ length: 6 }, (_, index) => twoDigits(from + index));
const BACK_AND_CANCEL = ['← Назад', '✖️ Скасувати'];

describe('menuScreen', () => {
	it('asks for the game first', () => {
		expect(menuScreen(atGame, NOW).text).toBe('🎮 Новий пул — у що граємо?');
		expect(labels(atGame)).toEqual([['CS2', 'Мафія'], ['✖️ Скасувати']]);
		expect(dataOf(atGame, 'Мафія')).toBe(`m:${AUTHOR}:1:-:-`);
		expect(dataOf(atGame, '✖️ Скасувати')).toBe(`m:${AUTHOR}:x`);
	});

	it('asks for the seats, or no limit, and goes back to the game', () => {
		expect(menuScreen(atSeats, NOW).text).toBe('🎮 Мафія — скільки місць?');
		expect(labels(atSeats)).toEqual([
			['2', '3', '4', '5', '6'],
			['7', '8', '9', '10'],
			['∞ Без ліміту'],
			BACK_AND_CANCEL,
		]);
		expect(dataOf(atSeats, '8')).toBe(`m:${AUTHOR}:1:8:-`);
		expect(dataOf(atSeats, '∞ Без ліміту')).toBe(`m:${AUTHOR}:1:0:-`);
		expect(dataOf(atSeats, '← Назад')).toBe(`m:${AUTHOR}:-:-:-`);
	});

	it('asks when: now, the full hours still ahead today, another time or another day', () => {
		expect(menuScreen(atTime, NOW).text).toBe('🎮 Мафія · 8 місць — коли?');
		expect(labels(atTime)).toEqual([
			['Зараз'],
			['19:00', '20:00', '21:00'],
			['22:00', '23:00'],
			['🕓 Інший час', '📅 Інший день'],
			BACK_AND_CANCEL,
		]);
		expect(dataOf(atTime, 'Зараз')).toBe(`m:${AUTHOR}:1:8:n`);
		expect(dataOf(atTime, '21:00')).toBe(`m:${AUTHOR}:1:8:t21`);
		expect(dataOf(atTime, '🕓 Інший час')).toBe(`m:${AUTHOR}:1:8:o`);
		expect(dataOf(atTime, '📅 Інший день')).toBe(`m:${AUTHOR}:1:8:d`);
		expect(dataOf(atTime, '← Назад')).toBe(`m:${AUTHOR}:1:-:-`);
	});

	it('names a pool without a limit, and offers only now and another time after 23:00', () => {
		const late: MenuState = { ...atTime, seats: 'no-limit' };

		expect(menuScreen(late, kyiv(23, 10)).text).toBe('🎮 Мафія · без ліміту — коли?');
		expect(labels(late, kyiv(23, 10))).toEqual([
			['Зараз'],
			['🕓 Інший час', '📅 Інший день'],
			BACK_AND_CANCEL,
		]);
	});

	it('asks for the other time’s hour, then its minutes', () => {
		expect(menuScreen(atHour, NOW).text).toBe('🎮 Мафія · 8 місць — о котрій?');
		expect(labels(atHour)).toEqual([
			hourRow(0),
			hourRow(6),
			hourRow(12),
			hourRow(18),
			BACK_AND_CANCEL,
		]);
		expect(dataOf(atHour, '21')).toBe(`m:${AUTHOR}:1:8:o21`);
		expect(dataOf(atHour, '← Назад')).toBe(`m:${AUTHOR}:1:8:-`);

		expect(menuScreen(atMinute, NOW).text).toBe('🎮 Мафія · 8 місць — о 21:__?');
		expect(labels(atMinute)).toEqual([
			[':00', ':05', ':10', ':15', ':20', ':25'],
			[':30', ':35', ':40', ':45', ':50', ':55'],
			BACK_AND_CANCEL,
		]);
		expect(dataOf(atMinute, ':05')).toBe(`m:${AUTHOR}:1:8:2105`);
		expect(dataOf(atMinute, '← Назад')).toBe(`m:${AUTHOR}:1:8:o`);
	});

	it('asks which day: tomorrow, then the six days after it, and goes back to when', () => {
		expect(menuScreen(atDays, NOW).text).toBe('🎮 Мафія · 8 місць — який день?');
		expect(labels(atDays)).toEqual([
			['Завтра'],
			['пн 18.11', 'вт 19.11', 'ср 20.11'],
			['чт 21.11', 'пт 22.11', 'сб 23.11'],
			BACK_AND_CANCEL,
		]);
		expect(dataOf(atDays, 'Завтра')).toBe(`m:${AUTHOR}:1:8:d20301117`);
		expect(dataOf(atDays, 'чт 21.11')).toBe(`m:${AUTHOR}:1:8:d20301121`);
		expect(dataOf(atDays, '← Назад')).toBe(`m:${AUTHOR}:1:8:-`);
	});

	it('offers a chosen day’s evening, or another time that day, and goes back to the days', () => {
		expect(menuScreen(atDay, NOW).text).toBe('🎮 Мафія · 8 місць · чт 21.11 — коли?');
		expect(labels(atDay)).toEqual([
			['18:00', '19:00', '20:00'],
			['21:00', '22:00', '23:00'],
			['🕓 Інший час'],
			BACK_AND_CANCEL,
		]);
		expect(dataOf(atDay, '21:00')).toBe(`m:${AUTHOR}:1:8:d203011212100`);
		expect(dataOf(atDay, '🕓 Інший час')).toBe(`m:${AUTHOR}:1:8:d20301121o`);
		expect(dataOf(atDay, '← Назад')).toBe(`m:${AUTHOR}:1:8:d`);
	});

	it('asks for a chosen day’s hour, then its minutes, going back a step at a time', () => {
		const atDayHour: MenuState = { ...atTime, time: { kind: 'other', day: THURSDAY } };
		const atDayMinute: MenuState = {
			...atTime,
			time: { kind: 'other-hour', hour: 21, day: THURSDAY },
		};

		expect(menuScreen(atDayHour, NOW).text).toBe('🎮 Мафія · 8 місць · чт 21.11 — о котрій?');
		expect(labels(atDayHour)).toEqual([
			hourRow(0),
			hourRow(6),
			hourRow(12),
			hourRow(18),
			BACK_AND_CANCEL,
		]);
		expect(dataOf(atDayHour, '21')).toBe(`m:${AUTHOR}:1:8:d20301121o21`);
		expect(dataOf(atDayHour, '← Назад')).toBe(`m:${AUTHOR}:1:8:d20301121`);

		expect(menuScreen(atDayMinute, NOW).text).toBe('🎮 Мафія · 8 місць · чт 21.11 — о 21:__?');
		expect(dataOf(atDayMinute, ':05')).toBe(`m:${AUTHOR}:1:8:d203011212105`);
		expect(dataOf(atDayMinute, '← Назад')).toBe(`m:${AUTHOR}:1:8:d20301121o`);
	});

	it('names tomorrow завтра, and a day that has come сьогодні', () => {
		const sunday: MenuState = {
			...atTime,
			time: { kind: 'day', day: { year: 2030, month: 11, day: 17 } },
		};

		expect(menuScreen(sunday, NOW).text).toBe('🎮 Мафія · 8 місць · завтра — коли?');
		expect(menuScreen(sunday, kyiv(24, 10)).text).toBe('🎮 Мафія · 8 місць · сьогодні — коли?');
	});
});
