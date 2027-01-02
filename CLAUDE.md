# Skin Ritual — how Claude works on this repo

Israel's personal skincare-routine PWA. One file (`index.html`), tests in `qa/`.
Replies to him: Hebrew, right-to-left, short, leading with the answer.

## Routine changes — the protocol (2026-12-05, after he kept finding the mistakes himself)

Mistakes in the routine kept reaching him (the BHA night with six steps, the
Ginseng essence doubling niacinamide, an oil cleanse and an acid wash before a
clay mask). The tests only proved the engine followed rules Claude wrote; when
a rule was wrong or missing, nothing caught it, and Claude reviewing its own
output had the same blind spots. So, for ANY change that can alter what he
applies (schedule, plans, frequencies, recipes, order, products, how-tos):

1. **Recipe first.** Know which kinds of session the change touches
   (`sessionRecipe` / `nightKind` in index.html: morning, tretinoin, retinol,
   BHA, acid leave-on, acid wash-off, vitamin C, mask, rest). If a kind has
   no clear recipe for the new situation, write it before the code.
2. **Night review.** `node qa/night-review.test.js` — checks every session of
   the coming weeks (his latest report + the seed) against rules written from
   how skin works, not from the engine's tables. Then the full `npm test`.
3. **Independent review — before shipping, every time.**
   `node qa/review-pack.js <latest report> 28 > /tmp/pack.txt`, then have a
   separate agent that has NOT seen the work review the pack as a strict
   dermatologist (every session, consecutive sessions, cleansing logic,
   stripping without rehydration, doubled actives, order, total load, how-to
   texts). Fix what holds up, rerun, repeat until it comes back clean.
   Turn each real finding into a check in night-review.test.js so it can't
   come back. The pack lists the day notices too (peel, Microfoliant) — they
   are part of what he follows. Tell the reviewer which items are his
   informed choices (and being discussed with him) so a round doesn't just
   re-argue them; a finding that would reverse his choice goes to him.
4. **Read it as he lives it.** Evenings he showers and washes his face there;
   he shaves after the morning wash, every day (12-18: a "skip it if you
   shaved today" would skip a step every time — the day's notice asks for a
   trimmer instead); he wears sunscreen daily; he's on tretinoin; azelaic is ticklish; October
   redness came from stacking acids with vitamin C. A plan that's "valid" but
   ignores his day is wrong.

## Every report he sends

Before answering, look at the last 7 days: skips, swaps/pins (`profile.pins`
with `bumps`), steps he added, steps never ticked. A repeated override is a
signal the plan doesn't fit him — raise it and adapt, don't wait for him to
say so. The weekly skin check-in (`profile.skinCheckins`) counts too.

