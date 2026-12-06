# Spec — Tiered invitation site

**Repo:** `24Gerald/omolade-tomiwa-wedding`
**Design doc:** [2026-12-05-tiered-invitation-site-design.md](./2026-12-05-tiered-invitation-site-design.md)
**Status:** Seams confirmed. Payments, door policy and bulk sending decided.
Two items remain in §Still open — neither blocks the first slice of work.

---

## Problem Statement

Omolade and Tomiwa are marrying on Saturday 27 February 2027 at Funplex Resort,
Magodo. The entire wedding happens in one day, across five events, and **different
guests are invited to different parts of it**.

The site they have today works against all three things they need:

1. **It shows the whole day to everyone.** The church ceremony is a tight setting.
   A guest invited only to the reception should not learn it happened — but the
   running order publishes a 1:00 PM start to anyone with the URL.
2. **It cannot tell them who is coming.** There are four separate meals. The
   register form writes to `localStorage` and nothing reaches the couple, so they
   would be catering blind.
3. **It cannot be changed without a developer.** Guests and gifts will change
   weekly until February, and the couple cannot ship code.

The traditional wedding, which opens the morning, is invited by word of mouth and
must appear nowhere in the software.

## Solution

The site becomes a **per-guest invitation**. The couple maintain the guest list in
an admin area; each guest gets a private link; opening it shows only the part of the
day that guest is invited to, with the dress code for those events, and asks them to
confirm. Ushers scan a QR at each door and get a straight yes or no for that door.

### The access model

Revised 6 December. Two things decide what a guest may attend.

**The entry point** says where their day starts, and everything from there runs on.
A church guest always has the reception; there are no gaps in the middle.

**The after-party is separate**, because it can be cut off the end on its own — some
guests are at the church and the reception and are not invited onward. It is the only
event that detaches, so it is a flag rather than a second tier.

| Entry point | After-party | Open events |
|---|---|---|
| `church` | yes | church (1:00 PM) → cocktail (2:30) → reception (3:30) → after-party (7:00) |
| `church` | no | church (1:00 PM) → cocktail (2:30) → reception (3:30) |
| `reception` | yes | cocktail (2:30) → reception (3:30) → after-party (7:00) |
| `reception` | no | cocktail (2:30) → reception (3:30) |
| `afterparty` | — | after-party (7:00) |

Cocktail is never an entry point — it is the gap between church and reception, and
appears automatically for the two earlier tiers.

The flag is **ignored** for a guest whose entry point is the after-party: they are
invited to it by definition, so an accidental `false` cannot produce a guest invited
to nothing. Absent means included; only an explicit `false` removes it.

The admin states this as a phrase per guest — "White wedding through Reception",
"Reception only" — read from the entry point rather than the first open event, so the
incidental cocktail never leads the sentence.

**One invite admits one person.** No plus-ones, no household invites.

---

## User Stories

### The guest

