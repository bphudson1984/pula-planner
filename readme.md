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

## Running it with Docker

```sh
docker compose up -d          # http://localhost:3000
```

To serve it on another port or hostname, set both `PORT` and `ORIGIN` — see the warning below:

```sh
PORT=8080 ORIGIN=http://localhost:8080 docker compose up -d
```

The SQLite file lives on the `pula-data` named volume mounted at `/data`, so it survives rebuilds
and `docker compose down`. To wipe it and start over, `docker compose down -v`.

Without compose:

```sh
docker build -t pula-planner .
docker run -d -p 3000:3000 -v pula-data:/data pula-planner
```

The image is a multi-stage build on `node:22-bookworm-slim`, runs as the non-root `node` user, and
has a healthcheck on `/`.

## Deploying the published image

Every push to `main` builds the container, smoke-tests it, and publishes it to GHCR as
`ghcr.io/bphudson1984/pula-planner`. Tags:

| Tag             | Points at                                       |
| --------------- | ----------------------------------------------- |
| `latest`        | Newest commit on `main`                         |
| `sha-<full-sha>`| A specific commit — use this to pin a release   |
| `1.2.3`, `1.2`  | Created when you push a `v1.2.3` git tag        |

On the production server you don't need a checkout, only `docker-compose.prod.yml`, which runs the
published image rather than building from source:

```sh
export ORIGIN=https://pula.example.com
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

To upgrade, pull and recreate — the volume keeps the database:

```sh
docker compose -f docker-compose.prod.yml pull
docker compose -f docker-compose.prod.yml up -d
```

To pin a specific build instead of tracking `latest`:

```sh
TAG=sha-9f8c1b2… docker compose -f docker-compose.prod.yml up -d
```

### Adding it to a compose file yourself

The only change from the local compose file is swapping `build: .` for `image:`:

```yaml
services:
  app:
    image: ghcr.io/bphudson1984/pula-planner:latest # was: build: .
    restart: unless-stopped
    ports:
      - '127.0.0.1:3000:3000'
    environment:
      ORIGIN: https://pula.example.com
      DATABASE_FILE: /data/pula.db
    volumes:
      - pula-data:/data

volumes:
  pula-data:
```

`docker-compose.prod.yml` also binds the port to `127.0.0.1` so the container isn't reachable except
through your reverse proxy, and declares `ORIGIN` as required — compose refuses to start without it
rather than falling back to a localhost default that would 403 in production.

### Making the package pullable

A package published by Actions starts **private even on a public repo**. Either:

- Make it public once — repo → Packages → `pula-planner` → Package settings → Change visibility.
  After that `docker pull` needs no credentials.
- Or keep it private and authenticate on the server with a classic PAT that has `read:packages`:

  ```sh
  echo "$GHCR_TOKEN" | docker login ghcr.io -u bphudson1984 --password-stdin
  ```

## Running it directly

```sh
npm install
npm run dev          # http://localhost:5173
```

For production:

```sh
npm run build
npm start            # http://localhost:3000
```

## ⚠️ `ORIGIN` must match the address people actually use

Both `npm start` and the Docker image default `ORIGIN` to `http://localhost:3000`. If the value
doesn't match the scheme, host, and port in the browser's address bar, SvelteKit's CSRF check
rejects **every** form submission with `403 Cross-site POST form submissions are forbidden` —
creating a session and joining one both break, while plain page loads keep working, so it looks
like the app is fine until someone tries to do something.

`adapter-node` assumes `https` when `ORIGIN` is unset, which is why leaving it unset fails on any
plain-HTTP host. Set it explicitly whenever you host this somewhere other than `localhost:3000`:

```sh
ORIGIN=https://pula.example.com PORT=8080 docker compose up -d
```

If you put this behind a reverse proxy, `ORIGIN` is the **public** URL, not the container's.

| Env var         | Default                 | Purpose                                       |
| --------------- | ----------------------- | --------------------------------------------- |
| `ORIGIN`        | `http://localhost:3000` | Public URL of the app (see above)             |
| `PORT`          | `3000`                  | Port to listen on (host port under compose)   |
| `DATABASE_FILE` | `data/pula.db`          | SQLite file; `/data/pula.db` in the container |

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
