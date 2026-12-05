// Explicit request 2026-10-08: COSRX AHA/BHA toner goes into the routine.
const assert=require('assert');const {load,seedProfile}=require('./sim');
const fs=require('fs');const get=load([2026,9,8],{plan:'standard'}); // the summer week this was written for
// winter_2026_v1 later paused this toner (and other strong acids) for the winter;
// these tests check the October scheduling, so they look at the library with
// the winter pause lifted
const unwinter=prof=>({...prof,products:prof.products.map(p=>p.winterPaused?{...p,scheduled:true,winterPaused:undefined}:p)});
const seedProfileNoWinter=g=>unwinter(seedProfile(g));
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const M=()=>get('MIGRATIONS').find(m=>m.id==='schedule_cosrx_aha_bha_toner_v1');
const cosrx={id:26,genericName:'Chemical Exfoliant Toner (AHA/BHA)',brandName:'COSRX AHA/BHA Clarifying Treatment Toner',notes:'',session:'',frequency:'',stepOrder:0,nextDate:'',isOneOff:false,scheduled:false};
t('the seeded library ends up with it scheduled PM weekly, still ranked Bad',()=>{
  const p=seedProfileNoWinter(get).products.find(x=>x.id===26);
  assert.ok(p.scheduled);assert.ok(seedProfile(get).products.find(x=>x.id===26).winterPaused,'paused for winter');assert.strictEqual(p.session,'pm');assert.strictEqual(p.frequency,'weekly');
  assert.strictEqual(get('getProductRank')(p).tag,'bad');
});
t('it joins the exfoliant rotation pool and lands on an acid night within a month',()=>{
  const prof=seedProfileNoWinter(get);const prods=prof.products;
  assert.strictEqual(get('rotationRoleFor')(prods.find(x=>x.id===26)),'exfoliant');
  const T=get('todayStr')();const sc=get('buildSessionSchedule')(prods,[],'pm',get('computeEpoch')(prods,'pm'),get('addDaysStr')(T,34),get('SESSION_CAP'),[],[]);
  const nights=Object.keys(sc).filter(d=>d>=T&&sc[d].some(e=>e.productId===26));
  assert.ok(nights.length>=1,'never scheduled in 35 days');
  nights.forEach(d=>{const acids=sc[d].filter(e=>get('rotationRoleFor')(prods.find(x=>x.id===e.productId)||{})==='exfoliant');assert.strictEqual(acids.length,1,d)});
});
t('idempotent, and never rewrites one already scheduled by hand',()=>{
  const once=M().apply({products:[cosrx]});assert.strictEqual(M().apply(once),once);
  const mine={...cosrx,scheduled:true,session:'pm',frequency:'monthly'};const p={products:[mine]};assert.strictEqual(M().apply(p),p);
});
t('no-op when the product is not in the library; empty/malformed input',()=>{
  const p={products:[{id:1,genericName:'Gel Cleanser',brandName:''}]};assert.strictEqual(M().apply(p),p);
  const e={};assert.strictEqual(M().apply(e),e);
});
const EXPORT='/mnt/user-data/uploads/attachment.txt';
if(!fs.existsSync(EXPORT))console.log('  (his export file is not here \u2014 real-export case skipped)');else t('his real export: scheduled after migrations, other products untouched',()=>{
  const raw=JSON.parse(Buffer.from(fs.readFileSync(EXPORT,'utf8').trim(),'base64').toString()).profile;
  const before=get('applyMigrations')({...raw,migrations:raw.migrations.concat(['schedule_cosrx_aha_bha_toner_v1'])});
  const after=get('applyMigrations')(raw);
  const c=after.products.find(x=>x.id===26);assert.ok(c.scheduled||c.winterPaused);
  after.products.filter(x=>x.id!==26).forEach(x=>assert.deepStrictEqual(x,before.products.find(y=>y.id===x.id)));
},);
t('Bad rank means a smaller share: it runs less often than every Good acid, about half as often (6 months)',()=>{
  const prof=seedProfileNoWinter(get);const prods=prof.products;const rr=get('rotationRoleFor');const T=get('todayStr')();
  const sc=get('buildSessionSchedule')(prods,[],'pm',get('computeEpoch')(prods,'pm'),get('addDaysStr')(T,181),get('SESSION_CAP'),[],[]);
  const c={};Object.keys(sc).filter(d=>d>=T).forEach(d=>sc[d].forEach(e=>{const p=prods.find(x=>x.id===e.productId);if(p&&rr(p)==='exfoliant')c[p.id]=(c[p.id]||0)+1}));
  // peels sit out next to retinoid nights (the peel buffer, 2026-12-05), so
  // in this week the weekly One Step Peel waits — it isn't part of the share
  const good=prods.filter(p=>p.scheduled&&rr(p)==='exfoliant'&&get('getProductRank')(p).tag==='good'&&get('FREQ_DAYS')[p.frequency]===7&&!/\bpeel\b/i.test(p.genericName+' '+(p.brandName||''))).map(p=>c[p.id]||0);
  const avg=good.reduce((a,b)=>a+b,0)/good.length;
  assert.ok((c[26]||0)>=2,'COSRX dropped out: '+JSON.stringify(c));
  assert.ok(good.every(n=>n>(c[26]||0)),'a Good acid ran no more than COSRX: '+JSON.stringify(c));
  assert.ok(c[26]<=avg*0.7,`COSRX ${c[26]} vs Good avg ${avg.toFixed(1)}`);
});
t('a Good product\'s pool weight is unchanged, Bad is half',()=>{
  assert.strictEqual(get('RANK_WEIGHT').good,1);assert.strictEqual(get('RANK_WEIGHT').bad,0.5);assert.strictEqual(get('RANK_WEIGHT').best,2);
});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
