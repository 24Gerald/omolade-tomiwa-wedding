# Omolade & Tomiwa

Wedding invitation site for Saturday, 27 February 2027, at Funplex Resort, Magodo.

A Next app: the guest site, the couple's admin, the door scanner and the API in
one deploy. Personal content lives in `lib/config.js`; the running order and the
tier rules in `lib/access.js`.

## Running it

One Next app: the site, the admin, the door scanner and the API all live here,
so there is no separate backend and no CORS.

```bash
npm install
cp .env.example .env     # fill in the database URL
npm run db:check         # prove the connection, report the schema
npm run db:migrate       # create the tables (safe to re-run)
npm run dev              # http://localhost:3000
```

| Route | |
|---|---|
| `/` | the public page — story, photographs, film, date, gift list |
| `/i/<code>` | one guest's invitation; the code is resolved on the server |
| `/admin` | the couple's guest list, headcount and invitations |
| `/scan` | the door scanner |
| `/api/*` | route handlers, same origin |

Set or change a login (stored hashed, never readable):

```bash
npm run db:password -- couple <username> '<password>'
```

Check the API against the real database, with a server running:

```bash
BASE=http://localhost:3000 SMOKE_COUPLE_PASSWORD='…' SMOKE_USHER_PASSWORD='…' node scripts/smoke.mjs
```

## Deploying

Railway, alongside the Postgres it already hosts. Set `DATABASE_URL`,
`DB_SCHEMA` and `SESSION_SECRET` as service variables; Railway supplies `PORT`.
`next.config.mjs` uses `output: 'standalone'` so the image carries only what is
imported.

The database connection stays on Railway's private network rather than crossing
the public internet.