1. As an invited guest, I want to open my personal link and see my own name, so that I know the invitation is genuinely for me and not a forward.
2. As a guest invited from the church onward, I want to see the ceremony, cocktail, reception and after-party with their times, so that I can plan my whole day.
3. As a guest invited from the reception onward, I want my day to begin at the cocktail hour, so that I am not given information about an event I am not invited to.
4. As a guest invited only to the after-party, I want to see just that event, so that I arrive at the right time and nothing else.
5. As a reception-tier guest, I want the church ceremony to be genuinely absent — not hidden with styling — so that reading the page source or network traffic tells me nothing either.
6. As a guest, I want to see the dress code for each event I can attend, so that I know what to wear without asking.
7. As a church or reception guest, I want to see the colour palette as actual swatches with guidance, so that I can match something I already own rather than guess from a word.
8. As an after-party guest, I want to be told plainly that anything goes, so that I do not overthink it.
9. As a guest, I want to confirm which of my open events I will attend, as individual checkboxes, so that I can come to the reception without committing to the church.
10. As a guest who cannot come at all, I want a clear way to decline, so that I am not chased.
11. As a guest who tapped "I'll be there" in my email, I want to land on my page with that answer already selected, so that confirming takes one more tap.
12. As a guest who changes their mind, I want to return to my link and change my answer, so that the couple have the truth rather than my first guess.
13. As a guest, I want my QR pass visible on my page from the moment I open it, so that I do not have to submit a form to get in.
14. As a guest, I want my pass to state what it admits me to, so that I know before I reach the door.
15. As a guest, I want the page to be readable on my phone without pinching, so that I can check the time while travelling.
16. As a guest on a mid-range Android phone, I want the times and dress code to be readable quickly, so that a heavy 3D scene does not stand between me and the information.
17. As a guest, I want to see the couple's story — the photo walk, the proposal film — so that the invitation feels like theirs and not a form.
18. As a guest, I want to browse the gift list at a range of prices, so that I can give something within my means.
18a. As a guest, I want to pay for a gift by card, transfer or USSD and have the money actually reach the couple, so that my gift is real.
18b. As a guest, I want to give part of an expensive gift rather than all of it, so that I can contribute to the honeymoon without funding it alone.
18c. As a guest, I want to see a receipt or confirmation after paying, so that I know it went through.
18d. As a guest who closed the tab mid-payment, I want my gift still recorded, so that my money is not lost to a browser accident.
19. As a guest, I want to see the venue and a note about directions and parking, so that I can find it.
20. As a guest, I want a countdown to the day, so that it feels close.
21. As a guest whose link fails to load, I want to be told clearly rather than shown an empty page, so that I know to try again or ask.

### The visitor without a code

Revised 6 December: the public page is the whole wedding site **minus the parts that
differ per guest**. Someone without a code is not a trespasser — they are a friend who
hasn't opened their link yet, or someone the couple pointed at the site.

22. As someone who reaches the bare URL, I want to see the couple's story and photographs, so that the site feels like an invitation rather than a locked door.
23. As someone without a code, I want to see the proposal film and the photo wall, so that I get the part of this that is meant for everyone.
24. As someone without a code, I want the date, the venue and the countdown, so that I know when and where the wedding is.
25. As someone without a code, I want to browse and give from the gift list, so that I can send something whether or not I am attending.
26. As someone without a code, I want to be told plainly that the schedule and my pass live on my own invitation link, so that I know to go and find it.
27. As a reception-tier guest who opens the public page by accident, I want it to contain no running order at all, so that the tiering is not defeated by the front door.
28. As someone with a mistyped code, I want exactly the same page as someone with no code, so that I cannot tell whether a code nearly worked and probe for others.
29. As a curious guest, I want the site to give me no way to list other guests or discover their codes, so that the couple's list stays private.

### The couple (admin)

