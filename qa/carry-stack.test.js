// Skips and the next night (2026-10-22: two carried groups stacked —
// since 2026-12-07 nothing carries at all). Originally: two skipped groups carried into the same night don't stack (
// skipping the oil cleanse (linked to the Caudalie gel) and the Anua gel on
// one night carried three cleansers into the next night).
const assert=require('assert');const {load,seedProfile}=require('./sim');
const get=load([2026,9,22]);
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const type=get('detectType'),add=get('addDaysStr');
const seed=seedProfile(get);const start='2026-09-01',end='2026-11-30';
const prods=seed.products.map(p=>p.nextDate?{...p,nextDate:start}:p);const byId=new Map(prods.map(p=>[p.id,p]));
const sched=logs=>get('buildSessionSchedule')(prods,logs,'pm',start,end,get('SESSION_CAP'),[],[]);
const ids=(s,d)=>(s[d]||[]).map(e=>e.productId);
const gels=(s,d)=>ids(s,d).filter(id=>type(byId.get(id))==='cleanser');
const L=(date,id)=>({id:Math.random(),date,productId:id,session:'pm',done:false,skipped:true});
const oil=prods.find(p=>type(p)==='cleanser_oil');
const base=sched([]);
// nights where the oil cleanse runs with a gel cleanser outside its own pair
const days=Object.keys(base).filter(d=>d<'2026-11-20'&&ids(base,d).includes(oil.id)&&gels(base,d).some(id=>!(oil.linkGroup&&byId.get(id).linkGroup===oil.linkGroup)));
t('fixture: some nights pair the oil cleanse with a gel from outside its link group',()=>assert.ok(days.length>=2,days.join(' ')));
t('skipping both cleanses: the next night has exactly one gel cleanser',()=>days.forEach(D=>{
  const s=sched(ids(base,D).filter(id=>/cleanser/.test(type(byId.get(id)))).map(id=>L(D,id)));const n=add(D,1);
  assert.strictEqual(gels(s,n).length,1,n+': '+ids(s,n).join(','));}));
// since 2026-12-07 nothing carries but the oil cleanse (2027-01-02, Israel),
// and that one only onto an evening with no retinoid, acid or peel
const cls=id=>get('classifyActiveGroups')(byId.get(id)),strong=(s,d)=>ids(s,d).some(id=>id!==oil.id&&(type(byId.get(id))==='retinoid'||cls(id).includes('acid-exfoliant')||get('isPeelProduct')(byId.get(id))));
t('a skipped cleanse adds nothing to the next nights but the oil, once',()=>days.forEach(D=>{
  const skipped=ids(base,D).filter(id=>/cleanser/.test(type(byId.get(id))));const s=sched(skipped.map(id=>L(D,id)));
  [1,2,3].forEach(k=>{const d=add(D,k);const c=(s[d]||[]).filter(e=>e.carried).map(e=>e.productId);assert.deepStrictEqual(c,k===1&&!strong(s,d)&&!ids(base,d).includes(oil.id)?[oil.id]:[],d);});}));
t('repeated double skips never give a night two gel cleansers',()=>{
  const logs=[];days.forEach(D=>ids(base,D).filter(id=>/cleanser/.test(type(byId.get(id)))).forEach(id=>logs.push(L(D,id))));
  const s=sched(logs);Object.keys(s).forEach(d=>assert.ok(gels(s,d).length<=1,d+': '+ids(s,d).join(',')));});
t('a skipped lip mask and oil cleanse: the next night is the plan as it was, with at most the oil added',()=>{const D=days[0];const lip=prods.find(p=>type(p)==='lip');
  const s=sched([L(D,oil.id),L(D,lip.id)]);const n=add(D,1);assert.deepStrictEqual(ids(s,n).filter(id=>id!==oil.id),ids(base,n).filter(id=>id!==oil.id));});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
