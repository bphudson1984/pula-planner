# Pula Planner

A small app for working out which dates the team can actually make for a trip to Pula.

1. Someone creates a **planning session** on the home page, choosing the window of dates to
   consider.
2. That session gets its own page at `/s/<guid>`. The guid is the only key — share the URL and
   anyone who has it can take part.
3. Each person adds their name and ticks every date they could travel.
4. The calendar shades each date by how many people can make it, and the **best overlap** section
   calls out the winning dates. Everyone's picks are visible in the grid at the bottom.

## Stack

| Layer    | Choice                                              |
| -------- | --------------------------------------------------- |
| Frontend | Svelte 5 (SvelteKit)                                |
| Backend  | Node, via SvelteKit server routes and `adapter-node` |
| Storage  | SQLite (`better-sqlite3`), file at `data/pula.db`   |

## Running it

```sh
npm install
npm run dev          # http://localhost:5173
```

For production:

```sh
npm run build
npm start            # http://localhost:3000
```

`npm start` defaults `ORIGIN` to `http://localhost:3000`. When you host this anywhere else you
**must** set `ORIGIN` to the address people will actually use, or SvelteKit's CSRF check will reject
every form submission:

```sh
ORIGIN=https://pula.example.com PORT=8080 npm start
```

| Env var         | Default                 | Purpose                                  |
| --------------- | ----------------------- | ---------------------------------------- |
| `ORIGIN`        | `http://localhost:3000` | Public URL of the app (required in prod) |
| `PORT`          | `3000`                  | Port to listen on                        |
| `DATABASE_FILE` | `data/pula.db`          | Where the SQLite file lives              |

## Data model

```
sessions      id (guid, PK) · title · notes · start_date · end_date · created_at
participants  id (guid, PK) · session_id → sessions · name · created_at
availability  participant_id → participants · day        (composite PK)
```

Dates are stored as `YYYY-MM-DD` text and handled in UTC throughout, so the day a person clicks is
the day everyone else sees regardless of timezone. `ON DELETE CASCADE` plus `PRAGMA foreign_keys`
means removing yourself from a trip takes your dates with you.

## How identity works

There are no accounts. Joining a session sets an httpOnly cookie scoped to that session's path
holding your participant guid, so a returning browser picks up where it left off. Entering the same
name again re-attaches you to your existing picks — useful if you clear cookies or switch device.
Names are unique per session (case-insensitively).

This is deliberately trust-based: anyone with the link can add, edit, or remove entries. It suits a
team trip; it is not suitable for anything that needs real authorisation.

## Notes

- The session page polls every 15 seconds while it's visible, so other people's picks appear
  without a refresh.
- Clicking a date toggles it; shift-clicking fills the range from your last click.
- Date ranges are capped at 366 days.
