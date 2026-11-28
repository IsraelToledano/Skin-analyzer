// 2026-11-28: three leave-on BHA nights a week (winterBHA), the clay mask
// every other week, and the "How often each active runs" summary.
const assert=require('assert');const fs=require('fs');const {load,seedProfile,plan}=require('./sim');const {P}=require('./fixture');
const get=load([2026,10,28]);
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const add=get('addDaysStr'),type=get('detectType'),groups=get('classifyActiveGroups'),sal=get('isSalicylicLeaveOn'),cg=get('conflictGroupsFor');
const repPath='/home/claude/data3/report.txt';
const now=fs.existsSync(repPath)?get('applyMigrations')(JSON.parse(fs.readFileSync(repPath,'utf8')).profile):seedProfile(get);
// the three-BHA week is ready but not switched on: switch it on from Nov 29 here
const real={...now,procedures:[...(now.procedures||[]),{date:'2026-11-29',type:'rotation',plan:'winterBHA'}]};
const pl=plan(get,real,42);const days=[...new Set(Object.keys(pl).map(k=>k.split(':')[0]))].sort();
const pm=d=>pl[d+':pm']||[],am=d=>pl[d+':am']||[];
const isRet=d=>pm(d).some(p=>type(p)==='retinoid'),isBha=d=>pm(d).some(sal);
const isAcid=d=>pm(d).some(p=>groups(p).includes('acid-exfoliant')&&!get('isRinseOffProduct')(p));
const isClay=d=>pm(d).some(p=>cg(p).includes('clay-mask'));
const from=days.filter(d=>d>='2026-11-29');

console.log('the three-BHA week (from Nov 29)');
t('5 or 6 leave-on BHA nights every two weeks — up from 3–4',()=>{for(let i=0;i+14<=from.length;i+=7){const n=from.slice(i,i+14).filter(isBha).length;assert.ok(n>=5&&n<=6,`${from[i]}: ${n} in 14 nights`);}});
t('a BHA never shares a night with a retinoid or a clay mask',()=>from.forEach(d=>{if(isBha(d)){assert.ok(!isRet(d),d);assert.ok(!isClay(d),d);}}));
t('never two leave-on acid nights in a row',()=>from.forEach(d=>assert.ok(!(isAcid(d)&&isAcid(add(d,1))),d)));
t('never two retinoid nights in a row; still three a week',()=>{from.forEach(d=>assert.ok(!(isRet(d)&&isRet(add(d,1))),d));for(let i=0;i+7<=from.length;i+=7)assert.strictEqual(from.slice(i,i+7).filter(isRet).length,3,from[i]);});
t('the clay mask runs every other week, on the night after tretinoin',()=>{
  const clay=from.filter(isClay);assert.ok(clay.length>=2,`only ${clay.length}`);
  for(let i=1;i<clay.length;i++)assert.strictEqual(get('daysBetween')(clay[i-1],clay[i]),14,clay.join(' '));
  clay.forEach(d=>assert.ok(pm(add(d,-1)).some(p=>/tretinoin/i.test(p.brandName||'')),d));
});
t('a rest night (no retinoid, acid or clay) every other week',()=>{const rest=from.filter(d=>!isRet(d)&&!isAcid(d)&&!isClay(d));assert.ok(rest.length>=Math.floor(from.length/14),rest.join(' '));});
t('the other acids still get a night every two weeks',()=>{const o=from.filter(d=>isAcid(d)&&!isBha(d));assert.ok(o.length>=2,`${o.length}`);});
t('azelaic still never follows a leave-on acid night',()=>from.forEach(d=>{if(am(d).some(p=>groups(p).includes('azelaic')))assert.ok(!isAcid(add(d,-1)),d);}));
t('before Nov 29 nothing changed (the plan starts tomorrow)',()=>{const g2=load([2026,10,28]);const old={...real,procedures:real.procedures.filter(p=>p.plan!=='winterBHA')};
  const a=plan(g2,old,1),b=plan(g2,real,1);assert.deepStrictEqual(Object.fromEntries(Object.entries(a).map(([k,l])=>[k,l.map(p=>p.id)])),Object.fromEntries(Object.entries(b).map(([k,l])=>[k,l.map(p=>p.id)])));});
