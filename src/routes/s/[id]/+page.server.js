import { error, fail } from '@sveltejs/kit';
import {
	getParticipant,
	getParticipants,
	getSession,
	joinSession,
	leaveSession
} from '$lib/server/db.js';
import { cookieName } from './identity.js';

export async function load({ params, cookies, url }) {
	const session = getSession(params.id);
	if (!session) error(404, 'That planning session does not exist.');

	const me = getParticipant(params.id, cookies.get(cookieName(params.id)));

	return {
		session: {
			id: session.id,
			title: session.title,
			notes: session.notes,
			startDate: session.start_date,
			endDate: session.end_date
		},
		participants: getParticipants(params.id),
		meId: me?.id ?? null,
		shareUrl: new URL(`/s/${params.id}`, url.origin).href
	};
}

export const actions = {
	join: async ({ params, request, cookies }) => {
		const session = getSession(params.id);
		if (!session) error(404, 'That planning session does not exist.');

		const name = String((await request.formData()).get('name') ?? '')
			.replace(/\s+/g, ' ')
			.trim();

		if (!name) return fail(400, { error: 'Add your name first.' });
		if (name.length > 60) return fail(400, { error: 'That name is a bit long — 60 characters max.' });

		const participant = joinSession(params.id, name);

		cookies.set(cookieName(params.id), participant.id, {
			path: `/s/${params.id}`,
			httpOnly: true,
			sameSite: 'lax',
			maxAge: 60 * 60 * 24 * 365
		});

		return { joined: true };
	},

	/** Hand the browser back — used when two people share a laptop. */
	signOut: async ({ params, cookies }) => {
		cookies.delete(cookieName(params.id), { path: `/s/${params.id}` });
		return { signedOut: true };
	},

	/** Remove me and my dates from the session entirely. */
	remove: async ({ params, cookies }) => {
		const id = cookies.get(cookieName(params.id));
		if (id) leaveSession(params.id, id);
		cookies.delete(cookieName(params.id), { path: `/s/${params.id}` });
		return { removed: true };
	}
};
