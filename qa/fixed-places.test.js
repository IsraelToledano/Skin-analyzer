// 2027-01-01, sent from Insights: fixed places for the two acid washes and the
// Marine on the short rest evenings.  node qa/fixed-places.test.js [report.txt]
const assert=require('assert');const fs=require('fs');const {load,seedProfile,plan}=require('./sim');const get=load([2027,0,2]);
let n=0;const t=(m,f)=>{f();n++;console.log('  ok   ',m)};
const M=get('MIGRATIONS').find(m=>m.id==='fixed_places_v1'),hay=p=>`${p.genericName} ${p.brandName||''}`;
const R={E:/cetaphil/i,V:/vinopure purifying gel/i,M:/marine hyaluronics/i,A:/anua .*cleanser|gentle gel cleanser/i,C:/trader joe's vitamin c/i,Z:/azelaic/i};
const run=(label,prof)=>{console.log(label);const add=get('addDaysStr'),pl=plan(get,prof,84),days=[...new Set(Object.keys(pl).map(k=>k.slice(0,10)))].sort();
  const on=(re,s,to='2027-01-31')=>days.filter(d=>d<to&&(pl[`${d}:${s}`]||[]).some(p=>re.test(hay(p))));const has=(d,s,f)=>(pl[`${d}:${s}`]||[]).some(f);
  t('January: Cetaphil the three Tuesdays, Caudalie a weekend morning in the same weeks',()=>{assert.deepStrictEqual(on(R.E,'am'),['2027-01-05','2027-01-12','2027-01-19']);assert.deepStrictEqual(on(R.V,'am'),['2027-01-03','2027-01-09','2027-01-16'])});
  t('the Marine on exactly the evenings he approved, once each, between the toner and the gel',()=>{assert.deepStrictEqual(on(R.M,'pm'),['2027-01-09','2027-01-21','2027-01-22','2027-01-24']);
    days.forEach(d=>{const l=pl[d+':pm']||[],i=l.findIndex(p=>R.M.test(hay(p)));if(i<0)return;assert(['toner','cleanser'].includes(get('detectType')(l[i-1])),d);if(l.some(p=>get('detectType')(p)==='toner'))assert.strictEqual(get('detectType')(l[i-1]),'toner',d);assert.strictEqual(get('detectType')(l[i+1]),'moisturizer',d);assert(!l.some(get('isStrongEveningStep')),d);assert(!has(add(d,1),'am',p=>R.M.test(hay(p))),d)})});
  t('12 weeks: acid washes only in the morning, never two running, never with vitamin C or azelaic, never next to a peel or an AHA evening',()=>days.forEach(d=>{const w=p=>R.E.test(hay(p))||R.V.test(hay(p));assert(!has(d,'pm',w),d);if(!has(d,'am',w))return;
    assert(!has(add(d,1),'am',w),d);assert(!has(d,'am',p=>R.C.test(hay(p))||R.Z.test(hay(p))),d);assert.strictEqual(pl[d+':am'].filter(p=>get('detectType')(p)==='cleanser').length,1,d);
    [0,-1].forEach(x=>assert(!has(add(d,x),'pm',p=>get('isAcidEveningStep')(p)&&!get('isSalicylicLeaveOn')(p)),d));assert(!has(add(d,-2),'pm',get('isPeelProduct')),d)}));
  const q={...prof,migrations:prof.migrations.filter(m=>m!=='fixed_places_v1')};
  t('run again it changes nothing; days he set himself stay',()=>{assert.deepStrictEqual(M.apply(q).products,q.products);const own={...q,products:q.products.map(p=>R.E.test(hay(p))?{...p,fixedDays:[{weekday:1,session:'am'}],placedOn:undefined}:p)};assert.deepStrictEqual(M.apply(own).products.find(p=>R.E.test(hay(p))).fixedDays,[{weekday:1,session:'am'}])});
};
const seed=seedProfile(get);run('the seed',seed);
t('empty and plan-less profiles are left alone',()=>{const e={};assert.strictEqual(M.apply(e),e);const x={products:[null],procedures:[null]};assert.strictEqual(M.apply(x),x)});
t('the two requests are cleared, other decisions stay, and only additions after today count again',()=>{const c=seed.products.find(p=>R.E.test(hay(p)));const raw=load([2026,11,31]);const before={...seed,migrations:seed.migrations.filter(m=>m!=='fixed_places_v1'),products:seed.products.map(p=>R.E.test(hay(p))?{...p,placedOn:undefined,fixedDays:[{weekday:2,session:'am',everyWeeks:4,weekOffset:1,from:'2026-12-27'},{weekday:6,session:'am',everyWeeks:4,weekOffset:1,from:'2026-12-27'},{weekday:6,session:'am',everyWeeks:4,weekOffset:2,from:'2026-12-27'}]}:p),insightDecisions:{[`added-${c.id}`]:{decision:'ask'},spf:{decision:'dismiss'},'load-up':{decision:'ask'}}};
  assert.deepStrictEqual(Object.keys(M.apply(before).insightDecisions),['spf','load-up']);
  const g=load([2027,0,20]);const mk=(ds)=>({...seed,pins:ds.map((d,i)=>({id:i,date:d,session:'am',productId:c.id})),logs:ds.map((d,i)=>({id:i,date:d,session:'am',productId:c.id,done:true})).concat([2,3,4,5,7,8,9,10].map(x=>({id:100+x,date:`2027-01-${String(x).padStart(2,'0')}`,session:'pm',productId:seed.products.find(p=>get('detectType')(p)==='moisturizer').id,done:true})))});const ids=p=>g('insightsOf')(p).items.map(x=>x.id);
  assert(!ids(mk(['2026-12-28','2026-12-29','2026-12-30','2027-01-01'])).includes(`added-${c.id}`));assert(ids(mk(['2027-01-06','2027-01-11','2027-01-13'])).includes(`added-${c.id}`))});
if(process.argv[2])run('his report',get('applyMigrations')(JSON.parse(fs.readFileSync(process.argv[2],'utf8')).profile));
console.log(`\n${n} passed`);
