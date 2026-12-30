// 2026-12-30: he swapped the BHA into a morning; the vitamin C stayed next to
// it and the evening still planned the same BHA.
const { load, plan } = require("./sim");
const get = load([2026, 11, 30]);
let bad = 0;
const ok = (c, m) => { console.log((c ? "ok   " : "FAIL ") + m); if (!c) bad++; };
const day = "2026-12-30";
const base = { id: 0, scheduled: true, notes: "", isOneOff: false, nextDate: day, rank: "good" };
const products = [
  { ...base, id: 1, genericName: "gentle cleanser", brandName: "Anua Cleanser", session: "both", frequency: "daily", stepOrder: 10 },
  { ...base, id: 2, genericName: "vitamin C serum", brandName: "Vitamin C (ethyl ascorbic)", session: "am", frequency: "weekly", stepOrder: 30, fixedDays: [{ weekday: 3, session: "am" }] },
  { ...base, id: 3, genericName: "2% BHA liquid exfoliant", brandName: "Paula's Choice", session: "pm", frequency: "weekly", stepOrder: 25, fixedDays: [{ weekday: 3, session: "pm" }] },
  { ...base, id: 4, genericName: "moisturizer", brandName: "Gel cream", session: "both", frequency: "daily", stepOrder: 50 },
  { ...base, id: 5, genericName: "salicylic acid cleanser", brandName: "Cetaphil SA wash", session: "am", frequency: "weekly", stepOrder: 10, scheduled: false },
];
const run = (pins, logs = []) => {
  const pl = plan(get, { products, logs, pins, procedures: [] }, 1);
  return { am: pl[day + ":am"].map(p => p.id), pm: pl[day + ":pm"].map(p => p.id) };
};
const pin = (productId, session = "am") => ({ date: day, session, productId, bumps: [] });
const log = (productId, o) => ({ date: day, session: "am", productId, ...o });
const none = run([]);
ok(none.am.includes(2) && none.pm.includes(3), "a normal day: vitamin C in the morning, BHA in the evening");
const m = run([pin(3)]);
ok(m.am.includes(3) && !m.am.includes(2), "BHA added to the morning takes the vitamin C out");
ok(!m.pm.includes(3), "and the evening's BHA is gone");
ok(m.pm.includes(1) && m.pm.includes(4), "the evening keeps its cleanser and cream");
ok(!run([pin(3)], [log(3, { done: true })]).pm.includes(3), "the same once it's ticked");
ok(run([pin(3)], [log(3, { skipped: true, done: false })]).pm.includes(3), "a morning BHA he skipped leaves the evening's in place");
const w = run([pin(5)]);
ok(w.am.includes(2) && w.pm.includes(3), "an acid wash in the morning changes neither");
ok(run([pin(3), pin(3, "pm")]).pm.includes(3), "a BHA he adds to the evening himself stays");
ok(run([pin(3)], [log(2, { done: true })]).am.includes(2), "a vitamin C already ticked stays on record");
ok(run([pin(3)], [log(3, { done: true }), log(3, { done: true, session: "pm" })]).pm.includes(3), "an evening BHA already ticked stays on record");
products[4] = { ...products[4], scheduled: true, fixedDays: [{ weekday: 3, session: "am" }] };
ok(run([]).am.includes(5), "a day with the acid wash planned");
const sw = run([pin(3)]).am;
ok(!sw.includes(5) && sw.includes(1), "BHA added there: the gentle wash takes over from the acid wash");
ok(run([pin(3), pin(5)]).am.includes(5), "an acid wash he added himself stays");
process.exit(bad ? 1 : 0);
