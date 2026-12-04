// The menu /pool opens, pure: what each step shows. Its state and the data its buttons carry are
// in pool-menu-data.ts.
import type { InlineKeyboardButton, InlineKeyboardMarkup } from 'grammy/types';
import { twoDigits, upcomingHours } from '../kyiv-time';
import { texts } from '../texts';
import {
	encodeCancel,
	encodeMenu,
	type MenuSeats,
	type MenuState,
	type MenuTime,
	menuFor,
	SEAT_ROWS,
	UNSET_TIME,
} from './pool-menu-data';

export interface MenuScreen {
	text: string;
	keyboard: InlineKeyboardMarkup;
}

type Button = InlineKeyboardButton.CallbackButton;

const { games } = texts.pool.menu;
const HOUR_ROWS = [0, 6, 12, 18].map((from) => Array.from({ length: 6 }, (_, i) => from + i));
const MINUTE_ROWS = [0, 30].map((from) => Array.from({ length: 6 }, (_, i) => from + i * 5));
const HOURS_PER_ROW = 3;

/** The game a menu picked, by name. */
export function gameOf(menu: { game: number }): string {
	return games[menu.game] ?? games[0];
}

/**
 * The step a menu is on, with its words and buttons. A complete menu shows the time step again:
 * the taps do that when the hour tapped has passed.
 */
export function menuScreen(state: MenuState, now: number): MenuScreen {
	const { menu } = texts.pool;
	const { author, game, seats, time } = state;
	const cancel: Button = { text: menu.cancelButton, callback_data: encodeCancel(author) };
	const backTo = (previous: MenuState): Button[] => [to(menu.backButton, previous), cancel];
	if (game === undefined) {
		const pick = (name: string, index: number) =>
			to(name, { author, game: index, time: UNSET_TIME });
		return screen(menu.pickGame, [games.map(pick), [cancel]]);
	}
	const name = gameOf({ game });
	if (seats === undefined) {
		const pick = (label: string, chosen: MenuSeats) =>
			to(label, { author, game, seats: chosen, time: UNSET_TIME });
		return screen(menu.pickSeats(name), [
			...SEAT_ROWS.map((row) => row.map((size) => pick(String(size), size))),
			[pick(menu.noLimitButton, 'no-limit')],
			backTo(menuFor(author)),
		]);
	}
	const seatsLabel = texts.pool.card.seats(seats === 'no-limit' ? undefined : seats);
	const at = (next: MenuTime): MenuState => ({ author, game, seats, time: next });
	if (time.kind === 'other') {
		return screen(menu.pickHour(name, seatsLabel), [
			...HOUR_ROWS.map((row) =>
				row.map((hour) => to(twoDigits(hour), at({ kind: 'other-hour', hour }))),
			),
			backTo(at(UNSET_TIME)),
		]);
	}
	if (time.kind === 'other-hour') {
		const { hour } = time;
		return screen(menu.pickMinute(name, seatsLabel, twoDigits(hour)), [
			...MINUTE_ROWS.map((row) =>
				row.map((minute) =>
					to(`:${twoDigits(minute)}`, at({ kind: 'at', time: { hour, minute } })),
				),
			),
			backTo(at({ kind: 'other' })),
		]);
	}
	return screen(menu.pickTime(name, seatsLabel), [
		[to(menu.nowButton, at({ kind: 'now' }))],
		...rowsOf(upcomingHours(now), HOURS_PER_ROW).map((row) =>
			row.map((hour) => to(`${twoDigits(hour)}:00`, at({ kind: 'hour', hour }))),
		),
		[to(menu.otherTimeButton, at({ kind: 'other' }))],
		backTo({ author, game, time: UNSET_TIME }),
	]);
}

function to(text: string, next: MenuState): Button {
	return { text, callback_data: encodeMenu(next) };
}

function screen(text: string, rows: Button[][]): MenuScreen {
	return { text, keyboard: { inline_keyboard: rows } };
}

function rowsOf<T>(items: readonly T[], perRow: number): T[][] {
	const rows: T[][] = [];
	for (let at = 0; at < items.length; at += perRow) rows.push(items.slice(at, at + perRow));
	return rows;
}
