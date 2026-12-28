// 2026-12-29: the Products tab shows each product's next scheduled date. It
// has to be the date the Day view will really show it.
const assert=require('assert');const {load,seedProfile,plan}=require('./sim');
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const get=load([2026,11,29]);const prof=seedProfile(get);const T='2026-12-29';const next=get('nextDatesIn'),label=get('nextDateLabel');
const am=next(prof,'am',T),pm=next(prof,'pm',T),pl=plan(get,prof,60);
t('every date is the first day the plan has the product, in that session',()=>[['am',am],['pm',pm]].forEach(([s,m])=>prof.products.forEach(p=>{
  const d=Object.keys(pl).filter(k=>k.endsWith(':'+s)&&k>=T).sort().find(k=>pl[k].some(x=>x.id===p.id));
  const lim=get('addDaysStr')(T,55);if(d)assert.strictEqual(m[p.id]&&m[p.id].date,d.split(':')[0],p.genericName);else assert.ok(!m[p.id]||m[p.id].date>lim,p.genericName);})));
t('every scheduled product has a next date, the 12-weekly ones included',()=>prof.products.filter(p=>p.scheduled).forEach(p=>assert.ok(am[p.id]||pm[p.id],p.brandName+' '+p.genericName)));
t('nothing unscheduled gets one',()=>prof.products.filter(p=>!p.scheduled).forEach(p=>assert.ok(!am[p.id]&&!pm[p.id],p.genericName)));
t('done or skipped today moves on to the next time; the product panel agrees',()=>{const p=pl[T+':am'][0];assert.strictEqual(am[p.id].date,T);
  [{done:true},{done:false,skipped:true}].forEach(x=>{const q={...prof,logs:[...prof.logs,{id:1,date:T,session:'am',productId:p.id,...x}]};
    const a=next(q,'am',T)[p.id],b=next(q,'pm',T)[p.id];assert.ok(a.date>T);const e=get('earlierSlot')(a,b);const u=get('productUsage')(q,p.id,T).nextScheduled;assert.deepStrictEqual([u.date,u.session],[e.date,e.session]);});});
t('labels',()=>{assert.strictEqual(label({date:T,session:'pm'},T),'Today, evening');assert.strictEqual(label({date:'2026-12-30',session:'am'},T),'Tomorrow, morning');assert.strictEqual(label({date:'2027-01-16',session:'pm'},T),'Sat, Jan 16');
  assert.strictEqual(get('nextDateText')({id:1},{}),'No date in the next 5 months');});
t('the sooner session wins; an empty profile is survived',()=>{const e=get('earlierSlot'),A={date:T,session:'am'},P={date:T,session:'pm'};assert.strictEqual(e(P,A),A);assert.strictEqual(e(A,P),A);assert.strictEqual(e(undefined,P),P);assert.strictEqual(e(A,undefined),A);
  assert.deepStrictEqual(next({},'am',T),{});});
t('fixed-day labels never repeat a day',()=>{const F=get('fixedDaysLabel'),w=(...o)=>({fixedDays:o.map(weekOffset=>({weekday:4,session:'am',everyWeeks:4,weekOffset,from:'2026-12-27'}))});
  assert.strictEqual(F(w(0,1,2)),'Thu AM (3 of 4 wks)');assert.strictEqual(F(w(3)),'Thu AM (every 4th wk)');assert.strictEqual(F(w(0,1,2,3)),'Thu AM');
  prof.products.forEach(p=>{const x=F(p).split(' · ');assert.strictEqual(new Set(x).size,x.length,F(p));});});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
