// The chat lives on Kyiv time: the one place the zone is named. SQLite can't do this itself:
// its `localtime` is the host's UTC, and it knows no IANA zones.
const KYIV = 'Europe/Kyiv';

/** A time of day as a person types it, `21:00`. */
export interface WallTime {
	hour: number;
	minute: number;
}

export interface Occurrences {
	yesterday: number;
	today: number;
	tomorrow: number;
}

/** A date on the Kyiv calendar, with no time of day. */
export interface CalendarDay {
	year: number;
	month: number;
	day: number;
}

/**
 * The instants `time` names on the Kyiv dates of yesterday, today and tomorrow around `ms`.
 * Temporal's compatible rule: a time in the spring-forward gap moves later by the gap
 * (03:30 becomes 04:30), and in the repeated autumn hour the earlier one counts.
 */
export function occurrencesAround(time: WallTime, ms: number): Occurrences {
	const today = inKyiv(ms).toPlainDate();
	const on = (days: number): number => instantOn(dayOf(today.add({ days })), time);
	return { yesterday: on(-1), today: on(0), tomorrow: on(1) };
}

/** The Kyiv date of an instant: the one bridge from a moment to a date. */
export function kyivDay(ms: number): CalendarDay {
	return dayOf(inKyiv(ms).toPlainDate());
}

/** The date these name, or nothing when it is no date, such as 30.02. */
export function calendarDay(year: number, month: number, day: number): CalendarDay | undefined {
	try {
		return dayOf(Temporal.PlainDate.from({ year, month, day }, { overflow: 'reject' }));
	} catch {
		return undefined;
	}
}

/** The `count` Kyiv dates after `now`'s, stepping by dates, so a clock change skips none. */
export function daysAfter(now: number, count: number): CalendarDay[] {
	const today = inKyiv(now).toPlainDate();
	return Array.from({ length: count }, (_, index) => dayOf(today.add({ days: index + 1 })));
}

/** 1 for Monday, through 7 for Sunday. */
export function weekdayOf(day: CalendarDay): number {
	return plainDate(day).dayOfWeek;
}

/**
 * The instant `time` names on that Kyiv date. Temporal's compatible rule: a time in the
 * spring-forward gap moves later by the gap, and in the repeated autumn hour the earlier one counts.
 */
export function instantOn(day: CalendarDay, time: WallTime): number {
	return Temporal.ZonedDateTime.from(
		{ timeZone: KYIV, ...day, hour: time.hour, minute: time.minute },
		{ disambiguation: 'compatible' },
	).epochMilliseconds;
}

/** Calendar days from one date to another: 1 the next day, -1 the day before. */
export function daysBetween(from: CalendarDay, to: CalendarDay): number {
	return plainDate(from).until(plainDate(to), { largestUnit: 'days' }).days;
}

/** `05.12`. */
export function dayAndMonthOf(day: CalendarDay): string {
	return `${twoDigits(day.day)}.${twoDigits(day.month)}`;
}

/** The next 00:00 on the Kyiv clock: when сьогодні and завтра change their meaning. */
export function nextMidnight(ms: number): number {
	return startOfDay(inKyiv(ms).toPlainDate().add({ days: 1 }));
}

/** The full hours still ahead on `ms`'s Kyiv date: at 18:40, 19 to 23; after 23:00, none. */
export function upcomingHours(ms: number): number[] {
	const { hour } = inKyiv(ms);
	return Array.from({ length: 23 - hour }, (_, index) => hour + 1 + index);
}

/** Kyiv calendar days from `now`'s date to `ms`'s: 0 the same day, 1 the next, -1 the one before. */
export function daysFrom(now: number, ms: number): number {
	return daysBetween(kyivDay(now), kyivDay(ms));
}

/** `21:00` on the Kyiv clock. */
export function clockTime(ms: number): string {
	const { hour, minute } = inKyiv(ms);
	return `${twoDigits(hour)}:${twoDigits(minute)}`;
}

/** `16.11` on the Kyiv calendar. */
export function dayAndMonth(ms: number): string {
	return dayAndMonthOf(kyivDay(ms));
}

/** `16.11.2026` on the Kyiv calendar. */
export function fullDate(ms: number): string {
	return `${dayAndMonth(ms)}.${inKyiv(ms).year}`;
}

/** Whether two instants fall in one year of the Kyiv calendar. */
export function sameYear(a: number, b: number): boolean {
	return inKyiv(a).year === inKyiv(b).year;
}

function inKyiv(ms: number): Temporal.ZonedDateTime {
	return Temporal.Instant.fromEpochMilliseconds(ms).toZonedDateTimeISO(KYIV);
}

function dayOf(date: Temporal.PlainDate): CalendarDay {
	return { year: date.year, month: date.month, day: date.day };
}

function plainDate(day: CalendarDay): Temporal.PlainDate {
	return Temporal.PlainDate.from(day);
}

function startOfDay(date: Temporal.PlainDate): number {
	return date.toZonedDateTime(KYIV).epochMilliseconds;
}

/** `05`: an hour, a minute, a day or a month as the clock and the calendar write it. */
export function twoDigits(value: number): string {
	return String(value).padStart(2, '0');
}
