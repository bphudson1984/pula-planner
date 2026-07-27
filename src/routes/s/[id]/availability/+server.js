import { error, json } from '@sveltejs/kit';
import { getParticipant, getSession, setAvailability } from '$lib/server/db.js';
import { isISODate } from '$lib/dates.js';
import { cookieName } from '../identity.js';

export async function POST({ params, request, cookies }) {
	const session = getSession(params.id);
	if (!session) error(404, 'That planning session does not exist.');

	const me = getParticipant(params.id, cookies.get(cookieName(params.id)));
	if (!me) error(403, 'Add your name to the session before picking dates.');

	const body = await request.json().catch(() => null);
	const available = body?.available === true;
	const days = Array.isArray(body?.days) ? body.days : null;

	if (!days || days.length === 0 || days.length > 400) {
		error(400, 'Send between 1 and 400 days.');
	}
	for (const day of days) {
		if (!isISODate(day)) error(400, `"${day}" is not a valid date.`);
		if (day < session.start_date || day > session.end_date) {
			error(400, `${day} is outside this trip's date range.`);
		}
	}

	setAvailability(me.id, days, available);

	return json({ ok: true });
}