25. As the couple, I want to sign in to a private area with email and password, so that only we can change things.
26. As the couple, I want to add a guest with their name, email, phone and entry point, so that they become invitable.
27. As the couple, I want to paste a list of names and create many guests at once, so that building a list of hundreds does not take an evening.
28. As the couple, I want to edit a guest's entry point after creating them, so that I can move someone up or down as plans change.
29. As the couple, I want to delete a guest, so that a mistake or a withdrawn invitation disappears.
30. As the couple, I want to search the guest list by name, so that I can find one person among hundreds.
31. As the couple, I want to filter by entry point and by RSVP status, so that I can see who has not replied.
32. As the couple, I want to copy a guest's invite link with one tap, so that I can paste it anywhere.
33. As the couple, I want a ready-written WhatsApp message per guest containing their link, so that inviting someone is one tap and a paste.
34. As the couple, I want to send a guest their invitation by email from the admin, so that I can use email where I have an address.
35. As the couple, I want to see when an invitation was last sent to each guest, so that I do not send twice or forget someone.
35a. As the couple, I want one button that sends invitations to everyone not yet invited, so that I do not click through hundreds of guests one at a time.
35b. As the couple, I want to send to a whole tier at once, so that I can invite all the reception guests the day we finalise that list.
35c. As the couple, I want to tick specific guests and send only to them, so that I can handle late additions and corrections.
35d. As the couple, I want to see how many people a bulk send will reach **before** I confirm it, so that I never fire off hundreds of emails by accident.
35e. As the couple, I want a bulk send to skip anyone already invited, so that nobody receives the invitation twice.
35f. As the couple, I want to see which sends succeeded, which were skipped and which failed, so that I can follow up rather than assume.
35g. As the couple, I want a send that hits the provider's daily limit to pause and resume rather than fail silently, so that no guest is quietly dropped.
35h. As the couple, I want guests with no email address surfaced as a WhatsApp list, so that the bulk send does not pretend they were reached.
36. As the couple, I want to add a guest with no email address, so that WhatsApp-only guests are first-class.
37. As the couple, I want a live headcount for each of the four events, so that I can order the right amount of food.
38. As the couple, I want to see totals for invited, confirmed, declined and still pending, so that I know how much of the list is still unknown.
39. As the couple, I want to know when the headcount last changed, so that I know how stale the number I gave the caterer is.
40. As the couple, I want to add, edit and reprice a gift, so that the list reflects what we actually need.
41. As the couple, I want to reorder gifts, so that the ones that matter appear first.
42. As the couple, I want to deactivate a gift without deleting it, so that I can take something off the list and keep its history.
43. As the couple, I want to optionally attach a 3D model to a gift from a list of what exists, so that it appears in the showroom.
44. As the couple, I want gifts without a model to still appear in the full list, so that I am never blocked from adding one.
45. As the couple, I want to see who gave what, with their message, so that we can thank people.
46. As the couple, I want to create a login for each usher, so that they can scan without having our password.
47. As the couple, I want to see the door log after the day, so that we know who came to what.
48. As the couple, I want the whole admin area to be something we operate from a phone or laptop with no developer, so that we are not blocked in February.
49. As the couple, I want our Supabase and email accounts in our own names, so that we are never locked out of our own wedding.

### The usher

50. As an usher, I want to sign in on my own phone, so that I can start scanning without special equipment.
51. As an usher, I want to choose which door I am on when I start, so that the device knows what it is checking.
52. As an usher, I want that choice to stick, so that I am not re-selecting it between guests.
53. As an usher, I want a scan to give me a plain green or red for my door, so that I am not interpreting a guest's tier while a queue builds behind them.
54. As an usher, I want the guest's name shown large, so that I can greet them and confirm at arm's length.
55. As an usher, I want a second scan of the same code at my door to show red with the time it was first admitted, so that I know a link has been forwarded.
55a. As an usher, I want to override that refusal with one tap when I can see it is the same guest returning, so that nobody real is turned away.
55b. As the couple, I want overrides recorded against the usher who made them, so that the door log tells the whole story.
56. As an usher, I want scanning to keep working when the venue wifi dies, so that the church door does not stall at 1:00 PM.
57. As an usher, I want check-ins made offline to sync when the connection returns, so that the couple's log is complete.

---

## Implementation Decisions

### Platform and hosting

- Keep the existing stack: Vite 5, React 18, React Three Fiber 8, drei, postprocessing, GSAP ScrollTrigger, Lenis, zustand. Source in `source/`, built to the repository root, served by GitHub Pages.
- **Supabase** (free tier) provides Postgres, row-level security, auth, and — now that payments are real — Edge Functions for the server-side work the browser cannot be trusted with. Chosen over a static baked-in guest list because the couple must edit without a rebuild, because RSVPs need somewhere to land, and because a baked list ships inside the bundle for any guest to read.
- Email via **Resend or Brevo** (free tier). WhatsApp is treated as an equal delivery path, not a fallback: Lagos wedding invitations travel on WhatsApp, and mail from a new domain risks Gmail spam.
- Free Supabase projects pause after inactivity. The site sits idle for weeks, then must serve every guest on one Saturday — a scheduled keepalive is required.

