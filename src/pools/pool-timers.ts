// The pools table is the alarm's schedule: what each pool is owed, and when. No jobs table, so a
// closed pool owes nothing but taking its card down, and nothing needs cancelling.
import { nextMidnight } from '../kyiv-time';
import { startLabel } from './pool-format';
import type { Pool } from './pool-store';
import { TIMER_BACKOFF_MS } from './timer-store';

export type TimerAction = 'post-card' | 'start-ping' | 'close' | 'unpin';

type DueTime = { action: TimerAction; at: number };

/** A failing action is tried at once, then after each backoff, then given up. */
const TRIES = TIMER_BACKOFF_MS.length + 1;

/** The actions due now for a pool, in the order the alarm runs them. */
export function dueActions(pool: Pool, now: number): TimerAction[] {
	return dueTimes(pool)
		.filter(({ at }) => at <= now)
		.map(({ action }) => action);
}

/**
 * The next moment the alarm has work: the earliest due action over the pools, or the Kyiv
 * midnight that changes an open card's day label. None while no pool is owed anything.
 */
export function nextDue(pools: readonly Pool[], now: number): number | undefined {
	const times = pools.flatMap((pool) => [
		...dueTimes(pool).map(({ at }) => at),
		...[nextRelabel(pool, now)].filter((at) => at !== undefined),
	]);
	return times.length > 0 ? Math.min(...times) : undefined;
}

/** When each action falls due. A failed action's retry holds back the whole pool. */
function dueTimes(pool: Pool): DueTime[] {
	const due = pool.status === 'open' ? openPoolTimes(pool) : closedPoolTimes(pool);
	const retryAt = pool.timerRetryAt;
	return retryAt === undefined
		? due
		: due.map(({ action, at }) => ({ action, at: Math.max(at, retryAt) }));
}

function openPoolTimes(pool: Pool): DueTime[] {
	const due: DueTime[] = [];
	if (pool.messageId === undefined && pool.timerAttempts < TRIES) {
		due.push({ action: 'post-card', at: pool.openedAt });
	}
	if (pool.startsAt !== undefined && !pool.startPinged) {
		due.push({ action: 'start-ping', at: pool.startsAt });
	}
	due.push({ action: 'close', at: pool.closesAt });
	return due;
}

/** A closed pool whose card is still pinned owes one thing, at once: taking the card down. */
function closedPoolTimes(pool: Pool): DueTime[] {
	return pool.pinned ? [{ action: 'unpin', at: pool.openedAt }] : [];
}

/**
 * The first midnight ahead, before the pool closes, at which an open card's day label changes: a
 * card days ahead keeps `сб 05.12` until the night it turns `завтра`.
 */
function nextRelabel(pool: Pool, now: number): number | undefined {
	if (pool.status !== 'open' || pool.messageId === undefined) return undefined;
	const label = startLabel(pool.startsAt, now);
	for (
		let midnight = nextMidnight(now);
		midnight < pool.closesAt;
		midnight = nextMidnight(midnight)
	) {
		if (startLabel(pool.startsAt, midnight) !== label) return midnight;
	}
	return undefined;
}
