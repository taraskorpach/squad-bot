import { describe, expect, it } from 'vitest';
import {
	type Answer,
	answer,
	closingTime,
	draw,
	drawRefusal,
	lineupOf,
	startOfTime,
	startOn,
} from '../../src/pools/pool-rules';

describe('draw', () => {
	const plays = [1, 2, 3, 4, 5, 6].map((userId) => ({
		userId,
		choice: 'play' as const,
		rank: userId,
		answeredAt: userId,
	}));

	it('keeps the line as it was when every pick takes the first in line', () => {
		expect(draw(5, plays, () => 0)).toMatchObject({ squad: [1, 2, 3, 4, 5], bench: [6] });
	});

	it('puts the drawn first and the rest after, each in the order they joined', () => {
		const result = draw(5, plays, () => 0.99);

		expect(result.squad).toEqual([2, 3, 4, 5, 6]);
		expect(result.bench).toEqual([1]);
		expect(result.answers.map(({ userId, rank }) => [userId, rank])).toEqual([
			[2, 1],
			[3, 2],
			[4, 3],
			[5, 4],
			[6, 5],
			[1, 6],
		]);
	});

	it('draws among plays only, and leaves passes as they were', () => {
		const answers = [
			...plays.slice(0, 3),
			{ userId: 9, choice: 'pass' as const, rank: 0, answeredAt: 9 },
		];

		expect(draw(2, answers, () => 0).answers.map(({ userId }) => userId)).toEqual([1, 2, 3]);
	});
});

describe('drawRefusal', () => {
	const lineup = { players: [1, 2], bench: [3], passed: [4], unanswered: [5] };

	it.each([
		['used, once the draw happened', true, lineup, 1, 'used'],
		['not playing, for someone who passed', false, lineup, 4, 'not-playing'],
		['not playing, for someone who never answered', false, lineup, 5, 'not-playing'],
		['bench-empty, with nobody to swap', false, { ...lineup, bench: [] }, 1, 'bench-empty'],
		['none, for a player while the bench waits', false, lineup, 3, undefined],
	] as const)('is %s', (_case, drawn, shown, userId, refusal) => {
		expect(drawRefusal(drawn, shown, userId)).toBe(refusal);
	});
});

describe('closingTime', () => {
	const HOUR = 60 * 60 * 1000;

	it('is three hours after the start, or after the opening for a pool now', () => {
		expect(closingTime(1_000, 5 * HOUR)).toBe(8 * HOUR);
		expect(closingTime(1_000, undefined)).toBe(1_000 + 3 * HOUR);
	});
});

describe('startOfTime', () => {
	// Kyiv is two hours ahead of UTC in winter.
	const kyiv = (day: number, hour: number, minute = 0) => Date.UTC(2026, 10, day, hour - 2, minute);

	it.each([
		['later today', { hour: 21, minute: 0 }, kyiv(16, 20), kyiv(16, 21)],
		[
			'tomorrow once today’s has passed by an hour or more',
			{ hour: 21, minute: 0 },
			kyiv(16, 22, 30),
			kyiv(17, 21),
		],
		['tomorrow, for an early time picked late', { hour: 1, minute: 0 }, kyiv(16, 23), kyiv(17, 1)],
		['tomorrow, exactly an hour after', { hour: 20, minute: 0 }, kyiv(16, 21), kyiv(17, 20)],
	])('starts %s', (_case, time, now, start) => {
		expect(startOfTime(time, now)).toBe(start);
	});

	it.each([
		['minutes after the time', { hour: 21, minute: 0 }, kyiv(16, 21, 5)],
		['at the time itself', { hour: 21, minute: 0 }, kyiv(16, 21)],
		['just after midnight, for a time late yesterday', { hour: 23, minute: 45 }, kyiv(17, 0, 10)],
	])('is now %s: under an hour past means now', (_case, time, now) => {
		expect(startOfTime(time, now)).toBeUndefined();
	});

	it('starts 03:30 at 04:30 on the spring-forward night', () => {
		const now = Date.UTC(2026, 2, 29, 0); // 02:00 in Kyiv
		expect(startOfTime({ hour: 3, minute: 30 }, now)).toBe(Date.UTC(2026, 2, 29, 1, 30));
	});

	it('starts 03:30 at the first of the two on the autumn night', () => {
		const now = Date.UTC(2026, 9, 24, 23); // 02:00 in Kyiv, summer time
		expect(startOfTime({ hour: 3, minute: 30 }, now)).toBe(Date.UTC(2026, 9, 25, 0, 30));
	});
});

