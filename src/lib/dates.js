/**
 * Every date is handled as a plain `YYYY-MM-DD` string and, where a real Date
 * object is needed, built in UTC — so a browser in Pula and a server in London
 * agree on which day is which.
 */

export const MAX_RANGE_DAYS = 366;

const MONTHS = [
	'January', 'February', 'March', 'April', 'May', 'June',
	'July', 'August', 'September', 'October', 'November', 'December'
];

export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function isISODate(value) {
	if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	return toISO(parseISO(value)) === value;
}

export function parseISO(iso) {
	const [y, m, d] = iso.split('-').map(Number);
	return new Date(Date.UTC(y, m - 1, d));
}

export function toISO(date) {
	return date.toISOString().slice(0, 10);
}

export function addDays(iso, n) {
	const date = parseISO(iso);
	date.setUTCDate(date.getUTCDate() + n);
	return toISO(date);
}

export function daysBetween(startISO, endISO) {
	return Math.round((parseISO(endISO) - parseISO(startISO)) / 86_400_000);
}

/** Inclusive list of every day in the range. */
export function eachDay(startISO, endISO) {
	const days = [];
	for (let d = startISO; d <= endISO; d = addDays(d, 1)) days.push(d);
	return days;
}

/** 0 = Monday … 6 = Sunday. */
export function weekdayIndex(iso) {
	return (parseISO(iso).getUTCDay() + 6) % 7;
}

export function isWeekend(iso) {
	return weekdayIndex(iso) >= 5;
}

export function formatDay(iso) {
	const d = parseISO(iso);
	return `${WEEKDAYS[weekdayIndex(iso)]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()].slice(0, 3)}`;
}

export function formatLong(iso) {
	const d = parseISO(iso);
	return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

/**
 * Split a range into calendar months, each padded out to whole Monday-start
 * weeks. Padding days are `null` so the grid keeps its shape.
 */
export function buildMonths(startISO, endISO) {
	const months = [];
	let cursor = startISO.slice(0, 8) + '01';

	while (cursor <= endISO) {
		const first = parseISO(cursor);
		const year = first.getUTCFullYear();
		const month = first.getUTCMonth();
		const dayCount = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

		const cells = Array(weekdayIndex(cursor)).fill(null);
		for (let i = 0; i < dayCount; i++) cells.push(addDays(cursor, i));
		while (cells.length % 7 !== 0) cells.push(null);

		months.push({ key: cursor, label: `${MONTHS[month]} ${year}`, cells });

		cursor = toISO(new Date(Date.UTC(year, month + 1, 1)));
	}

	return months;
}

export function todayISO() {
	return toISO(new Date());
}
