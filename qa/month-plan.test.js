// The monthly plan (2026-12-24) and what its independent review found.
const assert=require('assert');const {load,seedProfile,plan}=require('./sim');
const get=load([2026,11,24]);const prof=seedProfile(get);const pl=plan(get,prof,35);
const names=k=>(pl[k]||[]).map(p=>`${p.genericName} ${p.brandName||''}`.toLowerCase()).join(' | ');
const has=(k,re)=>re.test(names(k));const add=get('addDaysStr');const FROM='2026-12-27';
const day=(w,d)=>add(FROM,w*7+d);let n=0,bad=0;const t=(label,f)=>{try{f();n++;console.log('  ok  ',label)}catch(e){bad++;console.log('  FAIL',label,e.message)}};
const strong=/tretinoin|retinol b3|paula|glycolic|some by mi|clarifying|one step|peeling solution|gel peel/;
t('never six active evenings running',()=>{let run=0;for(let i=0;i<28;i++){run=has(`${add(FROM,i)}:pm`,strong)?run+1:0;assert(run<6,add(FROM,i))}});
t('vitamin C: at least 9 mornings in the four weeks, never before an AHA or peel evening',()=>{let c=0;for(let i=0;i<28;i++){const d=add(FROM,i);if(has(`${d}:am`,/vitamin c serum/)){c++;assert(!has(`${d}:pm`,/glycolic|some by mi|clarifying|one step|peeling|gel peel/),d)}}assert(c>=9,'got '+c)});
t('never vitamin C with azelaic, or either on a peel morning and the two after',()=>{for(let i=0;i<28;i++){const d=add(FROM,i),k=`${d}:am`;assert(!(has(k,/vitamin c serum/)&&has(k,/azelaic/)),d);if(has(`${d}:pm`,/one step/))[0,1,2].forEach(o=>assert(!has(`${add(d,o)}:am`,/vitamin c serum|azelaic/),add(d,o)))}});
t('no acid wash under the azelaic in the peel week or after the powder',()=>{[day(1,2),day(2,2),day(2,4)].forEach(d=>assert(!has(`${d}:am`,/cetaphil|vinopure purifying/),d))});
t('week 4 restarts gently: no azelaic Tuesday, no BHA Wednesday',()=>{assert(!has(`${day(3,2)}:am`,/azelaic/));assert(!has(`${day(3,3)}:pm`,/paula/))});
t('a day he set himself stays',()=>{const own=get('applyMigrations')({...prof,migrations:prof.migrations.filter(m=>m!=='month_plan_v1'),products:prof.products.map(p=>/trader joe/i.test(p.brandName)&&/vitamin c serum/i.test(p.genericName)?{...p,fixedDays:[{weekday:0,session:'am'}]}:p)});
  assert.deepStrictEqual(own.products.find(p=>/trader joe/i.test(p.brandName)&&/vitamin c serum/i.test(p.genericName)).fixedDays,[{weekday:0,session:'am'}])});
console.log(`\n${n} passed, ${bad} failed`);process.exit(bad?1:0);
