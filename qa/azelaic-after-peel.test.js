// 2027-01-02, Israel: no azelaic on the Tuesday after the peel.
// node qa/azelaic-after-peel.test.js [report.txt]
const assert=require('assert');const fs=require('fs');const {load,seedProfile,plan}=require('./sim');const get=load([2027,0,2]);
let n=0;const t=(m,f)=>{f();n++;console.log('  ok   ',m)};
const M=get('MIGRATIONS').find(m=>m.id==='azelaic_off_after_peel_v1'),Z=get('isAzelaic'),add=get('addDaysStr');
const TUE={weekday:2,session:'am',everyWeeks:4,weekOffset:0,from:'2026-12-27'};
const run=(label,prof)=>{console.log(label);const pl=plan(get,prof,112),ks=Object.keys(pl).sort();
  const before={...prof,products:prof.products.map(p=>Z(p)?{...p,fixedDays:[TUE,...p.fixedDays]}:p)},was=plan(get,before,112);
  t('January: 7, 14, 17, 21 and 28',()=>assert.deepStrictEqual(ks.filter(k=>k<'2027-01-31'&&pl[k].some(Z)).map(k=>k.slice(0,10)),['2027-01-07','2027-01-14','2027-01-17','2027-01-21','2027-01-28']));
  t('16 weeks: none in the four days after any peel; every other step as it was',()=>ks.forEach(k=>{const d=k.slice(0,10);if(pl[k].some(get('isPeelProduct')))[1,2,3,4].forEach(x=>assert(!(pl[add(d,x)+':am']||[]).some(Z),`${d}+${x}`));
    assert.deepStrictEqual(pl[k].filter(p=>!Z(p)).map(p=>p.id),was[k].filter(p=>!Z(p)).map(p=>p.id),k);if(new Date(d+'T12:00').getDay()!==2)assert.strictEqual(pl[k].some(Z),was[k].some(Z),k)}));
  t('turns our days into the new ones, once; his own days stay',()=>{assert.deepStrictEqual(M.apply(before).products.find(Z).fixedDays,prof.products.find(Z).fixedDays);assert.strictEqual(M.apply(prof),prof);
    const own={...prof,products:prof.products.map(p=>Z(p)?{...p,fixedDays:[{weekday:1,session:'am'}]}:p)};assert.strictEqual(M.apply(own),own)});
};
run('the seed',seedProfile(get));
t('empty and malformed profiles are left alone',()=>[{},{products:[null]},{products:[]}].forEach(e=>assert.strictEqual(M.apply(e),e)));
if(process.argv[2])run('his report',get('applyMigrations')(JSON.parse(fs.readFileSync(process.argv[2],'utf8')).profile));
console.log(`\n${n} passed`);
