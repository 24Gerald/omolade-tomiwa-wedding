# Tiered invitation site — design

**Date:** 2026-12-05
**Wedding:** Omolade & Tomiwa — Saturday, 27 February 2027, Funplex Resort, CMD Road, Magodo, Lagos
**Status:** approved design, ready to plan

---

## 1. Intent

Everything happens in one day. The couple are running five events back to back,
and not every guest is invited to all of them. The site today is a single public
page that shows the whole day to everyone and lets anyone self-register. That is
the wrong shape for what they now need.

The site must become a **per-guest invitation**: each guest opens their own link
and sees only the part of the day they are invited to, with the dress code for
those events, and confirms attendance from that page. The couple manage the guest
list and the gift list themselves, and ushers verify passes at each door.

### Why it matters

Three things are at stake, in order:

1. **The church is a tight setting.** A reception-only guest should not learn the
   ceremony happened. Publishing a 1:00 PM start to everyone invites exactly the
   awkwardness the tiering exists to prevent.
2. **Four separate meals.** Church, cocktail, reception and after-party each need
   a plate count. Without RSVPs the couple caters for everyone invited, which at a
   Lagos wedding overshoots badly.
3. **The couple cannot ship code.** Guests and gifts will change weekly until
   February. Every change must be doable from a browser by Omolade or Tomiwa.

---

## 2. The day

| # | Event | Time | On the site? |
|---|-------|------|--------------|
| 1 | Traditional wedding | morning | **No.** Private, invited by word of mouth. |
| 2 | Joining / white wedding (church) | 1:00 PM | Yes |
| 3 | Cocktail, meet and greet, games | 2:30 PM | Yes — but never invited to directly |
| 4 | Reception | 3:30 PM | Yes |
| 5 | After-party | 7:00 PM | Yes |

Short breaks sit between events; they are not shown as separate entries.

The traditional wedding is **deliberately absent from the site and from every
email**. Its dress code (friends in aso-ebi; family and others in white with a
burgundy cap) is communicated in person. Nothing in the codebase should reference it.

---

## 3. The access model

Every guest has exactly one **entry point**. Everything from that point onward in
the running order is open to them. There are no gaps and no à-la-carte combinations.

| Entry point | Sees and may attend |
|---|---|
| `church` | church → cocktail → reception → after-party |
| `reception` | cocktail → reception → after-party |
| `afterparty` | after-party only |

Consequences that fall out of this, and which the build depends on:

- **Cocktail is never an entry point.** It is the gap between church and reception.
  It appears automatically for `church` and `reception` guests and is absent for
  `afterparty` guests. There is no cocktail *invitation* — nobody is asked to come
  specifically for it.
  There is, however, a cocktail **RSVP checkbox** for guests whose entry point is
  `church` or `reception`. Builder's call, flagged for correction: the cocktail is
  one of the four meals this project exists to count, and it is the only one with no
  direct signal. Deriving it from the church and reception answers over-counts — a
  reception guest arriving at 3:30 did not eat at 2:30. Asking costs the guest one
  tick and produces a real number. It is a question, not an invitation.
- **A guest's page is built from their entry point.** A `reception` guest's running
  order begins at 2:30 PM. The 1:00 PM church entry is not rendered, not in the DOM,
  not in the JS payload, and not in any email they receive.
- **Elders leaving after the reception** is expected and normal. It is not modelled.

### Dress code

Dress code attaches to the **event**, not the guest. A guest sees the codes for the
events they can attend.

- **Church and reception** — shared colour palette. Guests wear any English or dinner
  dress in one of the palette colours. Nothing is bought as a set.
- **After-party** — anything. Party wear, guest's choice.
- **Traditional** — off-site, as above.

> **Outstanding content:** the colour palette image and its write-up have not been
> supplied yet. The build needs a `palette` structure (swatches with names plus a
> paragraph of guidance) wired into the church and reception event cards. Treat the
> swatch values as placeholders until the image arrives; nothing else blocks on it.

### Seating

**One invite admits one person.** No plus-ones, no household invites. The existing
"Admit one" wording on the pass stays literal. One guest row equals one seat equals
one QR code.

---

## 4. Goals

- A guest opens their link and immediately understands what they are invited to,
  when, where, and what to wear.
