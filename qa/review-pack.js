// Builds the plain-text pack for an INDEPENDENT dermatology review of the
// coming weeks (2026-12-05): the person, every product in the plan with its
// key ingredients and how-to, and every session in order — nothing about the
// engine or its rules, so the reviewer judges the routine, not the code.
//   node qa/review-pack.js <report.txt> [days=28] > pack.txt
// The day after the report is the first day. See CLAUDE.md → routine changes.
const fs=require('fs');const path=require('path');const {load,plan}=require(path.join(__dirname,'sim'));
const [file,daysArg]=process.argv.slice(2);
if(!file){console.error('usage: node qa/review-pack.js <report.txt> [days]');process.exit(2);}
const rep=JSON.parse(fs.readFileSync(file,'utf8'));const raw=rep.profile||rep;
const d=new Date(String(rep.capturedAt||new Date().toISOString()).slice(0,10)+'T12:00');d.setDate(d.getDate()+1);
const get=load([d.getFullYear(),d.getMonth(),d.getDate()]);const prof=get('applyMigrations')(raw);const pl=plan(get,prof,+(daysArg||28));
const W=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];const nm=p=>`${p.genericName} — ${p.brandName||''}`.replace(/\s+/g,' ').trim();
const used=new Map();Object.values(pl).forEach(l=>l.forEach(p=>used.set(p.id,p)));
const recentSkips=(raw.logs||[]).filter(l=>l.skipped&&l.date>=new Date(d.getTime()-8*864e5).toISOString().slice(0,10)).length;
let out=`PERSON: ${raw.age||'40'}-year-old man. Concerns he set: ${(raw.concerns||[]).join(', ')}. Lives in Israel. Uses prescription tretinoin 0.05%.
History and context (keep up to date): in October 2026 stacking acids with vitamin C caused redness; the azelaic acid 20% (from Nov 27) is "a little ticklish". Main goals: enlarged pores and blackheads (no whiteheads), dark spots. Evenings he usually showers and washes his face in the shower. Wears sunscreen daily. Skipped steps in the last week: ${recentSkips}.

PRODUCTS IN THE PLAN (key ingredients, how-to):
`;
[...used.values()].forEach(p=>{const r=get('getProductRank')(p);out+=`- ${nm(p)}${r&&r.actives?': '+r.actives.join('; '):''}${p.howTo?` | how-to: ${p.howTo}`:''}\n`;});
out+=`\nTHE NEXT ${daysArg||28} DAYS, SESSION BY SESSION (in the order he applies the steps):\n`;
Object.keys(pl).sort().forEach(k=>{const ds=k.slice(0,10);out+=`${ds} ${W[new Date(ds+'T12:00').getDay()]} ${k.endsWith('am')?'MORNING':'EVENING'}: ${pl[k].map(nm).join('  →  ')}\n`;});
// the notices the day view shows above the routine (peel and Microfoliant, 2026-12-18) — part of what he follows
const days=[...new Set(Object.keys(pl).map(k=>k.slice(0,10)))].sort();const notes=[];
days.forEach(ds=>{const h=get('peelHeadsUp')(x=>pl[`${x}:pm`],ds,days[0],[]);const t=h&&get('peelHeadsUpText')(h)||get('retinoidBackHeadsUp')(x=>pl[`${x}:pm`],ds,days[0],[])||get('microfoliantHeadsUp')(pl[`${ds}:pm`],[],ds,days[0])||get('patchTestHeadsUp')(prof.products,prof.logs,ds,days[0]);
  if(t)notes.push(`${ds} ${W[new Date(ds+'T12:00').getDay()]}: "${t.title}. ${t.body}"`);});
if(notes.length)out+=`\nNOTICES THE APP SHOWS FROM THE MORNING ON (above the routine):\n${notes.join('\n')}\n`;
process.stdout.write(out);
