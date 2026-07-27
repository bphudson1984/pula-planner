import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const file = process.env.DATABASE_FILE ?? resolve('data/pula.db');
mkdirSync(dirname(file), { recursive: true });

export const db = new Database(file);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
	CREATE TABLE IF NOT EXISTS sessions (
		id          TEXT PRIMARY KEY,
		title       TEXT NOT NULL,
		notes       TEXT NOT NULL DEFAULT '',
		start_date  TEXT NOT NULL,
		end_date    TEXT NOT NULL,
		created_at  TEXT NOT NULL
	);

	CREATE TABLE IF NOT EXISTS participants (
		id          TEXT PRIMARY KEY,
		session_id  TEXT NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
		name        TEXT NOT NULL,
		created_at  TEXT NOT NULL
	);

	CREATE UNIQUE INDEX IF NOT EXISTS participants_unique_name
		ON participants (session_id, lower(name));

	CREATE INDEX IF NOT EXISTS participants_by_session
		ON participants (session_id);

	CREATE TABLE IF NOT EXISTS availability (
		participant_id TEXT NOT NULL REFERENCES participants(id) ON DELETE CASCADE,
		day            TEXT NOT NULL,
		PRIMARY KEY (participant_id, day)
	) WITHOUT ROWID;
`);

const statements = {
	createSession: db.prepare(
		`INSERT INTO sessions (id, title, notes, start_date, end_date, created_at)
		 VALUES (@id, @title, @notes, @start_date, @end_date, @created_at)`
	),
	getSession: db.prepare(`SELECT * FROM sessions WHERE id = ?`),
	listParticipants: db.prepare(
		`SELECT id, name, created_at FROM participants
		 WHERE session_id = ? ORDER BY created_at, name`
	),
	getParticipant: db.prepare(
		`SELECT id, session_id, name FROM participants WHERE id = ? AND session_id = ?`
	),
	findParticipantByName: db.prepare(
		`SELECT id, session_id, name FROM participants
		 WHERE session_id = ? AND lower(name) = lower(?)`
	),
	createParticipant: db.prepare(
		`INSERT INTO participants (id, session_id, name, created_at)
		 VALUES (@id, @session_id, @name, @created_at)`
	),
	deleteParticipant: db.prepare(`DELETE FROM participants WHERE id = ? AND session_id = ?`),
	listAvailability: db.prepare(
		`SELECT a.participant_id, a.day FROM availability a
		 JOIN participants p ON p.id = a.participant_id
		 WHERE p.session_id = ?`
	),
	addDay: db.prepare(
		`INSERT OR IGNORE INTO availability (participant_id, day) VALUES (?, ?)`
	),
	removeDay: db.prepare(`DELETE FROM availability WHERE participant_id = ? AND day = ?`)
};

export function createSession({ title, notes, startDate, endDate }) {
	const id = crypto.randomUUID();
	statements.createSession.run({
		id,
		title,
		notes,
		start_date: startDate,
		end_date: endDate,
		created_at: new Date().toISOString()
	});
	return id;
}

export function getSession(id) {
	return statements.getSession.get(id) ?? null;
}

/** Everyone in the session, each with the set of days they said yes to. */
export function getParticipants(sessionId) {
	const people = statements.listParticipants.all(sessionId);
	const byId = new Map(people.map((p) => [p.id, { ...p, days: [] }]));
	for (const row of statements.listAvailability.all(sessionId)) {
		byId.get(row.participant_id)?.days.push(row.day);
	}
	for (const p of byId.values()) p.days.sort();
	return [...byId.values()];
}

export function getParticipant(sessionId, participantId) {
	if (!participantId) return null;
	return statements.getParticipant.get(participantId, sessionId) ?? null;
}

/** Join a session, or re-attach to the existing person with that name. */
export function joinSession(sessionId, name) {
	const existing = statements.findParticipantByName.get(sessionId, name);
	if (existing) return existing;

	const id = crypto.randomUUID();
	statements.createParticipant.run({
		id,
		session_id: sessionId,
		name,
		created_at: new Date().toISOString()
	});
	return { id, session_id: sessionId, name };
}

export function leaveSession(sessionId, participantId) {
	statements.deleteParticipant.run(participantId, sessionId);
}

export const setAvailability = db.transaction((participantId, days, available) => {
	for (const day of days) {
		if (available) statements.addDay.run(participantId, day);
		else statements.removeDay.run(participantId, day);
	}
});