- A guest whose entry point is later in the day cannot discover the earlier events
  through the site, its source, or its network traffic.
- Omolade and Tomiwa add, edit and remove guests and gifts from a browser, with no
  rebuild and no developer.
- Each guest confirms or declines, from the site or from a button in their email,
  producing a live per-event headcount.
- An usher at any door scans a QR and gets an unambiguous green or red for *that* door.
- The site keeps its current character: the 3D hero, the scroll-driven photo walk,
  the proposal film, the gift showroom.

## 5. Non-goals

- Real payments. The gift flow stays in simulated/test mode, as it is today.
- The traditional wedding, in any form.
- Seat or table assignment. The couple handle seating off-site.
- Plus-ones, household invites, or guest-managed guest lists.
- Public access. There is no useful page at the bare domain without an invite code.

## 6. Anti-goals

Things that would mean failure even if the software worked:

- A reception-only guest learning the church ceremony existed.
- An usher at the church door having to interpret a guest's tier themselves while a
  queue builds. The scanner must decide, not the human.
- The couple messaging a developer to add a guest in February.
- A guest on a mid-range Android phone in Lagos waiting through a heavy 3D load
  before they can read what time to arrive.
- Invitations silently landing in Gmail spam and the couple never knowing.

---

## 7. Constraints

**Existing stack (keep).** Vite 5 + React 18 + React Three Fiber 8 + drei +
postprocessing + GSAP ScrollTrigger + Lenis + zustand. Source in `source/`, built
to a single `app.js` at the repository root, served by GitHub Pages. Rebuild is
`npx vite build` in `source/`, then copy `dist/app.js` to the root and replace the
`<style>` block in `index.html` with `dist/style.css`.

**GitHub Pages is static.** There is no server to run code on. Everything dynamic
must come from a third-party backend reached from the browser.

**The current data layer does not work in production.** `source/src/data.js:4`
reaches for `window.claude.use('db')`, the Claude artifact database. On GitHub Pages
`window.claude` is `undefined` — verified in the browser — so `data.js:16` falls back
to writing the pass into `localStorage`. Nothing reaches the couple and `#dashboard`
renders an empty table. The whole register-and-pass flow is presently a mockup.
This file is replaced wholesale.

**Budget: free tiers.** Supabase free tier for data and auth. Resend or Brevo free
tier for email. Guest list is in the low hundreds; both fit comfortably.
One caveat: free Supabase projects pause after a stretch of inactivity, and this site
sits idle for weeks between guest-list edits and then must serve every guest on one
Saturday. A scheduled keepalive ping handles it, but see §12 — paying for the month
of February is cheap insurance if availability on the day is at stake.

**The current build cannot produce a lazily-loaded admin bundle.** `vite.config.js`
sets `inlineDynamicImports: true` with a single `app.js` entry, and the documented
deploy is a hand-copy of that one file plus a paste of the CSS into `index.html`.
Builder's call: routing stays hash-based (`#admin`, `#scan`, matching today's
`#dashboard`), `inlineDynamicImports` comes out, and the hand-copy deploy is replaced
with a script. Hash routing also avoids needing SPA rewrites, which GitHub Pages
does not offer.

**Deadline.** 27 February 2027. Content, especially the palette and the guest list,
will keep changing until the week of.

---

## 8. Approaches considered

### A — Codes baked into the static build
A `guests.js` file in source maps each code to a name and entry point. No backend;
works on Pages today. Rejected: the entire guest list ships inside `app.js` where
any guest can read it, every guest addition is a rebuild-and-push by a developer,
and RSVPs have nowhere to land — which forfeits the headcount the couple need.

### B — Per-guest codes plus a hosted backend — **chosen**
Guest list, RSVPs, gifts and check-ins live in Supabase. The static site fetches
only the single guest row matching the code in the URL. The couple manage everything
from an admin area. Costs one external service and some setup; everything else the
couple asked for follows from it.

### C — Public site, tier stated in the invitation message
No codes; the site shows the whole day and the invitation text says which part
applies. Cheapest by far. Rejected: it forfeits the primary goal — the 1:00 PM
church time is visible to anyone with the URL.

