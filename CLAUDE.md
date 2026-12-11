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
   come back.
4. **Read it as he lives it.** Evenings he showers and washes his face there;
   he wears sunscreen daily; he's on tretinoin; azelaic is ticklish; October
   redness came from stacking acids with vitamin C. A plan that's "valid" but
   ignores his day is wrong.

## Every report he sends

Before answering, look at the last 7 days: skips, swaps/pins (`profile.pins`
with `bumps`), steps he added, steps never ticked. A repeated override is a
signal the plan doesn't fit him — raise it and adapt, don't wait for him to
say so. The weekly skin check-in (`profile.skinCheckins`) counts too.

## Design (2026-12-11 facelift — keep new screens in this look)

Ivory, ink and bronze, after Aesop / Augustinus Bader / La Prairie. Colours
only through `T` (light) / `THEME_DARK`: bone canvas, warm paper cards,
hairline borders, one bronze accent, every status colour muted. Type:
Cormorant Garamond (weight 500–600) for titles and section heads, Hanken
Grotesk for everything else, small uppercase labels tracked ~0.16em;
Assistant / Frank Ruhl Libre carry Hebrew. No emoji in headers, tabs or
buttons — use words or a quiet glyph (☼ ☾). Step tips stay up for their
reading time (`tipReadSeconds`: ≥ 60 s, 1.5 s a word, ≤ 5 min).

## Deploy

Bump `APP_VERSION` (YYYY-MM-DD.N) on every push; commit with the attribution
lines; `git -c push.negotiate=true push origin HEAD:main`; verify through the
contents API (never raw.githubusercontent). Data changes go through named,
idempotent migrations that never overwrite his own edits.
