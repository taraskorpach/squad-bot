import { describe, expect, it } from 'vitest';
import {
	type CalendarDay,
	calendarDay,
	clockTime,
	dayAndMonth,
	dayAndMonthOf,
	daysAfter,
	daysBetween,
	daysFrom,
	fullDate,
	instantOn,
	kyivDay,
	nextMidnight,
	occurrencesAround,
	sameYear,
	upcomingHours,
	weekdayOf,
} from '../src/kyiv-time';

// Kyiv is UTC+2 in winter and UTC+3 in summer; summer time runs 31.03.2030 to 27.10.2030.
const date = (year: number, month: number, day: number): CalendarDay => ({ year, month, day });
const week = (from: CalendarDay, count = 7): CalendarDay[] =>
	Array.from({ length: count }, (_, index) => {
		const next = new Date(Date.UTC(from.year, from.month - 1, from.day + index));
		return date(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate());
	});

describe('the Kyiv calendar', () => {
	it('names the Kyiv date of an instant that UTC still puts on the day before', () => {
		// 01:30 in Kyiv on 17.11.2030 is 23:30 UTC on the 16th.
		expect(kyivDay(Date.UTC(2030, 10, 16, 23, 30))).toEqual(date(2030, 11, 17));
	});

	it.each([
		['from 23:30 before the spring change', Date.UTC(2030, 2, 30, 21, 30), date(2030, 3, 31)],
		[
			'from 00:30 the day before the autumn change',
			Date.UTC(2030, 9, 25, 21, 30),
			date(2030, 10, 27),
		],
		['from 01:30, while UTC says yesterday', Date.UTC(2030, 10, 16, 23, 30), date(2030, 11, 18)],
	])('lists the seven dates after today %s, none skipped or doubled', (_case, now, first) => {
		expect(daysAfter(now, 7)).toEqual(week(first));
	});

	it('tells the weekday of a date, Monday first', () => {
		expect([16, 17, 18].map((day) => weekdayOf(date(2030, 11, day)))).toEqual([6, 7, 1]);
	});

	it.each([
		[
			'on a winter evening',
			date(2030, 11, 21),
			{ hour: 21, minute: 0 },
			Date.UTC(2030, 10, 21, 19),
		],
		[
			'an hour later in the spring-forward gap',
			date(2030, 3, 31),
			{ hour: 3, minute: 30 },
			Date.UTC(2030, 2, 31, 1, 30),
		],
		[
			'at the first of the two in the repeated autumn hour',
			date(2030, 10, 27),
			{ hour: 3, minute: 30 },
			Date.UTC(2030, 9, 27, 0, 30),
		],
	])('puts a time on a date %s', (_case, day, time, instant) => {
		expect(instantOn(day, time)).toBe(instant);
	});

	it.each([
		['to the next day', date(2030, 11, 16), date(2030, 11, 17), 1],
		['across a month', date(2030, 11, 30), date(2030, 12, 2), 2],
		['across the spring change', date(2030, 3, 30), date(2030, 4, 1), 2],
		['back to the day before', date(2030, 11, 17), date(2030, 11, 16), -1],
	])('counts the days between two dates %s', (_case, from, to, days) => {
		expect(daysBetween(from, to)).toBe(days);
	});

	it.each([
		[2030, 2, 30],
		[2031, 2, 29],
		[2030, 13, 1],
		[2030, 0, 10],
		[2030, 4, 31],
	])('refuses %i-%i-%i, which is no date', (year, month, day) => {
		expect(calendarDay(year, month, day)).toBeUndefined();
	});

	it('takes a real date, a leap day included, and writes it as the cards do', () => {
		expect(calendarDay(2032, 2, 29)).toEqual(date(2032, 2, 29));
		expect(dayAndMonthOf(date(2030, 12, 5))).toBe('05.12');
	});
});

describe('upcomingHours', () => {
	// 16.11.2030 in Kyiv, two hours ahead of UTC in winter.
	const kyiv = (hour: number, minute = 0) => Date.UTC(2030, 10, 16, hour - 2, minute);

	it.each([
		['at 18:40', kyiv(18, 40), [19, 20, 21, 22, 23]],
		['on the hour, which is now rather than ahead', kyiv(18), [19, 20, 21, 22, 23]],
		['after 23:00, none', kyiv(23, 10), []],
		['just after midnight', kyiv(0, 30), Array.from({ length: 23 }, (_, index) => index + 1)],
	])('lists the full hours still ahead today %s', (_case, now, hours) => {
		expect(upcomingHours(now)).toEqual(hours);
	});
});