**Chosen: B.** It is the only approach that satisfies both hard requirements
(concealment and headcount), and it is the only one where the couple can run their
own guest list. The couple's own earlier design already pointed here — the pass, the
QR, "it opens the door once" — but a pass only means something if it knows which
doors it opens, and that needs a backend.

---

## 9. What gets built

### 9.1 Data

Supabase Postgres. Four tables.

**`guests`**
| column | notes |
|---|---|
| `id` | uuid |
| `code` | short unguessable string, the URL token. Reuse the alphabet in `data.js:8` (no look-alike characters) |
| `name` | full name |
| `email` | nullable — some guests are reached only by WhatsApp |
| `phone` | nullable, for the WhatsApp message |
| `entry_point` | `church` \| `reception` \| `afterparty` |
| `rsvp` | `pending` \| `yes` \| `no` |
| `rsvp_events` | which of their open events they will attend |
| `rsvp_at` | timestamp |
| `invite_sent_at` | nullable |
| `created_at` | |

**`gifts`** — `id`, `name`, `price`, `note`, `model` (nullable), `sort_order`,
`active`. `model` names a 3D component; see §9.5.

**`contributions`** — as today: `gift_id`, `amount`, `name`, `message`, `test`,
`created_at`.

**`checkins`** — `guest_id`, `door` (`church` \| `reception` \| `afterparty`),
`result` (`admitted` \| `refused`), `at`. One row per scan, including refusals, so
the couple can see what happened at each door.

### 9.2 Access rules — the load-bearing part

The concealment goal is only as good as the database policy. Row-level security must
be written so that:

- An **anonymous** reader can fetch **exactly one** `guests` row, by exact `code`
  match, and no more. No listing, no prefix search, no count.
- An anonymous reader can update **only** the RSVP columns, **only** on their own row.
  They cannot change their own `entry_point`.
- `gifts` are readable by anyone; `contributions` are insert-only for anonymous users.
- `checkins` are writable only by an authenticated usher, readable only by the couple.
- The full `guests` table is readable only by the couple **and by an authenticated
  usher**. Ushers need the list on their device to scan offline (§9.8); they are
  trusted people holding a phone the couple handed them.
- Ushers get **individual accounts**, created by the couple in the admin area, not one
  shared login. A shared credential leaks the moment it is typed in front of someone,
  and the door log can then only say *a* scan happened, not who made it.

A guest list that is technically public through a permissive policy defeats the whole
design, so this deserves explicit tests, not just careful writing.

The second half of concealment is the client: **the page must render from the fetched
row, never fetch the whole schedule and hide part of it with CSS.** An event the guest
is not invited to must never enter the DOM or the network response.

### 9.3 The guest page

URL shape `/?i=<code>`. On load, fetch the guest row, derive their open events from
`entry_point`, and render.

Keep from the current site, unchanged for everyone: hero, entrance, the 23-photo life
walk, the proposal film and night wall, the gift room.

Changes:

- **Running order** (`App.jsx:94`, `ORDER` at `config.js:7`) — filtered to the guest's
  open events. Each entry gains a dress-code line, and the palette for church and
  reception.
- **The register section is removed entirely** (`App.jsx:171`) and replaced by an
  **RSVP section**. The guest does not sign up — they are already in the list. The
  section greets them by name and asks which of their open events they will attend,
  as checkboxes, plus a decline. Their QR pass is present from the moment they open
  the page, not earned by submitting a form.
  **An RSVP can be changed any time, with no cut-off.** A guest returning to their
  link sees their previous answer and can revise it. There is no freeze date in the
  software — the couple read the headcount on whatever day they order the catering,
  and `rsvp_at` tells them how fresh each answer is. A lock would only convert
  changes of mind into WhatsApp messages the couple have to process by hand.
- **No code, or an unrecognised code** — a short, warm page that names the couple and
  the date and says the invitation link is needed. It must not hint at the running
  order, and must not distinguish "no code" from "wrong code" in a way that helps
  someone guess.
- **Deep links from email** — `?i=<code>&rsvp=yes` and `&rsvp=no` scroll to the RSVP
  block with the answer pre-selected, awaiting one confirming tap. The email button
  must not commit the RSVP on its own; mail scanners and link previewers fetch URLs
  unattended and would submit it for them.

### 9.4 Mobile running order

