// Azelaic acid 20% (2026-11-26): its own active, mornings, every other
// morning to start; runs after retinoid nights, not after a leave-on acid
// night, never with low-pH vitamin C, not on a skin break.
const assert=require('assert');const fs=require('fs');const {load,seedProfile,plan}=require('./sim');const {P}=require('./fixture');
const get=load([2026,10,26]);
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const add=get('addDaysStr'),type=get('detectType'),groups=get('classifyActiveGroups'),cg=get('conflictGroupsFor'),gc=get('groupsConflict'),rr=get('rotationRoleFor');
const M=get('MIGRATIONS').find(m=>m.id==='azelaic_acid_20_v1');
const az=M.apply({...get('EMPTY_PROFILE'),products:[]}).products[0];
const vitc=P(40,'Vitamin C Serum (15% L-ascorbic acid + vitamin E + ferulic)','am','twice-weekly',{brandName:"Trader Joe's Vitamin C Serum"});
const nia=P(37,'Niacinamide 10% + Zinc 1%','am','daily',{brandName:'The Ordinary'});
const saWash=P(35,'Gentle Exfoliating SA Cleanser','am','daily',{brandName:'Cetaphil'});
const tret=P(4,'Topical Retinoid Cream 0.05%','pm','three-weekly',{brandName:'Ret-Avit (Tretinoin 0.05% w/w)'});

console.log('what it is');
t('a treatment step of its own: not an exfoliant, no rotation role, sits before the moisturizer',()=>{
  assert.strictEqual(type(az),'serum');assert.deepStrictEqual(groups(az),['azelaic']);assert.ok(!rr(az),'joined a rotation pool');
  assert.ok(get('CATEGORY_STEP_ORDER').serum<get('CATEGORY_STEP_ORDER').moisturizer);
});
t('clashes with low-pH vitamin C and a retinoid; fine with niacinamide and an acid wash',()=>{
  assert.ok(gc(cg(az),cg(vitc)));assert.ok(gc(cg(az),cg(tret)));
  assert.ok(!gc(cg(az),cg(nia)));assert.ok(!gc(cg(az),cg(saWash)));
});
t('the gentle vitamin C derivative does not clash with it',()=>{
  const lo=P(41,'Vitamin C Derivative Serum (ethyl ascorbic acid)','am','daily',{brandName:'Light On Serum (Beauty of Joseon)'});assert.ok(!gc(cg(az),cg(lo)));
});
t('its review: judged on the 20% active, from the box',()=>{
  const r=get('getProductRank')(az);assert.strictEqual(r.id,46);assert.strictEqual(get('inciStatusOf')(r),'active');assert.ok(/20%/.test(r.inci.source));
});

console.log('the migration');
t('adds it once, mornings, every other day, from Nov 27',()=>{
  assert.strictEqual(az.session,'am');assert.strictEqual(az.frequency,'three-weekly');assert.strictEqual(az.activeFrom,'2026-11-27');assert.ok(az.scheduled);
  const once=M.apply({...get('EMPTY_PROFILE'),products:[az]});assert.strictEqual(once.products.length,1);
});
t('not re-added if he removed it; a taken id gets a new one; malformed lists are fine',()=>{
  const gone={...get('EMPTY_PROFILE'),products:[],removedProducts:[az]};assert.strictEqual(M.apply(gone),gone);
  const other={id:'azelaic-acid-20-v1',genericName:'Something else',brandName:'x'};
  const r=M.apply({...get('EMPTY_PROFILE'),products:[other]});assert.ok(r.products[1].id!==other.id);
  const r2=M.apply({...get('EMPTY_PROFILE'),products:[null,{}],removedProducts:[null]});assert.ok(r2.products.some(p=>p&&/azelaic/i.test(p.genericName)));
});

console.log('his real routine, 28 days from Nov 26');
const repPath='/home/claude/data2/report.txt';
const real=fs.existsSync(repPath)?get('applyMigrations')(JSON.parse(fs.readFileSync(repPath,'utf8')).profile):seedProfile(get);
const pl=plan(get,real,28);
const am=d=>pl[d+':am']||[],pm=d=>pl[d+':pm']||[];
const days=[...new Set(Object.keys(pl).map(k=>k.split(':')[0]))].sort();
const azDays=days.filter(d=>am(d).some(p=>groups(p).includes('azelaic')));
t('runs about every other morning that it can (2–4 a week)',()=>{assert.ok(azDays.length>=8&&azDays.length<=16,`${azDays.length} in 28 days`);});
t('never two mornings in a row while starting out',()=>azDays.forEach(d=>assert.ok(!azDays.includes(add(d,1)),d)));
t('never before Nov 27, never in the evening',()=>{assert.ok(azDays.every(d=>d>='2026-11-27'));days.forEach(d=>assert.ok(!pm(d).some(p=>groups(p).includes('azelaic')),d));});
t('never on a vitamin C morning',()=>azDays.forEach(d=>assert.ok(!am(d).some(p=>groups(p).includes('vitamin-c')),d)));
t('never the morning after a leave-on acid night',()=>azDays.forEach(d=>assert.ok(!pm(add(d,-1)).some(p=>groups(p).includes('acid-exfoliant')&&!get('isRinseOffProduct')(p)),d+' after '+pm(add(d,-1)).map(p=>p.genericName).join(', '))));
t('does run after retinoid nights (azelaic AM + tretinoin PM)',()=>assert.ok(azDays.some(d=>pm(add(d,-1)).some(p=>type(p)==='retinoid'))));
t('always before the moisturizer and the sunscreen',()=>azDays.forEach(d=>{const l=am(d),i=l.findIndex(p=>groups(p).includes('azelaic'));
  assert.ok(l.slice(i+1).some(p=>type(p)==='moisturizer')&&l.slice(0,i).every(p=>!['moisturizer','spf'].includes(type(p))),d+': '+l.map(p=>p.genericName).join(' > '));}));
t('the morning treatment slot is shared: niacinamide, azelaic or vitamin C nearly every morning, niacinamide still ≥ 2 a week',()=>{
  const tr=days.filter(d=>am(d).some(p=>groups(p).some(g=>['niacinamide','azelaic','vitamin-c'].includes(g)))).length;assert.ok(tr>=days.length-2,`${tr}/${days.length}`);
  const n=days.filter(d=>am(d).some(p=>groups(p).includes('niacinamide'))).length;assert.ok(n>=8,`niacinamide ${n}/${days.length}`);});
t('a skin break keeps it out',()=>{
  const d=azDays[0];const withBreak={...real,procedures:[...(real.procedures||[]),{date:d,type:'irritation'}]};
  const p2=plan(get,withBreak,28);assert.ok(!(p2[d+':am']||[]).some(p=>groups(p).includes('azelaic')));
});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