describe('nextMidnight', () => {
	it('is the next 00:00 on the Kyiv clock', () => {
		// 16.11 at 23:30 in Kyiv → 17.11 at 00:00, which is 22:00 UTC on the 16th.
		expect(nextMidnight(Date.UTC(2026, 10, 16, 21, 30))).toBe(Date.UTC(2026, 10, 16, 22));
	});

	it('moves on a whole day from midnight itself', () => {
		expect(nextMidnight(Date.UTC(2026, 10, 16, 22))).toBe(Date.UTC(2026, 10, 17, 22));
	});

	it('follows the clocks on the night they change', () => {
		// 28.03 at 23:00 in Kyiv (UTC+2) → 29.03 at 00:00, still before the 03:00 jump.
		expect(nextMidnight(Date.UTC(2026, 2, 28, 21))).toBe(Date.UTC(2026, 2, 28, 22));
		// 29.03 midday (UTC+3 by then) → 30.03 at 00:00 summer time.
		expect(nextMidnight(Date.UTC(2026, 2, 29, 9))).toBe(Date.UTC(2026, 2, 29, 21));
	});
});

const utc = (month: number, day: number, hour: number, minute = 0) =>
	Date.UTC(2026, month - 1, day, hour, minute);

describe('occurrencesAround', () => {
	it("is the time on yesterday's, today's and tomorrow's Kyiv date", () => {
		// 16.11 at 15:00 in Kyiv, two hours ahead of UTC in winter.
		expect(occurrencesAround({ hour: 21, minute: 0 }, utc(11, 16, 13))).toEqual({
			yesterday: utc(11, 15, 19),
			today: utc(11, 16, 19),
			tomorrow: utc(11, 17, 19),
		});
	});

	it('counts days by the Kyiv calendar, not by UTC', () => {
		// 00:30 on 17.11 in Kyiv is still the 16th in UTC.
		const { today } = occurrencesAround({ hour: 12, minute: 0 }, utc(11, 16, 22, 30));

		expect(today).toBe(utc(11, 17, 10));
	});

	it('moves a time in the spring-forward gap later by the gap: 03:30 becomes 04:30', () => {
		const { today } = occurrencesAround({ hour: 3, minute: 30 }, utc(3, 29, 10));

		expect(today).toBe(utc(3, 29, 1, 30));
	});

	it('takes the earlier 03:30 of the repeated autumn hour', () => {
		const { today } = occurrencesAround({ hour: 3, minute: 30 }, utc(10, 25, 10));

		expect(today).toBe(utc(10, 25, 0, 30));
	});
});

describe('daysFrom', () => {
	it.each([
		['the same Kyiv day', utc(11, 16, 6), 0],
		['the next Kyiv day, though UTC still says the 16th', utc(11, 16, 22, 30), 1],
		['the day before', utc(11, 15, 20), -1],
	])('is the calendar days to %s', (_case, ms, days) => {
		expect(daysFrom(utc(11, 16, 12), ms)).toBe(days);
	});
});

describe('clockTime and dayAndMonth', () => {
	it('read an instant on the Kyiv clock and calendar', () => {
		expect(clockTime(utc(11, 16, 19))).toBe('21:00');
		expect(clockTime(utc(11, 16, 7, 5))).toBe('09:05');
		expect(dayAndMonth(utc(11, 16, 22, 30))).toBe('17.11');
		expect(dayAndMonth(utc(3, 1, 12))).toBe('01.03');
	});
});

describe('fullDate and sameYear', () => {
	// 31.12.2026 at 22:30 UTC is already 01.01.2027 in Kyiv.
	const newYearInKyiv = Date.UTC(2026, 11, 31, 22, 30);

	it('read the year on the Kyiv calendar', () => {
		expect(fullDate(utc(11, 16, 19))).toBe('16.11.2026');
		expect(fullDate(newYearInKyiv)).toBe('01.01.2027');
		expect(sameYear(utc(1, 1, 12), utc(11, 16, 19))).toBe(true);
		expect(sameYear(utc(11, 16, 19), newYearInKyiv)).toBe(false);
	});
});
