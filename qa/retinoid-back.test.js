// The first retinoid evening after a peel says to check the skin (2027-01-02).
const assert=require('assert');const {load,seedProfile,plan}=require('./sim');const get=load([2027,0,2]);
let n=0;const t=(m,f)=>{f();n++;console.log('  ok   ',m)};
const prof=seedProfile(get),pl=plan(get,prof,112),pm=d=>pl[d+':pm'],H=get('retinoidBackHeadsUp'),add=get('addDaysStr'),T='2027-01-02';
const ds=[...new Set(Object.keys(pl).map(k=>k.slice(0,10)))].sort(),peels=ds.filter(d=>pm(d).some(get('isPeelProduct'))),ret=d=>pm(d).find(p=>get('detectType')(p)==='retinoid');
t('16 weeks: exactly one evening after each peel, the first retinoid one',()=>{const on=ds.filter(d=>H(pm,d,T,[]));assert(peels.length>=3);assert.deepStrictEqual(on,peels.map(p=>ds.find(d=>d>p&&ret(d))).filter(Boolean));assert.strictEqual(on[0],'2027-01-26')});
const d='2027-01-26',r=ret(d),peel=pm('2027-01-23').find(get('isPeelProduct')),log=(date,p,o)=>({date,session:'pm',productId:p.id,...o});
t('done or skipped tonight: gone; a skipped peel: none; a done peel: shown',()=>{assert.strictEqual(H(pm,d,T,[log(d,r,{done:true})]),null);assert.strictEqual(H(pm,d,T,[log(d,r,{skipped:true})]),null);assert.strictEqual(H(pm,d,T,[log('2027-01-23',peel,{skipped:true})]),null);assert(H(pm,d,T,[log('2027-01-23',peel,{done:true})]))});
t('he waited on Tuesday: Thursday asks again',()=>{assert.strictEqual(H(pm,'2027-01-28',T,[]),null);assert(H(pm,'2027-01-28',T,[log(d,r,{skipped:true})]))});
t('past days and junk: none',()=>{assert.strictEqual(H(pm,d,'2027-01-27',[]),null);assert.strictEqual(H(()=>null,d,T,null),null);assert.strictEqual(H(pm,'',T,[]),null);assert.strictEqual(H(()=>[null],d,T,[null]),null)});
console.log(`\n${n} passed`);
