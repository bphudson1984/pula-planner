/** Each session gets its own cookie, scoped to that session's path. */
export function cookieName(sessionId) {
	return `pula_p_${sessionId.replace(/[^a-zA-Z0-9]/g, '')}`;
}
