import type { Update, User } from 'grammy/types';
import { type CompleteMenu, encodeMenu, type MenuSeats } from '../../src/pools/pool-menu-data';
import { texts } from '../../src/texts';
import type { RoomStub } from './rooms';
import { freshMessageId, tap, users } from './updates';

/** A pool as a person picks it in the menu: the game by its name, the time as they'd type it. */
export interface PoolChoice {
	by?: User;
	game?: string;
	seats?: MenuSeats;
	/** `now`, or a time such as `21:00`, which follows 🕓 Інший час's rule unless `on` names a day. */
	at?: 'now' | `${number}:${number}`;
	/** A date for the time, such as `2030-11-21`, as 📅 Інший день picks it. */
	on?: `${number}-${number}-${number}`;
}

/**
 * The menu's last tap, which opens the pool it carries: every button carries the choices so far,
 * so one tap is the whole menu. It answers a fresh `/pool`, the message the card replies to, from
 * a fresh menu, since a menu opens one pool.
 */
export function completingTap(choice: PoolChoice = {}): { update: Update; commandId: number } {
	const { by = users.taras, game = 'CS2', seats = 5, at = 'now', on } = choice;
	const commandId = freshMessageId();
	const data = encodeMenu({ author: by.id, game: gameIndex(game), seats, time: timeOf(at, on) });
	const update = tap(data, { from: by, messageId: freshMessageId(), replyTo: commandId });
	return { update, commandId };
}

/** Opens a pool through the menu, at the room's clock; gives the `/pool` id its card replies to. */
export async function openFromMenu(stub: RoomStub, choice: PoolChoice = {}): Promise<number> {
	const { update, commandId } = completingTap(choice);
	await stub.handleUpdate(update);
	return commandId;
}

function gameIndex(name: string): number {
	const games: readonly string[] = texts.pool.menu.games;
	const index = games.indexOf(name);
	if (index === -1) throw new Error(`The menu has no game called ${name}`);
	return index;
}

function timeOf(at: NonNullable<PoolChoice['at']>, on: PoolChoice['on']): CompleteMenu['time'] {
	if (at === 'now') {
		if (on !== undefined) throw new Error('A pool on a day needs a time');
		return { kind: 'now' };
	}
	const [hour = 0, minute = 0] = at.split(':').map(Number);
	if (on === undefined) return { kind: 'at', time: { hour, minute } };
	const [year = 0, month = 0, day = 0] = on.split('-').map(Number);
	return { kind: 'at', time: { hour, minute }, day: { year, month, day } };
}
