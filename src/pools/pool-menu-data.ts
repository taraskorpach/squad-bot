// The menu's state and the data its buttons carry, pure. Nothing is stored: every button carries
// the choices made so far, and the step is read off them.
import { type CalendarDay, calendarDay, twoDigits, type WallTime } from '../kyiv-time';
import { texts } from '../texts';

/** A size, or no seat limit. */
export type MenuSeats = number | 'no-limit';

/**
 * The time so far: nothing yet; the seven dates, or a chosen day's step; the other time's hour
 * step, or its minutes step for an hour; or a choice that opens the pool: now, a full hour from
 * the time step, or another time. The other time is today's, or a chosen day's.
 */
export type MenuTime =
	| { kind: 'unset' }
	| { kind: 'days' }
	| { kind: 'day'; day: CalendarDay }
	| { kind: 'other'; day?: CalendarDay }
	| { kind: 'other-hour'; hour: number; day?: CalendarDay }
	| { kind: 'now' }
	| { kind: 'hour'; hour: number }
	| { kind: 'at'; time: WallTime; day?: CalendarDay };

export interface MenuState {
	/** Who sent /pool: the only one whose taps count. */
	author: number;
	/** An index into `texts.pool.menu.games`. */
	game?: number;
	seats?: MenuSeats;
	time: MenuTime;
}

/** A menu with everything its pool needs. */
export interface CompleteMenu extends MenuState {
	game: number;
	seats: MenuSeats;
	time: Extract<MenuTime, { kind: 'now' | 'hour' | 'at' }>;
}

export type MenuTap = { kind: 'cancel'; author: number } | { kind: 'state'; state: MenuState };

export const UNSET_TIME: MenuTime = { kind: 'unset' };

/** The sizes a seat button offers, in the rows the seats step shows them. */
export const SEAT_ROWS = [
	[2, 3, 4, 5, 6],
	[7, 8, 9, 10],
];

const { games } = texts.pool.menu;
const UNSET = '-';
const NO_LIMIT = '0';
// `m:{author}:x`, or `m:{author}:{game}:{seats}:{time}`: far under Telegram's 64 bytes. A chosen
// day's date leads its time, `d20301121`, and only the other time's steps follow it.
const MENU_DATA =
	/^m:(\d{1,16}):(?:x|(-|\d):(-|\d{1,2}):(-|n|d|t\d{2}|(?:d\d{8})?(?:o|o\d{2}|\d{4})|d\d{8}))$/;
const DAY_CODE = /^d(\d{4})(\d{2})(\d{2})/;

/** The menu /pool posts: the game step. */
export function menuFor(author: number): MenuState {
	return { author, time: UNSET_TIME };
}

export function encodeMenu({ author, game, seats, time }: MenuState): string {
	return ['m', author, game ?? UNSET, seatsCode(seats), timeCode(time)].join(':');
}

export function encodeCancel(author: number): string {
	return `m:${author}:x`;
}

/** The menu a button carries; nothing for other data, or for a menu no step leads to. */
export function decodeMenu(data: string): MenuTap | undefined {
	const match = MENU_DATA.exec(data);
	if (!match) return undefined;
	const [, authorText = '', gameText, seatsText = UNSET, timeText = UNSET] = match;
	const author = Number(authorText);
	if (gameText === undefined) return { kind: 'cancel', author };
	const game = gameText === UNSET ? undefined : Number(gameText);
	if (game !== undefined && game >= games.length) return undefined;
	const seats = seatsOf(seatsText);
	const time = timeOf(timeText);
	if (seats === null || time === undefined) return undefined;
	const state: MenuState = {
		author,
		...(game !== undefined && { game }),
		...(seats !== undefined && { seats }),
		time,
	};
	return reachable(state) ? { kind: 'state', state } : undefined;
}

export function isComplete(state: MenuState): state is CompleteMenu {
	const { kind } = state.time;
	return (
		state.game !== undefined &&
		state.seats !== undefined &&
		(kind === 'now' || kind === 'hour' || kind === 'at')
	);
}

/** A step is reached only in order: the seats after the game, the time after the seats. */
function reachable({ game, seats, time }: MenuState): boolean {
	if (seats !== undefined && game === undefined) return false;
	return time.kind === 'unset' || seats !== undefined;
}

function seatsCode(seats: MenuSeats | undefined): string {
	if (seats === undefined) return UNSET;
	return seats === 'no-limit' ? NO_LIMIT : String(seats);
}

/** Unset, a size or no limit; `null` for a size no seat button offers. */
function seatsOf(code: string): MenuSeats | undefined | null {
	if (code === UNSET) return undefined;
	if (code === NO_LIMIT) return 'no-limit';
	const size = Number(code);
	return SEAT_ROWS.flat().includes(size) ? size : null;
}

/** The time's day first, when it has one, then its step. */
function timeCode(time: MenuTime): string {
	const day = 'day' in time && time.day !== undefined ? dayCode(time.day) : '';
	return day + stepCode(time);
}

function stepCode(time: MenuTime): string {
	switch (time.kind) {
		case 'unset':
			return UNSET;
		case 'now':
			return 'n';
		case 'days':
			return 'd';
		case 'day':
			return '';
		case 'hour':
			return `t${twoDigits(time.hour)}`;
		case 'other':
			return 'o';
		case 'other-hour':
			return `o${twoDigits(time.hour)}`;
		case 'at':
			return `${twoDigits(time.time.hour)}${twoDigits(time.time.minute)}`;
	}
}

function dayCode({ year, month, day }: CalendarDay): string {
	return `d${year}${twoDigits(month)}${twoDigits(day)}`;
}

/** The time a code carries: its day's date, read once, then its step. No date, no time. */
function timeOf(code: string): MenuTime | undefined {
	const dated = DAY_CODE.exec(code);
	if (!dated) return stepOf(code);
	const [prefix = '', year, month, date] = dated;
	const day = calendarDay(Number(year), Number(month), Number(date));
	if (day === undefined) return undefined;
	const step = code.slice(prefix.length);
	return step === '' ? { kind: 'day', day } : stepOf(step, day);
}

/** A step, today's or a chosen day's: after a day, `MENU_DATA` lets only the other time's by. */
function stepOf(code: string, day?: CalendarDay): MenuTime | undefined {
	const on = day === undefined ? {} : { day };
	if (code === UNSET) return UNSET_TIME;
	if (code === 'n') return { kind: 'now' };
	if (code === 'd') return { kind: 'days' };
	if (code === 'o') return { kind: 'other', ...on };
	if (code.startsWith('o') || code.startsWith('t')) {
		const hour = hourOf(code.slice(1));
		if (hour === undefined) return undefined;
		return code.startsWith('o') ? { kind: 'other-hour', hour, ...on } : { kind: 'hour', hour };
	}
	const hour = hourOf(code.slice(0, 2));
	const minute = Number(code.slice(2));
	if (hour === undefined || minute > 59) return undefined;
	return { kind: 'at', time: { hour, minute }, ...on };
}

function hourOf(text: string): number | undefined {
	const hour = Number(text);
	return hour <= 23 ? hour : undefined;
}