describe('startOn', () => {
	// 16.11.2026 in Kyiv, two hours ahead of UTC in winter.
	const kyiv = (day: number, hour: number, minute = 0) => Date.UTC(2026, 10, day, hour - 2, minute);
	const on = (day: number) => ({ year: 2026, month: 11, day });
	const at = (hour: number, minute = 0) => ({ hour, minute });

	it('is the moment the time names on that day, today or up to a week ahead', () => {
		expect(startOn(on(16), at(21), kyiv(16, 18, 40))).toBe(kyiv(16, 21));
		expect(startOn(on(17), at(0, 30), kyiv(16, 23, 50))).toBe(kyiv(17, 0, 30));
		expect(startOn(on(23), at(21), kyiv(16, 18, 40))).toBe(kyiv(23, 21));
	});

	it('has passed once the clock reaches it', () => {
		expect(startOn(on(16), at(19), kyiv(16, 20, 10))).toBe('passed');
		expect(startOn(on(16), at(21), kyiv(16, 21))).toBe('passed');
		expect(startOn(on(16), at(23, 45), kyiv(17, 0, 10))).toBe('passed');
	});

	it('takes no day further than a week ahead', () => {
		expect(startOn(on(24), at(0), kyiv(16, 23, 59))).toBe('passed');
	});

	it('counts the days by the calendar across the spring clock change', () => {
		const now = Date.UTC(2026, 2, 27, 10); // 12:00 in Kyiv on 27.03, still winter time

		expect(startOn({ year: 2026, month: 3, day: 30 }, at(21), now)).toBe(Date.UTC(2026, 2, 30, 18));
	});
});

const play = (userId: number, rank: number, answeredAt = rank): Answer => ({
	userId,
	choice: 'play',
	rank,
	answeredAt,
});
const pass = (userId: number, answeredAt: number, rank = 0): Answer => ({
	userId,
	choice: 'pass',
	rank,
	answeredAt,
});

describe('lineupOf', () => {
	it('seats plays by rank, benches the rest, lists passes by when they came and the silent', () => {
		const answers = [play(3, 5), play(1, 1), pass(7, 20), play(2, 2), pass(6, 10), play(4, 9)];

		expect(lineupOf(3, answers, [1, 2, 3, 4, 5, 6, 7, 8])).toEqual({
			players: [1, 2, 3],
			bench: [4],
			maybe: [],
			passed: [6, 7],
			unanswered: [5, 8],
		});
	});

	it('leaves the bench empty while seats are free', () => {
		expect(lineupOf(5, [play(1, 1)], [1, 2])).toEqual({
			players: [1],
			bench: [],
			maybe: [],
			passed: [],
			unanswered: [2],
		});
	});
});

