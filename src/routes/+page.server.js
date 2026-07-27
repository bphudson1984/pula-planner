import { fail, redirect } from '@sveltejs/kit';
import { createSession } from '$lib/server/db.js';
import { MAX_RANGE_DAYS, daysBetween, isISODate } from '$lib/dates.js';

export const actions = {
	create: async ({ request }) => {
		const form = await request.formData();
		const title = String(form.get('title') ?? '').trim();
		const notes = String(form.get('notes') ?? '').trim();
		const startDate = String(form.get('startDate') ?? '');
		const endDate = String(form.get('endDate') ?? '');

		const values = { title, notes, startDate, endDate };

		if (title.length > 120) {
			return fail(400, { ...values, error: 'Keep the trip name under 120 characters.' });
		}
		if (notes.length > 1000) {
			return fail(400, { ...values, error: 'Keep the notes under 1000 characters.' });
		}
		if (!isISODate(startDate) || !isISODate(endDate)) {
			return fail(400, { ...values, error: 'Pick a valid start and end date.' });
		}
		if (endDate < startDate) {
			return fail(400, { ...values, error: 'The end date must be on or after the start date.' });
		}
		if (daysBetween(startDate, endDate) + 1 > MAX_RANGE_DAYS) {
			return fail(400, {
				...values,
				error: `That range is longer than ${MAX_RANGE_DAYS} days — try something shorter.`
			});
		}

		const id = createSession({
			title: title || 'Team trip to Pula',
			notes,
			startDate,
			endDate
		});

		redirect(303, `/s/${id}`);
	}
};