Observed at 375px on the running site: "Mocktails, meet and greet" already wraps to
three lines, because `.order li` in `styles.css` gives the time column
`minmax(96px, 180px)` of a 375px screen. Each entry is about to gain a dress code and
an access line. Restack to time-above-title below roughly 600px. Nearly every guest
will open this on a phone.

### 9.5 Gifts and the 3D showroom

Gift **records** come from the backend and are unlimited — the couple add, edit,
reprice and reorder them. The gift **showroom** is a fixed set of hand-sculpted
models in `models.jsx:37-145`, each 20-40 lines of three.js primitives. An admin form
cannot produce one.

These are decoupled: `Product` at `models.jsx:147` already returns `null` for an
unrecognised model name. A gift with `model` set appears on a plinth; a gift without
one is list-only. Both appear in the full list behind "Gift list".

Cap the showroom at about eight. At `GIFTS.length * 85svh` (`App.jsx:118`) a long room
is an enormous scroll, and `Showroom` in `Scene.jsx:152` lays every gift out along one
axis. Build it from gifts that have a model, not from all gifts, and size
`ContactShadows` (`Scene.jsx:179`) off that filtered count.

Three models to add, chosen as the big-ticket items guests group together to buy:
**sofa set, washing machine, solar panels** (the last pairs with the inverter already
modelled).

**Seed list.** The existing seven gifts have a floor of ₦150,000, which prices most
guests out of giving anything. Seed these alongside them so there is something at
every level; the couple edit freely afterwards.

*Large* — solar panels ₦1,500,000 · sofa set ₦900,000 · washing machine ₦600,000 ·
bed and orthopedic mattress ₦550,000 · split AC ₦500,000 · deep freezer ₦450,000 ·
six-seater dining set ₦450,000

*Middle* — gas cooker and cylinder ₦250,000 · wardrobe ₦250,000 · curtains ₦200,000 ·
air fryer ₦150,000 · living-room rug ₦150,000 · water dispenser ₦120,000 · dinner set
and cutlery ₦100,000

*Small* — blender ₦80,000 · duvet and bedding ₦70,000 · towels and linen ₦60,000 ·
standing fan ₦55,000 · iron and board ₦45,000 · pressure cooker ₦40,000 · kettle and
toaster ₦35,000

Notes are written in the voice of the existing ones — short, dry, concrete
("For the leftovers. There will be leftovers.").

### 9.6 Admin area

Behind Supabase email-and-password auth, two accounts. Replaces the `#dashboard`
route at `App.jsx:199`, which currently guards on `canEdit()` from the artifact
runtime and will never return true on Pages.

- **Guests** — table with search and filter by entry point and RSVP. Add, edit, delete.
  Bulk paste a list of names to create many at once. Per guest: copy invite link, copy
  a ready-made WhatsApp message, send the invitation email.
- **Headcount** — the number the whole thing exists for. Confirmed attendance per
  event: church, cocktail, reception, after-party — each a direct count of ticked
  boxes, including cocktail (§3). Plus invited, confirmed, declined, and still
  pending. Because RSVPs stay editable, the view is live and shows when it last moved.
- **Gifts** — add, edit, reorder, deactivate; optionally attach a 3D model from a
  dropdown of what exists in code.
- **Contributions** — as today.
- **Door log** — scans per door, with refusals.

The admin area is a separate route in the same app. It must be **lazily loaded** so
guests never download it.

### 9.7 Invitations

Resend or Brevo. An invitation email contains the names, date, venue, the guest's own
events only, their link, and the two RSVP buttons.

**WhatsApp matters more than email here.** Lagos wedding invitations travel on
WhatsApp, and mail from a new domain has a real chance of landing in Gmail spam. The
admin gives equal standing to a one-tap "copy WhatsApp message" per guest. Email is
not the only path, and `email` is nullable for exactly this reason.

If a custom domain is not set up, a shared-domain sender will hurt deliverability —
worth deciding before the first batch goes out.

### 9.8 Door scanner

A route at `/scan`, behind usher authentication, designed for a phone held one-handed
in daylight.

The usher **picks their door when they open it** — church, reception, or after-party —
and that choice persists. Each scan then resolves to a plain green or red **for that
door**, with the guest's name large enough to read at arm's length. An usher reading
"entry point: reception" off a screen at the church gate is being asked to do the
tier arithmetic themselves at the one moment there is a queue behind them.

