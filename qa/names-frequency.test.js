// 2026-12-31: a product shows as maker / name / what it is, and how often it
// runs in plain words that match the real schedule.
const assert=require('assert');const {load,seedProfile,plan}=require('./sim');const get=load([2026,11,31]);
let pass=0,fail=0;const t=(n,f)=>{try{f();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const N=(genericName,brandName)=>{const n=get('productNames')({genericName,brandName});return [n.maker,n.title,n.sub]};
const prof=seedProfile(get);
t('the maker, the name, and what it is on its own line, capitalised',()=>{
  assert.deepStrictEqual(N('water gel moisturizer','Beauty of Joseon Red Bean Water Gel'),['Beauty of Joseon','Red Bean Water Gel','Water Gel Moisturizer']);
  assert.deepStrictEqual(N('Azelaic Acid 20%','Skinoren Cream'),['','Skinoren Cream','Azelaic Acid 20%']);
  assert.deepStrictEqual(N('8 Hyaluronic Acid Moisturizing Gentle Gel Cleanser','Anua'),['Anua','8 Hyaluronic Acid Moisturizing Gentle Gel Cleanser','']);
  assert.deepStrictEqual(N('Topical Retinoid Cream 0.05%','Ret-Avit (Tretinoin 0.05% w/w)'),['','Ret-Avit','Topical Retinoid Cream 0.05%']);
  assert.deepStrictEqual(N('Growth Factor Peptide Serum','GF 15% Solution (The Ordinary)'),['The Ordinary','GF 15% Solution','Growth Factor Peptide Serum']);
  assert.deepStrictEqual(N('Vitamin C Serum (15% L-ascorbic acid)',"Trader Joe's Vitamin C Serum"),["Trader Joe's",'Vitamin C Serum','']);});
t('no brand, a new brand, junk: always a title',()=>{assert.deepStrictEqual(N('gel cleanser',''),['','Gel Cleanser','']);assert.deepStrictEqual(N('night cream','Newbrand'),['Newbrand','Night Cream','']);assert.doesNotThrow(()=>get('productNames')(null));
  prof.products.forEach(p=>{const n=get('productNames')(p);assert.ok(n.title&&!/\(|trip/i.test(n.title),JSON.stringify(n));assert.ok(/^[^a-z]/.test(n.title)&&(!n.sub||/^[^a-z]/.test(n.sub)),JSON.stringify(n));});});
t('no two products share a name on screen',()=>{const seen={};prof.products.forEach(p=>{const k=N(p.genericName,p.brandName).join('|');assert.ok(!seen[k],k);seen[k]=1;});});
const F=(days,frequency='weekly')=>get('frequencyWords')({frequency},days);
t('plain words for every count',()=>{assert.deepStrictEqual([84,36,24,12,6,18,27,9,3,1].map(n=>F(n)),['Daily','3× a week','Twice a week','Once a week','Once every 2 weeks','3× every 2 weeks','9× every 4 weeks','3× every 4 weeks','Once every 4 weeks','Once every 12 weeks']);
  assert.strictEqual(F(1,'8-weekly'),'Once every 8 weeks');assert.strictEqual(F(0,'12-weekly'),'Once every 12 weeks');assert.strictEqual(F(undefined,'daily'),'Daily');assert.strictEqual(get('frequencyWords')({},undefined),'');});
t('every scheduled product says how often, with no weekday in it, and it matches the schedule',()=>{const into={};['am','pm'].forEach(s=>get('daysAheadIn')(prof,s,'2026-12-31',into));const pl=plan(get,prof,85);
  prof.products.filter(p=>p.scheduled).forEach(p=>{const days=new Set(Object.keys(pl).filter(k=>k.slice(0,10)>'2026-12-31'&&pl[k].some(x=>x.id===p.id)).map(k=>k.slice(0,10))).size;const n=(into[String(p.id)]||{size:0}).size;
    assert.ok(Math.abs(n-days)<=2,`${p.genericName}: ${n} vs ${days}`);const w=get('frequencyWords')(p,n);assert.ok(w&&!/sun|mon|tue|wed|thu|fri|sat|am\b|pm\b/i.test(w.replace(/month/i,'')),`${p.genericName}: ${w}`);});});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