### Build and routing

- Routing is **hash-based** (`#admin`, `#scan`), matching the existing `#dashboard` convention. GitHub Pages offers no SPA rewrites, and hash routing sidesteps that entirely.
- `inlineDynamicImports: true` in the Vite config must be removed so the admin and scanner can load lazily. A guest must never download the admin bundle.
- The documented deploy — hand-copying `dist/app.js` to the root and pasting `dist/style.css` into the root `index.html` — cannot survive multiple chunks. Replace it with a deploy script.

### Data model

Four tables in Postgres.

- **`guests`** — `id`, `code` (the URL token), `name`, `email` (nullable), `phone` (nullable), `entry_point`, `afterparty` (boolean, default true), `rsvp`, `rsvp_events`, `rsvp_at`, `invite_sent_at`, `created_at`.
- **`gifts`** — `id`, `name`, `price`, `note`, `model` (nullable), `sort_order`, `active`.
- **`contributions`** — `gift_id`, `amount`, `name`, `message`, `test`, `created_at`.
- **`checkins`** — `guest_id`, `door`, `result`, `at`, plus the usher who scanned. One row per scan including refusals.

`code` reuses the existing unambiguous alphabet (no look-alike characters) already used for tokens in the current data layer.

### Access rules

Row-level security is load-bearing — the concealment goal is only as strong as the policy:

- Anonymous readers may fetch **exactly one** `guests` row by exact `code` match. No listing, no prefix matching, no count.
- Anonymous readers may update **only** the RSVP columns, **only** on their own row. They cannot change their own `entry_point`.
- `gifts` are world-readable; `contributions` are insert-only for anonymous users.
- `checkins` are writable by an authenticated usher, readable by the couple.
- The full `guests` table is readable by the couple **and by authenticated ushers**, who need it cached on-device to scan offline.

Ushers get **individual accounts** created by the couple, not a shared login — a shared credential leaks the first time it is typed in front of someone, and the door log should attribute a scan to a person.

### Tier derivation

A single pure function maps `entry_point` to the ordered list of open events. Every surface derives from it: the running order, the dress codes, the RSVP checkboxes, the pass wording, and the scanner's verdict. There is no second place where tier logic is written.

**Concealment is a rendering rule, not a styling rule.** An event the guest is not invited to must never enter the DOM and must never appear in a network response. Fetch the guest's row, derive their events, render those. Never fetch the full schedule and hide part of it.

### The guest page

- URL shape `/?i=<code>`.
- Retained unchanged: hero, entrance, the 23-photo life walk, the proposal film and night wall, the countdown, the gift showroom.
- The running order is filtered to the guest's open events, and each entry gains a dress-code line. Church and reception carry the colour palette.
- **The register section is removed entirely** and replaced by an RSVP section. The guest is already on the list; they do not sign up. Their QR pass is present on load.
- `?i=<code>&rsvp=yes|no` pre-selects an answer and scrolls to it. **It must not submit.** Mail scanners and link previewers fetch URLs unattended and would RSVP on the guest's behalf.
- RSVPs are editable indefinitely, with no cut-off. A lock would only convert changes of mind into WhatsApp messages the couple process by hand.
- No code and a wrong code produce the **same** page, so a near-miss cannot be distinguished from a miss.

**What is public, and what is not** (revised 6 December). The page is the same page
either way; only the last section changes.

| Public — anyone with the URL | Invitation only |
|---|---|
| Hero, entrance, the 23-photo life walk | The running order and its times |
| The proposal film and night wall | Dress codes and the colour palette |
| Date, venue, countdown | The RSVP checkboxes |
| The full gift list, and giving | The QR pass and the guest's name |

The RSVP section is replaced for a visitor without a code by a short block saying the
schedule, the dress code and their pass live on their own invitation link.