Repeat scans at the same door are shown as already-admitted rather than refused — a
guest stepping out to take a call should not be turned away. Every scan is logged.

**The scanner must work with no network.** A scanner that stalls at the church gate
at 1:00 PM with a queue behind it is the same failure as an usher doing tier
arithmetic by hand. On sign-in it pre-caches the guest list to the device and queues
check-ins locally, syncing when a connection returns. Venue wifi on a Saturday with
a few hundred phones on it is not something to bet the door on, and retrofitting
offline support later is substantially more work than building it in.

Needs camera access, which requires HTTPS; GitHub Pages provides it.

### 9.9 Knock-on changes in the 3D scene

`Scene.jsx:12` declares `SECTIONS` and `BG` as fixed arrays keyed by DOM id. Renaming
`register` to `rsvp` touches both, plus the lookups in `RingsGroup` (`Scene.jsx:56`)
and `Showroom` (`Scene.jsx:157`). The per-frame `Measure` loop already skips missing
sections (`Scene.jsx:27`), so a guest page with fewer sections needs no change there.

`Showroom` reads `GIFTS` from `config.js` at module scope and must take the fetched
gift list instead.

---

## 10. Left to the builder

- Table, column and route naming; migration layout.
- Admin component structure and styling, within the existing design language.
- How the fetched guest and gift data reach components — extending the existing
  zustand store (`store.js`) is the obvious path.
- QR encoding. The current `OT1:<token>` prefix (`App.jsx:182`) is a reasonable
  starting point.
- Which email provider, and the template.
- Loading and error states for the guest fetch, including offline.
- Where RSVP sits in the scroll order now that registration is gone.

## 11. Calls made while writing this, open to correction

- **The email RSVP button pre-selects rather than submits.** Link scanners would
  otherwise RSVP on the guest's behalf. One extra tap, no phantom confirmations.
- **The usher picks a door rather than the scanner inferring it.** Inference would
  need per-door devices or geolocation; a dropdown is more reliable and faster.
- **Repeat scans read as already-admitted, not refused.**
- **The admin bundle loads lazily**, so guests never pay for it.
- **`email` is nullable**, because WhatsApp-only guests are expected.
- **Refusals are logged**, not just admissions — the couple will want to know.
- **Cocktail gets an RSVP checkbox** for church and reception guests (§3). It is the
  only one of the four meals with no direct signal, and deriving it over-counts.
- **RSVPs stay editable with no cut-off** (§9.3).
- **The scanner works offline**, pre-caching the list and queuing check-ins (§9.8).
- **Ushers get individual accounts**, not a shared login (§9.2).
- **Hash routing and a scripted deploy**, because the current single-bundle config
  cannot lazily load the admin area (§7).

---

## 12. Open — needs the couple

Four questions the builder check surfaced that only Omolade and Tomiwa can answer.
Recorded here so the answers land in the document rather than only in chat.

1. **How does a guest actually give?** The gift flow is simulated today and §5 keeps
   it that way, but §9.5 seeds a list deliberately tiered from ₦35,000 to ₦1.5M —
   which only pays off if giving is possible. Either the list is informational
   (show account details, drop the fake payment modal and the progress bars), or
   real payments come in (Paystack, a live key, real money, real reconciliation).
   The current middle state sends hundreds of real guests a button that takes their
   intention and nothing else, and lets anyone drag the honeymoon bar to "fully
   given."
2. **One QR, two people.** §3 fixes one seat per invite; §9.8 lets a repeat scan
   through as already-admitted. A forwarded WhatsApp link makes those cancel out.
   Does the door turn away the second person, or does the seat count drift?
3. **Domain, and whose accounts.** The invite link is the product — it gets pasted
   into hundreds of WhatsApp messages, and `24gerald.github.io/omolade-tomiwa-wedding/?i=…`
   reads like phishing. A custom domain also lets email be sent from a verified
   domain, which is most of the spam problem. Separately: the Supabase and email
   accounts must be in the couple's names, or they are locked out in February —
   the exact failure this project exists to prevent.
4. **When does the first batch of invitations go out?** Decides shipping order.
   Early January means guest page, guest admin and the WhatsApp link ship first,
   with the scanner and door log following in February.