describe('answer', () => {
	const pool = { size: 2, squadAnnounced: false };

	it('seats a newcomer at the end of the line while a seat is free', () => {
		expect(answer(pool, [play(1, 1)], 2, 'play', 50)).toEqual({
			write: play(2, 2, 50),
			outcome: 'squad',
			movedUp: [],
			squadCompleted: true,
		});
	});

	it('benches a newcomer once the squad is full, and says where on the bench', () => {
		const full = { size: 2, squadAnnounced: true };

		expect(answer(full, [play(1, 1), play(2, 2), play(3, 3)], 4, 'play', 60)).toEqual({
			write: play(4, 4, 60),
			outcome: 'bench',
			benchPlace: 2,
			movedUp: [],
			squadCompleted: false,
		});
	});

	it('sends someone who passed and comes back to the end of the line', () => {
		const answers = [play(1, 1), pass(2, 5, 2), play(3, 3)];

		expect(answer(pool, answers, 2, 'play', 70)).toMatchObject({
			write: play(2, 4, 70),
			outcome: 'bench',
			benchPlace: 1,
		});
	});

	it('changes nothing for the same answer twice', () => {
		expect(answer(pool, [play(1, 1)], 1, 'play', 80)).toEqual({
			outcome: 'already-in',
			movedUp: [],
			squadCompleted: false,
		});
		expect(answer(pool, [pass(2, 5)], 2, 'pass', 80)).toEqual({
			outcome: 'already-passed',
			movedUp: [],
			squadCompleted: false,
		});
	});

	it('moves the bench head up when a player passes, and leaves the passer out of it', () => {
		const full = { size: 2, squadAnnounced: true };
		const answers = [play(1, 1), play(2, 2), play(3, 3), play(4, 4)];

		expect(answer(full, answers, 1, 'pass', 90)).toEqual({
			write: pass(1, 90, 1),
			outcome: 'passed',
			movedUp: [3],
			squadCompleted: false,
		});
	});

	it('moves nobody when a bench member passes', () => {
		const full = { size: 2, squadAnnounced: true };
		const answers = [play(1, 1), play(2, 2), play(3, 3), play(4, 4)];

		expect(answer(full, answers, 3, 'pass', 90).movedUp).toEqual([]);
	});

	it('takes a pass from someone who never answered', () => {
		expect(answer(pool, [play(1, 1)], 5, 'pass', 95)).toEqual({
			write: pass(5, 95),
			outcome: 'passed',
			movedUp: [],
			squadCompleted: false,
		});
	});

	it('completes the squad only the first time it fills', () => {
		const refilled = { size: 2, squadAnnounced: true };

		expect(answer(pool, [play(1, 1)], 2, 'play', 99).squadCompleted).toBe(true);
		expect(answer(refilled, [play(1, 1), pass(2, 5, 2)], 3, 'play', 99).squadCompleted).toBe(false);
	});
});

describe('a pool without a seat limit', () => {
	const answers = [play(1, 1), play(2, 2), pass(3, 3), play(4, 4)];

	it('seats every play and benches nobody', () => {
		expect(lineupOf(undefined, answers, [1, 2, 3, 4, 5])).toEqual({
			players: [1, 2, 4],
			bench: [],
			maybe: [],
			passed: [3],
			unanswered: [5],
		});
	});

	it('seats a newcomer at once, and never completes a squad', () => {
		expect(answer({ size: undefined, squadAnnounced: false }, answers, 9, 'play', 50)).toEqual({
			write: play(9, 5, 50),
			outcome: 'squad',
			movedUp: [],
			squadCompleted: false,
		});
	});

	it('draws everyone into the squad', () => {
		expect(draw(undefined, answers, () => 0)).toMatchObject({ squad: [1, 2, 4], bench: [] });
	});
});

describe('a maybe', () => {
	const maybe = (userId: number, answeredAt: number, rank = 0): Answer => ({
		userId,
		choice: 'maybe',
		rank,
		answeredAt,
	});

	it('holds no seat, and is listed in the order it came', () => {
		const answers = [play(1, 1), maybe(2, 20), play(3, 2), maybe(4, 10), pass(5, 30)];

		expect(lineupOf(2, answers, [1, 2, 3, 4, 5, 6])).toEqual({
			players: [1, 3],
			bench: [],
			maybe: [4, 2],
			passed: [5],
			unanswered: [6],
		});
	});

	it('takes a player out of the squad, keeping the rank, and the bench head moves up', () => {
		const pool = { size: 2, squadAnnounced: true };

		expect(answer(pool, [play(1, 1), play(2, 2), play(3, 3)], 1, 'maybe', 50)).toEqual({
			write: maybe(1, 50, 1),
			outcome: 'maybe',
			movedUp: [3],
			squadCompleted: false,
		});
	});

	it('says so when given twice', () => {
		expect(answer({ size: 2, squadAnnounced: false }, [maybe(1, 10)], 1, 'maybe', 50)).toEqual({
			outcome: 'already-maybe',
			movedUp: [],
			squadCompleted: false,
		});
	});

	it('joins the end of the line on Граю', () => {
		const answers = [play(1, 1), maybe(2, 10)];

		expect(answer({ size: 2, squadAnnounced: false }, answers, 2, 'play', 50)).toMatchObject({
			write: play(2, 2, 50),
			outcome: 'squad',
		});
	});
});
