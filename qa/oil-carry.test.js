// 2027-01-02, Israel: "I skipped the oil cleanser yesterday, I'd expect it to
// move to today."  node qa/oil-carry.test.js [report.txt]
const assert=require('assert');const fs=require('fs');const {load,seedProfile,plan}=require('./sim');
let n=0;const t=(m,f)=>{f();n++;console.log('  ok   ',m)};
const on=(y,m,d)=>load([y,m,d]);const isOil=p=>/cleansing oil/i.test(`${p.genericName} ${p.brandName}`);
const pmOf=(get,prof,ds)=>plan(get,prof,2)[ds+':pm'];
const run=(label,base)=>{console.log(label);const oil=base.products.find(isOil);
  const L=(date,o,id=oil.id)=>({id:Math.random(),date,session:'pm',productId:id,done:false,...o});const P=(logs)=>({...base,logs:[...(base.logs||[]).filter(l=>!(l.productId===oil.id&&l.date>='2027-01-01')),...logs]});
  const sat=on(2027,0,2),T='2027-01-02',has=(g,p,d)=>pmOf(g,p,d).some(isOil);
  t('skipped on Friday: first on Saturday, marked as carried, the gentle wash after it, nothing else changed',()=>{const a=pmOf(sat,P([L('2027-01-01',{skipped:true})]),T),b=pmOf(sat,P([L('2027-01-01',{done:true})]),T);assert(isOil(a[0])&&a[0].carried);assert.strictEqual(sat('detectType')(a[1]),'cleanser');assert(!sat('isAcidWash')(a[1]));assert.deepStrictEqual(a.slice(1).map(p=>p.id),b.map(p=>p.id))});
  t('done, or just not ticked: it does not come back',()=>{assert(!has(sat,P([L('2027-01-01',{done:true})]),T));assert(!has(sat,P([]),T))});
  t('ticked or skipped on Saturday: it stays in place that evening',()=>{for(const o of [{done:true},{skipped:true}])assert(has(sat,P([L('2027-01-01',{skipped:true}),L(T,o)]),T))});
  t('skipped again on Saturday: it does not chase him to Sunday; next Friday as usual',()=>{const s=on(2027,0,3),p=P([L('2027-01-01',{skipped:true}),L(T,{skipped:true})]);assert(!has(s,p,'2027-01-03'));assert(plan(s,p,8)['2027-01-08:pm'].some(isOil))});
  t('every Friday of 16 weeks: it carries only onto an evening with no retinoid, acid or peel, at most one evening, and moves nothing',()=>{const all=plan(sat,P([]),112);let yes=0,no=0;Object.keys(all).filter(k=>k.endsWith('pm')&&all[k].some(isOil)).forEach(k=>{const d=k.slice(0,10),x=new Date(d+'T12:00');x.setDate(x.getDate()+1);const g=on(x.getFullYear(),x.getMonth(),x.getDate()),nx=g('todayStr')();
    const a=pmOf(g,P([L(d,{skipped:true})]),nx),rest=a.filter(p=>!isOil(p));const strong=rest.some(p=>g('detectType')(p)==='retinoid'||g('isPeelProduct')(p)||g('classifyActiveGroups')(p).includes('acid-exfoliant'));assert.strictEqual(a.some(isOil),!strong,nx);strong?no++:yes++});console.log(`   carried ${yes}, waited ${no}`);assert(yes&&no)});
  t('not with an acid wash he added, nor within three days of a peel he did',()=>{const sk=L('2027-01-01',{skipped:true}),v=base.products.find(p=>/vinopure purifying gel/i.test(`${p.genericName} ${p.brandName}`)),peel=base.products.find(p=>sat('isPeelProduct')(p));
    assert(!has(sat,{...P([sk]),pins:[...(base.pins||[]),{id:5,date:T,session:'pm',productId:v.id,bumps:['anua-hyaluronic-gel-cleanser-v1']}]},T),'acid wash');
    for(const [d,yes] of [['2026-12-31',false],['2026-12-30',false],['2026-12-28',true]])assert.strictEqual(has(sat,P([sk,L(d,{done:true},peel.id)]),T),yes,d)});
  t('any other skipped step still waits for its day',()=>{const fri=plan(on(2027,0,1),P([]),1)['2027-01-01:pm'].filter(p=>!isOil(p));const a=pmOf(sat,P(fri.map(p=>L('2027-01-01',{skipped:true},p.id))),T);assert(!a.some(p=>p.carried))});
};
run('the seed',seedProfile(on(2027,0,2)));
if(process.argv[2]){const g=on(2027,0,2);run('his report',g('applyMigrations')(JSON.parse(fs.readFileSync(process.argv[2],'utf8')).profile));}
console.log(`\n${n} passed`);
