// 2026-11-28: the pore-focused week (winterPores) — clay mask on Saturday,
// two leave-on BHA nights that always stay BHA, three retinoid nights, a
// rest night; niacinamide every morning; the BHAs say they stay on, and
// the timers know it.
const assert=require('assert');const fs=require('fs');const {load,seedProfile,plan}=require('./sim');const {P}=require('./fixture');
const get=load([2026,10,28]);
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const add=get('addDaysStr'),type=get('detectType'),groups=get('classifyActiveGroups'),sal=get('isSalicylicLeaveOn'),cg=get('conflictGroupsFor'),wd=get('weekdayOf');
const repPath='/home/claude/data3/report.txt';
const real=fs.existsSync(repPath)?get('applyMigrations')(JSON.parse(fs.readFileSync(repPath,'utf8')).profile):seedProfile(get);
const pl=plan(get,real,42);const days=[...new Set(Object.keys(pl).map(k=>k.split(':')[0]))].sort();
const pm=d=>pl[d+':pm']||[],am=d=>pl[d+':am']||[];
const isRet=d=>pm(d).some(p=>type(p)==='retinoid'),isBha=d=>pm(d).some(sal),isClay=d=>pm(d).some(p=>cg(p).includes('clay-mask'));
const isAcid=d=>pm(d).some(p=>groups(p).includes('acid-exfoliant')&&!get('isRinseOffProduct')(p));

console.log('the week, by weekday');
t('weekdayOf: Nov 28 2026 is a Saturday; bad input does not throw',()=>{assert.strictEqual(wd('2026-11-28'),6);assert.strictEqual(wd('2026-11-29'),0);[null,'x','2026'].forEach(x=>assert.ok(Number.isInteger(wd(x))||Number.isNaN(wd(x))));});
t('Saturday: clay mask — every Saturday, and on no other night',()=>days.forEach(d=>assert.strictEqual(isClay(d),wd(d)===6,d)));
t('Sunday, Tuesday: tretinoin; Thursday: the retinol (tretinoin once it runs out)',()=>days.forEach(d=>{const w=wd(d);
  if(w===0||w===2)assert.ok(pm(d).some(p=>/tretinoin/i.test(p.brandName||'')),d);if(w===4)assert.ok(isRet(d),d);if(![0,2,4].includes(w))assert.ok(!isRet(d),d);}));
t('Monday, Friday: a leave-on BHA (Paula\'s Choice or the Caudalie serum) — never another acid',()=>days.forEach(d=>{const w=wd(d);
  if(w===1||w===5){assert.ok(isBha(d),d);assert.ok(pm(d).filter(p=>groups(p).includes('acid-exfoliant')&&!get('isRinseOffProduct')(p)).every(sal),d);}else assert.ok(!isAcid(d),d);}));
t('Wednesday rests: no retinoid, no acid, no clay',()=>days.filter(d=>wd(d)===3).forEach(d=>assert.ok(!isRet(d)&&!isAcid(d)&&!isClay(d),d)));
t('the Paula\'s Choice BHA runs at least once every week',()=>{for(let i=0;i+7<=days.length;i+=7)assert.ok(days.slice(i,i+7).some(d=>pm(d).some(p=>/paula/i.test(p.brandName||''))),days[i]);});
t('never two retinoid nights in a row, never a BHA with a retinoid',()=>days.forEach(d=>{assert.ok(!(isRet(d)&&isRet(add(d,1))),d);assert.ok(!(isRet(d)&&isAcid(d)),d);}));
t('the acids that only ran on the "other" turns are paused, kept in the library',()=>{
  const paused=real.products.filter(p=>p.poresPaused);assert.ok(paused.length>=1);
  paused.forEach(p=>{assert.strictEqual(p.scheduled,false,p.genericName);assert.ok(!sal(p),p.genericName);});
  real.products.filter(sal).forEach(p=>assert.ok(p.scheduled,p.genericName+' (a BHA) was paused'));
  days.forEach(d=>[...am(d),...pm(d)].forEach(p=>assert.ok(!p.poresPaused,d+' '+p.genericName)));
});
console.log('mornings');
t('niacinamide every morning',()=>days.forEach(d=>assert.ok(am(d).some(p=>groups(p).includes('niacinamide')),d)));
t('niacinamide may share a morning with vitamin C (and does)',()=>{assert.ok(!get('groupsConflict')(cg(P(1,'Niacinamide 10% + Zinc 1%','am','daily')),cg(P(2,'Vitamin C Serum (15% L-ascorbic acid)','am','twice-weekly'))));
  assert.ok(days.some(d=>am(d).some(p=>groups(p).includes('vitamin-c'))&&am(d).some(p=>groups(p).includes('niacinamide'))));});