**No event times are public, including the later ones.** Publishing "reception 3:30"
would tell an uninvited reader that something happens before it, and a church-tier
guest who opens the public page by accident must not be able to cross-check their own
page against a fuller one. The running order is all-or-nothing.

### Dress code

Attaches to the event, not the guest.

- **Church and reception** — a shared colour palette; any English or dinner dress in one of the palette colours.
- **After-party** — anything.
- **Traditional** — communicated in person, absent from the software.

> ⚠️ The palette image and its write-up have not been supplied. The build needs a
> `palette` structure (named swatches plus a paragraph of guidance) wired into the
> church and reception cards. Ship placeholder swatches; nothing else blocks on it.

### Mobile running order

At 375px, "Mocktails, meet and greet" already wraps to three lines, because the time
column takes `minmax(96px, 180px)` of the screen. Each entry is about to gain a dress
code and an access line. Restack to time-above-title below roughly 600px.

### Gifts and the 3D showroom

Gift **records** come from the backend and are unlimited. The **showroom** is a fixed
set of hand-sculpted three.js models, each 20–40 lines of primitives — an admin form
cannot produce one. The two are decoupled: the existing `Product` component already
returns `null` for an unrecognised model name, so a gift with a model appears on a
plinth and one without is list-only. Both appear in the full list.

Cap the showroom around eight. Each gift adds 85svh of scroll, and the showroom lays
every gift along one axis — build it from gifts that **have** a model, and size the
contact shadows off that filtered count rather than the full list.

Three models to add: **sofa set, washing machine, solar panels** (pairing with the
inverter already modelled).

**Seed list.** The existing seven gifts floor at ₦150,000, which prices most guests
out of giving at all. Seed alongside them, in the dry voice of the existing notes:

- *Large* — solar panels ₦1,500,000 · sofa set ₦900,000 · washing machine ₦600,000 · bed and orthopedic mattress ₦550,000 · split AC ₦500,000 · deep freezer ₦450,000 · six-seater dining set ₦450,000
- *Middle* — gas cooker and cylinder ₦250,000 · wardrobe ₦250,000 · curtains ₦200,000 · air fryer ₦150,000 · living-room rug ₦150,000 · water dispenser ₦120,000 · dinner set and cutlery ₦100,000
- *Small* — blender ₦80,000 · duvet and bedding ₦70,000 · towels and linen ₦60,000 · standing fan ₦55,000 · iron and board ₦45,000 · pressure cooker ₦40,000 · kettle and toaster ₦35,000

### Cocktail headcount

Cocktail gets an **RSVP checkbox** for church and reception guests. It is one of the
four meals and the only one with no direct signal; deriving it from the church and
reception answers over-counts, because a reception guest arriving at 3:30 did not eat
at 2:30. This is a question, not an invitation — nobody is invited specifically to the
cocktail.

### Payments — real, via Paystack

Guests give real money. This changes the shape of the gift section substantially.

- **The Paystack public key ships in the browser; the secret key must never.** Amounts reported by the client cannot be trusted either — a contribution is only written after the server has verified the transaction reference against Paystack's API.
- A **Supabase Edge Function** performs that verification and writes the `contributions` row. The browser's job ends at completing the Paystack checkout and handing over the reference.
- A **Paystack webhook** is the backstop for guests who close the tab after paying but before the browser reports back. The webhook must verify the signature and be idempotent — the same reference arriving twice writes one row.
- `contributions` gains `paystack_ref` (unique) and `status`. The `test` flag stays, defaulting false, so pre-launch testing is distinguishable from real money.
- Progress bars now represent money that actually arrived, so they must be computed from verified contributions only.
- Paystack settles in naira to a Nigerian bank account and requires a verified business or personal account. **The couple must own this account**, as with Supabase.
- Until the live key exists, the flow runs against Paystack **test keys** with their published test cards — real integration, no real money.

### Sending invitations — bulk, by tier, or by selection

