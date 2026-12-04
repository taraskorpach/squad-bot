// The menu /pool opens, pure: what each step shows. Its state and the data its buttons carry are
// in pool-menu-data.ts.
import type { InlineKeyboardButton, InlineKeyboardMarkup } from 'grammy/types';
import {
	type CalendarDay,
	daysAfter,
	daysBetween,
	kyivDay,
	twoDigits,
	upcomingHours,
} from '../kyiv-time';
import { texts } from '../texts';
import { weekdayDate } from './pool-format';
import {
	type CompleteMenu,
	encodeCancel,
	encodeMenu,
	type MenuSeats,
	type MenuState,
	type MenuTime,
	menuFor,
	SEAT_ROWS,
	UNSET_TIME,
} from './pool-menu-data';
import { DAYS_AHEAD } from './pool-rules';

export interface MenuScreen {
	text: string;
	keyboard: InlineKeyboardMarkup;
}

type Button = InlineKeyboardButton.CallbackButton;

/** A menu past its seats: what every time step builds on. */
type Seated = Omit<CompleteMenu, 'time'>;

const { games } = texts.pool.menu;
const HOUR_ROWS = [0, 6, 12, 18].map((from) => Array.from({ length: 6 }, (_, i) => from + i));
const MINUTE_ROWS = [0, 30].map((from) => Array.from({ length: 6 }, (_, i) => from + i * 5));
const EVENING_HOURS = [18, 19, 20, 21, 22, 23];
const PER_ROW = 3;

/** The game a menu picked, by name. */
export function gameOf(menu: { game: number }): string {
	return games[menu.game] ?? games[0];
}

/**
 * The step a menu is on, with its words and buttons. A complete menu has no step of its own and
 * shows the time step.
 */
export function menuScreen(state: MenuState, now: number): MenuScreen {
	const { author, game, seats, time } = state;
	if (game === undefined) return gameStep(author);
	if (seats === undefined) return seatsStep(author, game);
	const seated = { author, game, seats };
	switch (time.kind) {
		case 'days':
			return daysStep(seated, now);
		case 'day':
			return dayStep(seated, time.day, now);
		case 'other':
			return hourStep(seated, time.day, now);
		case 'other-hour':
			return minuteStep(seated, time.hour, time.day, now);
		default:
			return whenStep(seated, now);
	}
}

function gameStep(author: number): MenuScreen {
	const pick = (name: string, index: number) => to(name, { author, game: index, time: UNSET_TIME });
	return screen(texts.pool.menu.pickGame, [games.map(pick), [cancelButton(author)]]);
}

function seatsStep(author: number, game: number): MenuScreen {
	const { menu } = texts.pool;
	const pick = (label: string, seats: MenuSeats) =>
		to(label, { author, game, seats, time: UNSET_TIME });
	return screen(menu.pickSeats(gameOf({ game })), [
		...SEAT_ROWS.map((row) => row.map((size) => pick(String(size), size))),
		[pick(menu.noLimitButton, 'no-limit')],
		backAndCancel(menuFor(author)),
	]);
}

/** When: now, the full hours still ahead today, another time, or another day. */
function whenStep(seated: Seated, now: number): MenuScreen {
	const { menu } = texts.pool;
	const pick = (label: string, time: MenuTime) => to(label, { ...seated, time });
	const hours = upcomingHours(now).map((hour) =>
		pick(`${twoDigits(hour)}:00`, { kind: 'hour', hour }),
	);
	return screen(menu.pickTime(gameOf(seated), soFar(seated, undefined, now)), [
		[pick(menu.nowButton, { kind: 'now' })],
		...rowsOf(hours, PER_ROW),
		[pick(menu.otherTimeButton, { kind: 'other' }), pick(menu.otherDayButton, { kind: 'days' })],
		backAndCancel({ author: seated.author, game: seated.game, time: UNSET_TIME }),
	]);
}