t('azelaic still never the morning after a BHA night; vitamin C never with azelaic',()=>days.forEach(d=>{if(am(d).some(p=>groups(p).includes('azelaic'))){assert.ok(!isAcid(add(d,-1)),d);assert.ok(!am(d).some(p=>groups(p).includes('vitamin-c')),d);}}));
t('every morning: cleanser, moisturizer, sunscreen; at most the usual number of steps',()=>days.forEach(d=>{const l=am(d);
  ['spf','moisturizer'].forEach(x=>assert.ok(l.some(p=>type(p)===x),d+' '+x));assert.ok(l.some(p=>/cleanser/.test(type(p))),d);
  assert.ok(l.filter(get('countsTowardCap')).length<=get('SESSION_CAP'),d+': '+l.length);}));
console.log('the BHA says it stays on, and the timers know it');
const tip=get('stepTip');
const bha=real.products.find(p=>/paula/i.test(p.brandName||'')),ser=real.products.find(p=>/vinopure blemish/i.test(p.brandName||''));
const clean=P(1,'Gel Cleanser','pm','daily'),toner=P(25,'Hydrating/Soothing Toner','pm','daily',{brandName:'Anua Heartleaf 77% Soothing Toner'}),mo=P(43,'Panthenol Barrier Cream (moisturizer)','pm','daily');
t('his Paula\'s Choice and Caudalie serum instructions start with "Leave-on: don\'t rinse it off"',()=>{assert.ok(/^Leave-on: don't rinse it off/.test(bha.howTo),bha.howTo);assert.ok(/^Leave-on/.test(ser.howTo),ser.howTo);});
t('before the BHA, after washing: dry skin first — a 2-minute countdown — then the leave-on instruction',()=>{
  const r=tip(clean,bha);assert.ok(r&&r.waitSec===120,JSON.stringify(r));assert.ok(/stings more/.test(r.lines[0]));assert.ok(/Leave-on: don't rinse/.test(r.lines.join(' ')));});
t('after the BHA: "it stays on — don\'t rinse it off", and a 3-minute countdown before the next layer',()=>{
  const r=tip(bha,toner);assert.ok(r&&r.waitSec===180,JSON.stringify(r));assert.ok(/^It stays on — don't rinse it off\./.test(r.lines[0]),r.lines[0]);
  const r2=tip(bha,mo);assert.strictEqual(r2.waitSec,180);});
t('the rinse-off ones are not told they stay on',()=>{
  const peel=P(22,'chemical exfoliant / peeling solution','pm','8-weekly',{brandName:'The Ordinary AHA 30% + BHA 2% Peeling Solution'});
  const micro=P(6,'powder exfoliant','pm','weekly',{brandName:'Dermalogica Daily Microfoliant'});
  [peel,micro].forEach(x=>{const r=tip(x,mo);assert.ok(r&&!/stays on/.test(r.lines.join(' ')),x.genericName);assert.ok(!get('isLeaveOnAcid')(x));});
  assert.ok(get('isLeaveOnAcid')(bha)&&get('isLeaveOnAcid')(ser));});
console.log('the migration');
const M=get('MIGRATIONS').find(m=>m.id==='pores_week_v1');
t('idempotent; adds the plan once; leaves his own instructions alone',()=>{
  const p0={products:[{...bha,howTo:'my own words'},{...P(30,'Glycolic Acid 7% Toning Solution','pm','weekly',{brandName:'The Ordinary'}),rotationRole:'exfoliant'}],procedures:[]};
  const a=M.apply(p0);assert.strictEqual(a.procedures.filter(x=>x.plan==='winterPores').length,1);assert.strictEqual(a.products[0].howTo,'my own words');
  assert.ok(a.products[1].poresPaused&&a.products[1].scheduled===false);assert.strictEqual(M.apply(a),a);});
t('does nothing before Nov 28; safe on empty or malformed',()=>{const early=load([2026,10,27])('MIGRATIONS').find(m=>m.id==='pores_week_v1');const p0={products:[],procedures:[]};assert.strictEqual(early.apply(p0),p0);
  [{},{products:null},{products:[null,{}],procedures:[null]}].forEach(x=>assert.ok(M.apply(x)));});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