The couple send from the admin, three ways:

- **Everyone** who has not yet been sent an invitation.
- **A whole tier** — all `church` guests, all `reception` guests, all `afterparty` guests.
- **A hand-picked selection** from the guest table.

Every send records `invite_sent_at`, so a second "send to everyone" skips those already
done rather than inviting them twice. The couple see a count of who will receive it
**before** confirming, and a per-guest result afterwards — sent, skipped, failed.

> **Constraint worth designing around:** free email tiers cap daily volume (Resend
> ~100/day, Brevo ~300/day). A single "send to all" across a few hundred guests can
> exceed that and fail partway. Sends must therefore be queued and resumable, report
> partial failure honestly, and never silently drop a guest. Guests with no email
> address are skipped and surfaced for WhatsApp instead.

### Door scanner

- Route at `#scan`, behind usher auth, designed for a phone held one-handed in daylight.
- The usher **picks their door on sign-in** and it persists. Each scan resolves to green or red **for that door**. Inference via geolocation or per-door devices is less reliable and slower than a dropdown.
- **One QR admits one person, strictly.** A second scan of the same code at the same door shows **red**, with the time of the first admission, so the usher can see what happened. An usher who can tell it is genuinely the same guest returning overrides with one tap. The override is recorded with the usher's identity — a forwarded link should cost someone a decision, not slip through silently.
- Every scan is logged, including refusals and overrides.
- **Offline-capable**: the guest list is pre-cached on sign-in and check-ins queue locally, syncing when a connection returns. A scanner that stalls with a queue behind it is the same failure as an usher doing tier arithmetic by hand.
- **Known limitation, accepted:** offline scanning weakens strict duplicate detection. A device that has not synced can only catch duplicates *it* has seen, so two ushers working the same door offline could each admit the same forwarded code. Detection catches up on sync and the duplicate appears in the door log. Closing this properly would mean a live connection at every door, which contradicts the offline requirement above. Mitigate by assigning one device per door where possible.
- Camera access requires HTTPS, which Pages provides.
- QR payload keeps the existing `OT1:<token>` prefix shape.

### Knock-on changes in the 3D scene

The scene declares its sections and background colours as fixed arrays keyed by DOM
id. Renaming `register` to `rsvp` touches those plus two per-frame lookups. The
measurement loop already skips missing sections, so a guest page with fewer sections
needs no change there. The showroom currently reads the gift list from the config
module at import time and must take the fetched list instead.

---

## Testing Decisions

### What makes a good test here

Test what a guest, usher or couple-member can observe: what is on the page, what the
database hands back, what the scanner decides. Never assert on component internals,
zustand state shape, or which function called which. A test that breaks when the
running order is restyled but the right events still render is a bad test.

The highest-value assertions are **negative** ones. The project's primary anti-goal is
a reception guest learning the ceremony happened, so the tests that matter most assert
that something is *absent* — from the DOM, from the payload, from the response.

### Prior art

**None — this repo has no test infrastructure.** `package.json` declares only `build`
and `dev` scripts and no test dependencies. Vitest plus Testing Library and jsdom are
the natural fit for a Vite project and should be added as part of this work.

### Seams

Two, and only two. **Confirmed with the couple, 5 December 2026.**

A third seam for pure tier-derivation unit tests was considered and dropped: the
logic lives in one function that both seams already exercise, and testing it
separately would re-assert from the inside what Seam 1 asserts from the user's side.

**Seam 1 — the rendered page, with the data layer faked at its module boundary.**

Everything user-facing is asserted here: tier filtering, concealment, RSVP, the
no-code page, the admin, the scanner's verdicts. Render the app with a stubbed guest
and gift source, drive it as a user would, assert on the DOM.

