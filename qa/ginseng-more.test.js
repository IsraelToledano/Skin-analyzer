// 2027-01-02, Israel: finish the Ginseng essence — Fridays too, and now and then
// on tretinoin and acid evenings.  node qa/ginseng-more.test.js [report.txt]
const assert=require('assert');const fs=require('fs');const {load,seedProfile,plan}=require('./sim');const get=load([2027,0,2]);
let n=0;const t=(m,f)=>{f();n++;console.log('  ok   ',m)};
const M=get('MIGRATIONS').find(m=>m.id==='ginseng_more_v1'),hay=p=>`${p.genericName} ${p.brandName||''}`,G=p=>/ginseng essence/i.test(hay(p)),DT=get('detectType'),add=get('addDaysStr');
const TUE=[{weekday:2,session:'am'}];
const run=(label,prof)=>{console.log(label);const pl=plan(get,prof,112),ks=Object.keys(pl).sort();
  const without={...prof,products:prof.products.map(p=>G(p)?{...p,session:'am',fixedDays:TUE}:p)},was=plan(get,without,112);
  const jan=s=>ks.filter(k=>k<'2027-01-31'&&k.endsWith(s)&&pl[k].some(G)).map(k=>k.slice(0,10));
  t('January: every Tuesday and Friday morning; the evenings of Jan 6, 17 and 27',()=>{assert.deepStrictEqual(jan('am'),['2027-01-05','2027-01-08','2027-01-12','2027-01-15','2027-01-19','2027-01-22','2027-01-26','2027-01-29']);assert.deepStrictEqual(jan('pm'),['2027-01-06','2027-01-17','2027-01-27'])});
  // (the seed has no evening toner, so after clay another layer may stand in for it)
  t('16 weeks: nothing else moves or drops out',()=>ks.forEach(k=>label==='the seed'&&pl[k].some(get('isClayMaskStep'))?null:assert.deepStrictEqual(pl[k].filter(p=>!G(p)).map(p=>p.id),(was[k]||[]).filter(p=>!G(p)).map(p=>p.id),k)));
  t('16 weeks: once a session, never beside 10% niacinamide or another essence, no evening next to a Ginseng or niacinamide morning, within the step cap',()=>ks.forEach(k=>{const l=pl[k];if(!l.some(G))return;const d=k.slice(0,10);const nia=p=>/niacinamide 10%/i.test(hay(p));
    assert.strictEqual(l.filter(G).length,1,k);assert(!l.some(p=>nia(p)||/snail|marine/i.test(hay(p))),k);assert(l.filter(get('countsTowardCap')).length<=get('SESSION_CAP'),k);
    if(k.endsWith('pm'))[d,add(d,1)].forEach(x=>assert(!(pl[x+':am']||[]).some(p=>nia(p)||G(p)),`${k} / ${x}`))}));
  t('16 weeks: after vitamin C; before the retinoid, straight after the wash; after the acid, before the gel; no peel or mask evening',()=>ks.forEach(k=>{const l=pl[k],i=l.findIndex(G);if(i<0)return;const at=f=>l.findIndex(f);
    const c=at(p=>DT(p)==='vitc');if(c>=0)assert(c<i,k);if(!k.endsWith('pm'))return;const r=at(p=>DT(p)==='retinoid'),a=at(get('isLeaveOnAcid'));
    assert(r>=0||a>=0,k);if(r>=0){assert.strictEqual(r,i+1,k);assert.strictEqual(DT(l[i-1]),'cleanser',k)}if(a>=0)assert.strictEqual(a,i-1,k);assert.strictEqual(DT(l[i+1+(r>=0?1:0)]),'moisturizer',k);assert(!l.some(p=>get('isPeelProduct')(p)||get('isClayMaskStep')(p)),k)}));
  t('the how-to says where it goes on each kind of evening',()=>assert(/tretinoin goes on completely dry skin/.test(prof.products.find(G).howTo)&&/then the next step/.test(prof.products.find(p=>/skin perfecting/i.test(p.genericName)).howTo)&&/acid has dried/.test(prof.products.find(G).howTo)));
  t('run again: nothing changes; his own days and his own how-to stay',()=>{assert.strictEqual(M.apply(prof),prof);const own={...prof,products:prof.products.map(p=>G(p)?{...p,fixedDays:[{weekday:1,session:'am'}]}:p)};assert.strictEqual(M.apply(own),own);
    const mine=M.apply({...prof,products:prof.products.map(p=>G(p)?{...p,fixedDays:TUE,howTo:'mine'}:p)}).products.find(G);assert.strictEqual(mine.howTo,'mine');assert.strictEqual(mine.fixedDays.length,5)});
};
run('the seed',seedProfile(get));
t('empty, plan-less and malformed profiles are left alone',()=>[{},{products:[null],procedures:[null]},{products:[],procedures:[]}].forEach(e=>assert.strictEqual(M.apply(e),e)));
t('any other essence still goes after the retinoid',()=>{const o=get('sortForDay')([{id:1,genericName:'Gentle Gel Cleanser'},{id:2,genericName:'Snail Mucin Essence'},{id:3,genericName:'Tretinoin 0.05%'}],{},'2027-01-03','pm').map(p=>p.id);assert.deepStrictEqual(o,[1,3,2])});
if(process.argv[2])run('his report',get('applyMigrations')(JSON.parse(fs.readFileSync(process.argv[2],'utf8')).profile));
console.log(`\n${n} passed`);
