# Omolade & Tomiwa

Wedding invitation site for Saturday, 27 February 2027, at Funplex Resort, Magodo.

- The built site sits at the repository root and is served by GitHub Pages.
- `source/` holds the Vite + React Three Fiber source. Personal content lives in `source/src/config.js`.
- To rebuild, run `npm install` and `npx vite build` in `source/`. Then copy `dist/app.js` to the root, and replace the `<style>` block in `index.html` with `dist/style.css`.

## The API

The site is static and cannot reach Postgres directly — browsers do not speak
the Postgres wire protocol. `server/` is a small Express service that holds the
connection string and exposes HTTPS endpoints the site calls.

```bash
cd server && npm install
npm run check      # prove the connection and report what is in the schema
npm run migrate    # create the tables (safe to re-run)
npm start          # http://localhost:8787
```

Credentials come from `.env` at the repository root locally (gitignored; see
`.env.example`), and from the platform's own variables in deployment. Nothing
may be prefixed `VITE_` except `VITE_API_URL` — Vite inlines `VITE_*` into
`app.js`, which ships to every visitor.

Set or change a login (stored hashed, never readable):

```bash
node server/set-password.js couple <username> '<password>'
```