t('not switched on by itself: his routine as it stands has no winterBHA entry',()=>assert.ok(!(now.procedures||[]).some(p=>p.plan==='winterBHA')));
t('everyWeeks ignores junk (0, 1.5, "2") and runs weekly',()=>{
  const plans=get('ROTATION_PLANS');plans._t=[{role:'mask',offsetDays:0,everyWeeks:0}];plans._u=[{role:'mask',offsetDays:0,everyWeeks:'2'}];
  const clay=P(24,'Clay/Pore Cleansing Mask','pm','weekly',{brandName:'Beauty of Joseon Red Bean Refreshing Pore Mask',rotationAnchor:'2026-11-28'});
  const cl=P(1,'Gel Cleanser','pm','daily'),mo=P(5,'water gel moisturizer','pm','daily');
  ['_t','_u'].forEach(k=>{const sc=get('buildSessionSchedule')([cl,mo,clay],[],'pm','2026-11-28','2026-12-19',get('SESSION_CAP'),[],[{date:'2026-11-28',type:'rotation',plan:k}]);
    const n=Object.entries(sc).filter(([d,l])=>d>='2026-11-28'&&l.some(e=>e.productId===24)).length;assert.ok(n>=3,`${k}: ${n}`);});
  delete plans._t;delete plans._u;
});

console.log('how often each active runs');
const S=get('activeUsageSummary');
t('as it stands: leave-on BHA about 1.5–2 days a week',()=>{const b=S(now,'2026-11-28').find(x=>x.key==='bha');assert.ok(b&&b.planned>=1.2&&b.planned<=2.1,JSON.stringify(b));});
t('with the three-BHA week: about 2.5–3 days a week; the washes counted by their ingredients',()=>{
  const r=S(real,'2026-11-28');const by=k=>r.find(x=>x.key===k);
  assert.ok(by('bha')&&by('bha').planned>=2.5&&by('bha').planned<=3.2,JSON.stringify(by('bha')));
  assert.ok(by('bha-wash')&&by('bha-wash').planned>0,'the Cetaphil SA / Caudalie washes count as salicylic');
  assert.ok(by('retinoid')&&by('retinoid').planned===3,JSON.stringify(by('retinoid')));
  assert.ok(by('azelaic')&&by('azelaic').planned>=2&&by('azelaic').planned<=4,JSON.stringify(by('azelaic')));
});
t('ticked counts done logs only, once per day, inside the last 28 days',()=>{
  const bha=P(35,'Skin Perfecting 2% BHA Liquid Exfoliant','pm','twice-weekly',{brandName:"Paula's Choice"}),cl=P(1,'Gel Cleanser','pm','daily');
  const logs=[{date:'2026-11-27',session:'pm',productId:35,done:true},{date:'2026-11-27',session:'am',productId:35,done:true},{date:'2026-11-20',session:'pm',productId:35,skipped:true},
    {date:'2026-10-01',session:'pm',productId:35,done:true},{date:'2026-11-28',session:'pm',productId:35,done:true}];
  const r=S({products:[cl,bha],logs,pins:[],procedures:[]},'2026-11-28');assert.strictEqual(r.find(x=>x.key==='bha').used,0.3);
});
t('a removed product still counts for what he used',()=>{
  const bha=P(35,'Skin Perfecting 2% BHA Liquid Exfoliant','pm','twice-weekly',{brandName:"Paula's Choice"});
  const r=S({products:[],removedProducts:[bha],logs:[{date:'2026-11-20',session:'pm',productId:35,done:true}]},'2026-11-28');assert.ok(r.find(x=>x.key==='bha').used>0);
});
t('empty or malformed input → [] or rows, never throws',()=>{
  [null,{},{products:null,logs:'x'},{products:[null,{}],logs:[null,{date:'bad',done:true}]}].forEach(x=>assert.ok(Array.isArray(S(x,'2026-11-28'))));
  assert.deepStrictEqual(S({products:[]},'not-a-date'),[]);
});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