Then read `missingPhotos` in the report (2026-12-29, "continue to search for
photos when missing"): the products with no photo, and those whose photo
wouldn't load on his phone. Search for each one every time, without being
asked; ask him for the name on the pack only when the data can't identify it.

## Design (2026-12-18 — keep new screens in this look)

After Chanel / Dior / Sephora, then softened on his word (12-18: "the white
is too white, the font disappears, the frames are missing" — the same note
as Drape 1.20): a warm ivory page (`T.bg` #F7F2E9), and every object — the
week's days, routine blocks, each step, cards, modals — a lighter card
(`T.card` #FFFDF8) inside a fine line (`T.border` #E5DDCE). Near-black
ink (#14110E), no shadows. Softened 12-29 (his word: the hard lines become
gentle round ones, clean but balanced against information): cards and steps
radius 18–20, inner boxes 12–16, buttons and chips pills; outlined buttons in
`T.line` (#CBBFAB), never black; category and rank chips are soft tints with
no outline (12-31, his word: colour is for the verdict only — Best / Good /
Bad; the kind of product is one neutral chip); the only frame inside a frame is a step card in its routine's box; an
opened step shows its details under a divider.  Dark mode is the same restraint
inverted, black with one champagne note. Colours only through `T` /
`THEME_DARK`; statuses muted. Type: Libre Bodoni (the Bodoni cut for reading sizes —
Bodoni Moda's hairlines vanished on his phone) at 500 for titles, dates
and names; Jost, loaded as the variable font, at 450 for body text and
500–600 for emphasis — never lighter. Labels, chips and buttons in small
tracked capitals (10–11.5px, ~0.1–0.18em, weight 500); buttons are ink
on ivory or ivory on ink. Assistant / Frank Ruhl Libre carry Hebrew.
Layout (12-18, his word): no week strip under the date — the day view moves
with ‹ › and Today (12-30: no list view; the tabs are Routine, Products and
Insights, centred on the screen); the routine comes first, and the weekly "How's your
skin" check-in sits at the foot of the day, as "How often each active
runs" does at the foot of the Products tab.
**Step cards** (12-31, his word: wet hands miss the tick, too much text): the
whole top of a card ticks it, with a 28px circle (34 was too big); Skip · Swap · Details are
three 44px icon buttons along the bottom, Details on the right for a right thumb (01-01); the number stands in the margin, the drag
handle on the right, away from the circle, and a finger must rest on it 220 ms.
The routine's box (title + steps, `T.card`) holds the step cards (`T.bg`). Names go through `productNames` / `ProductName`: maker in capitals,
the product's name, what it is on the line below — never a stored field raw,
never an aside in brackets. How often = `frequencyWords`, counted off the real
schedule ("Once every 2 weeks"), never weekdays. An opened product leads with
why it works for him and what to watch out for; the rest folds (`MoreRow`).
The tabs fill the width; ✦ floats at the bottom right.
Products tab (12-29, his word): one list by type, each product once, its rank
on the row, best first; photo 144×184; the next scheduled date under the
frequency (`nextDatesIn`, read off the real schedule).
Keep it crisp on the iPhone (2026-12-17, "the borders are blurry, and some
text"): no text under 10px; lines in `T.border` (#E5DDCE), never fainter;
faded text by colour, not `opacity`; no `mix-blend-mode`, and no `transform`
to centre or animate anything with text in it (half-pixel offsets and
composited layers render soft) — centre with flex or margins, animate
opacity. No emoji in headers, tabs or
buttons — use words or a quiet glyph (☼ ☾). Step tips stay up for their
reading time (`tipReadSeconds`: ≥ 60 s, 1.5 s a word, ≤ 5 min). Every
reminder leaves by itself (01-02, his word): with a timer, when the timer ends;
otherwise after its reading time; nothing can be pinned. Notices in the page use
`AutoNotice` (only time in view counts; remembered per day, shown again once in the
evening) — any new notice goes through it. `qa/notices.e2e.js`. What a
clay mask needs is a line inside the evening's box, not a card (01-02, his word).

**The month in force** (12-29, approved day by day): `ROTATION_PLANS.month5` and
the mornings in `month_plan_v2` + `month_plan_v3` (12-30: Jan 9 rest, no BHA the
Wednesday before the peel, self-tans out); `qa/month-plan-v2.test.js` holds the table he
approved to the letter. Since 01-01
(`fixed_places_v1`, his taps in Insights): Cetaphil the three Tuesdays, the Caudalie
gel a weekend morning in the same weeks, the Marine on the short rest evenings;
`qa/fixed-places.test.js`. Since 01-02 (`ginseng_more_v1`, his word: finish
it): the Ginseng Tuesday and Friday mornings, and every four weeks two BHA
Wednesdays and one tretinoin Sunday — a trial: on each report look at whether he
skips it on those evenings (Jan 6, 17, 27 first), and take it off them if he does. No
azelaic on the Tuesday after the peel (`azelaic_off_after_peel_v1`, his yes 01-02).
Waits after the evening shower (`SHOWER_WAIT`, his choice 01-02): 20 minutes before a
retinoid, AHA or peel, 5 before a salicylic leave-on; timer and how-to always say the
same number (`qa/shower-waits.test.js`).
A skipped step waits for its own day (12-07), except the oil cleanse (01-02, his
word): it comes up the next evening, clay included, unless that evening has a
retinoid, an acid or a peel. `qa/oil-carry.test.js`. Any change to a day in it goes to him first. A peel he
does himself off-plan counts: check the logs before trusting the next peel date.

**Schedule button** (12-29, his word: "should run your analysis"): the app has
no line to Claude, so `analyseSchedule` is Claude's method in code — is the
product needed, which sessions suit it, then the real plan with it. Nothing is
saved before "Add to routine"; an unreviewed product goes to Claude. When a
rule of the routine changes, change `slotProblem` with it.
**Rank vs. recommendation** (12-29): the rank judges the formula; "worth buying
again?" is separate (`REBUY`). "As good" only between equal ranks. A new review
needs a rebuy verdict when something he owns does the job better.

An alternative he already has is marked "You own it" (12-29, his word), worked
out live from his products (`ownedAlternative`) — never typed into a review.

**Product photos** (`PRODUCT_IMAGES`, `ProductImage`): every product's detail
view (the step's ▾ panel, the product modal) and its Products-tab row show
its photo — the pack centred on white (packshots are shot on white) inside a line. The table maps a name pattern to a URL: the front photo from
the product's INCIdecoder page (`incidecoder-content.storage.googleapis.com`,
public and stable — fetch the page through `inkeedecoder.com` with WebFetch
and take the product image src), or the retailer's own photo when it has
none, or a photo he took, cropped onto white in `photos/`; an entry may list fallbacks. A product without one shows its brand initial and "No photo yet · ask
Claude to find one"; when he asks, add an entry. The sandbox can't load
these hosts, so screenshots here show the initial — `qa/shots.js` (with
`qa/fontroute.js` serving the real fonts from /tmp/fonts) is for checking
the look.

**Warnings he can trust** (12-31): Products lists a clash only when the plan
puts both products in the same session (`clashesIn`). A Bad product, or one
that would push out his tretinoin, is never a "fit" in the picker
(`pickerDrawbacks`), and the second asks first. Edit shows the card's frequency
(`frequencyOptions`), and its check runs the real plan with the product in it
(`editCheckIn`); days pinned by the plan aren't editable there. An import
shows both sides, asks, and keeps the earlier data for "Bring it back".
`qa/trust-fixes.*`.

## Settings and profiles (2026-12-31, his word: he couldn't get out of the profile)

The gear opens Settings (`SettingsScreen`): Profile (the profiles and each
one's skin attributes), Appearance, Sync & backup, Load the latest version.
✕ or the gear goes back to the tab he was on. No face button, no ⋯ menu. "me" is Israel: `skinritual_v4`, migrations, backup, Insights.
Other profiles live in `skinritual_v4:<id>`, start blank and get none of
these; switching reloads the app. The routine's rules and product reviews were
written for his skin. `qa/profiles.e2e.js`.

## Insights tab (2026-12-30, his word; was "Ideas")

Insights and suggestions only — no history of changes; tell him what changed in
the reply. `insightsOf` works each insight out live from his last 28 days: add
one there as a rule on his data, never as typed text. Suggestions (`IDEAS`)
still wait for his yes or no; a rejected one leaves the page the next day.
Every insight has its actions under it (12-31, his word): the app does what it
can alone (take a product out, with undo); the rest is recorded in
`profile.insightDecisions` as "ask" and sent with "✦ שלח ל־Claude"
(`purpose: "implement-approved"`). On such a report, do every "ask" insight and
accepted suggestion — his tap is the approval, for that item only — then drop
the built `IDEAS` cards and clear those decisions in a migration. The last and
next monthly check-up stand at the top of the page.

## Deploy

Bump `APP_VERSION` (YYYY-MM-DD.N) on every push; commit with the attribution
lines; `git -c push.negotiate=true push origin HEAD:main`; verify through the
contents API (never raw.githubusercontent). Data changes go through named,
idempotent migrations that never overwrite his own edits.