This works because the app already degrades gracefully without WebGL. `glOK()` probes
for a WebGL context and returns false under jsdom, which puts the app on its static
path — the plain photo list, the plain gift list — and the 3D scene is never
imported. No mocking of three.js is required. *(One thing to verify early: jsdom does
not implement `matchMedia`, and while the reduced-motion check is guarded for that,
the Lenis smooth-scroll setup may need stubbing.)*

**Seam 2 — the database, through a real client.**

Row-level security cannot be tested through the UI, and it is the single mechanism
enforcing the concealment guarantee. Run against a local Supabase instance, connecting
as anonymous, as an usher and as the couple, asserting what each can read and write:

- anonymous can fetch one guest by exact code, and **cannot** list, count, or prefix-match
- anonymous can update RSVP columns on their own row and **cannot** change `entry_point`
- anonymous cannot read another guest's row given a different code
- an usher can write check-ins and read the list; an usher cannot edit guests
- only the couple can read contributions and the door log

A permissive policy here defeats the entire design silently, so these are assertions,
not a careful read-through.

### Modules under test

- **Tier derivation** — exercised through both seams; it is the one piece of logic every surface depends on.
- **Scanner verdict** — given a guest, a door and prior check-ins: admitted, refused, or already-admitted.
- **Guest page rendering** — one test per tier, each asserting both what appears and what does not.
- **RSVP flow** — including that a `?rsvp=yes` deep link selects without submitting.
- **Offline check-in queue** — scans taken with no connection sync exactly once when it returns.
- **Payment verification** — a contribution is written only against a reference Paystack confirms; a client claiming an amount Paystack did not verify writes nothing. The webhook is idempotent: the same reference twice writes one row. These are the tests that stop the progress bars becoming fiction, and they belong at Seam 2.
- **Bulk send** — selection resolves to the right guest set, already-invited guests are skipped, a provider limit pauses rather than drops, and a partial failure is reported rather than swallowed.

---

## Out of Scope

- The traditional wedding, in any form, anywhere in the software.
- Seat and table assignment; the couple handle seating off-site.
- Plus-ones, household invites, and any guest-managed guest list.
- Guest self-registration.
- Refunds, and any handling of a gift given to something later removed from the list.
- Internationalisation.
- Native apps for the scanner; it is a web page.

---

## Decisions log

Answered by the couple, 6 December 2026:

1. **Giving is real.** Paystack, live money. See §Payments.
2. **The door is strict, with an usher override.** See §Door scanner.
3. **Invitations are sent in bulk** — to everyone, to a tier, or to a selection.
   See §Sending invitations.

## Still open

Neither blocks the first slice of work, but both need answering before launch.

- **The invite URL.** Decided 6 December: the base URL is produced by **one function
  with a single definition** — never hardcoded, never string-concatenated at a call
  site. Swapping to a custom domain later is then one edit. The domain itself is
  still undecided; it does not block, but links already sent to guests would break
  if it changes, so it wants settling before the first batch goes out.
- **Account ownership.** Supabase, the email provider and Paystack must all be
  registered in the couple's own names. Nobody else can create these for them, and
  an account in a developer's name locks them out of their own wedding in February.
  Paystack additionally requires a verified Nigerian bank account for settlement.
- **When the first batch of invitations goes out.** Unanswered. Default posture until
  told otherwise: build in dependency order, keeping the invitation path (guest page,
  guest admin, bulk send) ahead of the door path (scanner, log), so the couple can
  send whenever they are ready.

---

## Further Notes

- **The current data layer is a mockup, not a working feature.** It reaches for the
  Claude artifact database, which does not exist on GitHub Pages, so registration
  falls back to `localStorage` and the dashboard renders empty. Verified in the
  browser. The file is replaced wholesale — there is no migration to perform.
- Nearly every guest will open this on a phone, on Nigerian mobile data. Payload size
  and time-to-readable-information matter more than they would for a desktop audience.
- `source/public/media` is a symlink to the repository's root `media/` directory,
  added so the Vite dev server (which runs from `source/`) can serve photos that live
  at the root. Dev-only; it is not part of the build.