/** Tomorrow, then the six days after it. */
function daysStep(seated: Seated, now: number): MenuScreen {
	const { menu } = texts.pool;
	const pick = (label: string, day: CalendarDay) =>
		to(label, { ...seated, time: { kind: 'day', day } });
	const days = daysAfter(now, DAYS_AHEAD);
	const later = days.slice(1).map((day) => pick(weekdayDate(day), day));
	return screen(menu.pickDay(gameOf(seated), soFar(seated, undefined, now)), [
		days.slice(0, 1).map((day) => pick(menu.tomorrowButton, day)),
		...rowsOf(later, PER_ROW),
		backAndCancel({ ...seated, time: UNSET_TIME }),
	]);
}

/** A chosen day: its evening's full hours, or another time that day. */
function dayStep(seated: Seated, day: CalendarDay, now: number): MenuScreen {
	const { menu } = texts.pool;
	const pick = (label: string, time: MenuTime) => to(label, { ...seated, time });
	const hours = EVENING_HOURS.map((hour) =>
		pick(`${twoDigits(hour)}:00`, { kind: 'at', time: { hour, minute: 0 }, day }),
	);
	return screen(menu.pickTime(gameOf(seated), soFar(seated, day, now)), [
		...rowsOf(hours, PER_ROW),
		[pick(menu.otherTimeButton, { kind: 'other', day })],
		backAndCancel({ ...seated, time: { kind: 'days' } }),
	]);
}

/** The other time's hour, today's or a chosen day's. */
function hourStep(seated: Seated, day: CalendarDay | undefined, now: number): MenuScreen {
	const on = day === undefined ? {} : { day };
	const pick = (hour: number) =>
		to(twoDigits(hour), { ...seated, time: { kind: 'other-hour', hour, ...on } });
	const back: MenuTime = day === undefined ? UNSET_TIME : { kind: 'day', day };
	return screen(texts.pool.menu.pickHour(gameOf(seated), soFar(seated, day, now)), [
		...HOUR_ROWS.map((row) => row.map(pick)),
		backAndCancel({ ...seated, time: back }),
	]);
}

/** The minutes of the other time's hour. */
function minuteStep(
	seated: Seated,
	hour: number,
	day: CalendarDay | undefined,
	now: number,
): MenuScreen {
	const on = day === undefined ? {} : { day };
	const pick = (minute: number) =>
		to(`:${twoDigits(minute)}`, { ...seated, time: { kind: 'at', time: { hour, minute }, ...on } });
	const text = texts.pool.menu.pickMinute(gameOf(seated), soFar(seated, day, now), twoDigits(hour));
	return screen(text, [
		...MINUTE_ROWS.map((row) => row.map(pick)),
		backAndCancel({ ...seated, time: { kind: 'other', ...on } }),
	]);
}

/** What a header says is chosen: the seats, then the day once there is one. */
function soFar({ seats }: Seated, day: CalendarDay | undefined, now: number): string {
	const label = texts.pool.card.seats(seats === 'no-limit' ? undefined : seats);
	return texts.pool.menu.chosen(label, day && dayLabel(day, now));
}

/** A chosen day in a header: сьогодні, завтра, or `сб 05.12`. */
function dayLabel(day: CalendarDay, now: number): string {
	const { menu } = texts.pool;
	const ahead = daysBetween(kyivDay(now), day);
	if (ahead === 0) return menu.today;
	if (ahead === 1) return menu.tomorrow;
	return weekdayDate(day);
}

function to(text: string, next: MenuState): Button {
	return { text, callback_data: encodeMenu(next) };
}

function cancelButton(author: number): Button {
	return { text: texts.pool.menu.cancelButton, callback_data: encodeCancel(author) };
}

function backAndCancel(previous: MenuState): Button[] {
	return [to(texts.pool.menu.backButton, previous), cancelButton(previous.author)];
}

function screen(text: string, rows: Button[][]): MenuScreen {
	return { text, keyboard: { inline_keyboard: rows } };
}

function rowsOf<T>(items: readonly T[], perRow: number): T[][] {
	const rows: T[][] = [];
	for (let at = 0; at < items.length; at += perRow) rows.push(items.slice(at, at + perRow));
	return rows;
}
