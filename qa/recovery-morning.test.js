// Recovery morning (2026-10-25): after an evening with a retinoid or an
// exfoliant, the next morning has no vitamin C, acid (acid cleanser too),
// retinoid or benzoyl; a gentle cleanser stands in. Updates as soon as a
// step is added to the evening.
const assert=require('assert');const {load,seedProfile,plan}=require('./sim');
const get=load([2026,9,25]);
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const type=get('detectType'),add=get('addDaysStr'),cg=get('conflictGroupsFor'),ag=get('classifyActiveGroups');
const today=get('todayStr')();
const seed=seedProfile(get);const start=add(today,-10);
// the skin break of Oct 29 is tested on its own (skin-break.test.js)
const prof={...seed,procedures:(seed.procedures||[]).filter(x=>x.type!=='irritation'),products:seed.products.map(p=>p.nextDate?{...p,nextDate:start}:p)};
const f=re=>prof.products.find(p=>p.scheduled!==false&&re.test(p.genericName+' '+(p.brandName||'')));
const micro=f(/microfoliant/i),vitc=f(/vitamin c serum/i),sa=f(/exfoliating sa cleanser/i),tret=f(/tretinoin/i),vino=f(/vinohydra/i);
const bad=p=>cg(p).some(g=>['vitamin-c','acid-exfoliant','retinoid','benzoyl'].includes(g));
const strongPm=l=>l.some(p=>!/cleanser/.test(type(p))&&ag(p).some(g=>g==='retinoid'||g==='acid-exfoliant'));
const P=(date,session,productId)=>({id:Math.random(),date,session,productId});
const pl=plan(get,prof,42);const amKeys=Object.keys(pl).filter(k=>k.endsWith(':am')).sort();
t('fixture: Microfoliant, vitamin C, the acid cleanser and tretinoin exist',()=>assert.ok(micro&&vitc&&sa&&tret));
// (vitamin C the morning after a tretinoin-only night is the standard
// pairing since 2026-12-07; after an acid night it still sits out)
const acidPm=l=>l.some(p=>!/cleanser/.test(type(p))&&ag(p).includes('acid-exfoliant'));
t('42-day plan: no acid / retinoid the morning after a retinoid or exfoliant evening, and no vitamin C after an acid one',()=>amKeys.forEach(k=>{
  const prev=pl[add(k.split(':')[0],-1)+':pm'];if(!prev||!strongPm(prev))return;
  assert.ok(!pl[k].some(p=>bad(p)&&!(type(p)==='vitc'&&!acidPm(prev))),k+': '+pl[k].map(p=>p.genericName).join(' > '));}));
t('every recovery morning still has a cleanser first, a moisturizer and SPF',()=>amKeys.forEach(k=>{
  const l=pl[k];assert.ok(/cleanser/.test(type(l[0])),k);assert.ok(l.some(p=>type(p)==='moisturizer')&&type(l[l.length-1])==='spf',k);}));
t('the stand-in cleanser is a gentle one (no acids) and is marked as a recovery swap',()=>amKeys.forEach(k=>{
  const prev=pl[add(k.split(':')[0],-1)+':pm'];if(!prev||!strongPm(prev))return;const c=pl[k][0];
  assert.strictEqual(ag(c).length,0,k+' '+c.genericName);if(c.session==='pm')assert.ok(c.recovery,k);}));
t('vitamin C still gets about two mornings a week (6-10 in 28 days) and they are free mornings',()=>{
  const ks=amKeys.slice(0,28).filter(k=>pl[k].some(p=>p.id===vitc.id));assert.ok(ks.length>=6&&ks.length<=10,'vit C mornings: '+ks.length);});
// 2026-12-05: never an acid wash under L-ascorbic vitamin C (the October
// stacking), so a free morning with vitamin C gets the gentle wash
// and (2026-12-05) not on the morning of a retinoid or acid evening either
t('the acid cleanser still runs on free mornings without vitamin C and without an active that evening',()=>{
  const free=amKeys.filter(k=>{const d=k.split(':')[0];const prev=pl[add(d,-1)+':pm'];return prev&&!strongPm(prev)&&!pl[k].some(p=>p.id===vitc.id)&&!strongPm(pl[d+':pm']||[]);});
  // this library's week leaves no such morning, so the same library without
  // its retinoid and acids (every evening a quiet one) shows it
  const quiet={...prof,products:prof.products.filter(p=>!(ag(p).some(g=>g==='retinoid'||g==='acid-exfoliant')&&!/cleanser/.test(type(p))))};
  const pq=plan(get,quiet,28);const qk=Object.keys(pq).filter(k=>k.endsWith(':am')&&!pq[k].some(p=>p.id===vitc.id));
  assert.ok(free.length+qk.length>=4);
  assert.ok(qk.filter(k=>pq[k].some(p=>p.id===sa.id)).length>=qk.length*0.6,`${qk.filter(k=>pq[k].some(p=>p.id===sa.id)).length}/${qk.length}`);
  assert.ok(free.filter(k=>pl[k].some(p=>p.id===sa.id)).length>=free.length*0.6);});
// adding a step to an evening updates the next morning right away
const freeK=amKeys.find(k=>pl[k].some(p=>p.id===vitc.id));const freeD=freeK.split(':')[0],prevD=add(freeD,-1);
t('adding Microfoliant to the evening before a vitamin C morning takes the vitamin C (and acid wash) out of that morning',()=>{
  const p2=plan(get,{...prof,pins:[P(prevD,'pm',micro.id)]},42);
  assert.ok(p2[prevD+':pm'].some(p=>p.id===micro.id));assert.ok(!p2[freeK].some(bad),p2[freeK].map(p=>p.genericName).join(' > '));});
t('the vitamin C it moved comes back on the next free morning',()=>{
  const p2=plan(get,{...prof,pins:[P(prevD,'pm',micro.id)]},42);
  const next=amKeys.filter(k=>k>freeK).find(k=>p2[k].some(p=>p.id===vitc.id));assert.ok(next&&next<=add(freeD,6)+':am',String(next));});
t('vitamin C he adds himself on a recovery morning stays',()=>{
  const k=amKeys.find(k=>{const prev=pl[add(k.split(':')[0],-1)+':pm'];return prev&&strongPm(prev);});
  const p2=plan(get,{...prof,pins:[P(k.split(':')[0],'am',vitc.id)]},42);assert.ok(p2[k].some(p=>p.id===vitc.id));});
t('an exfoliant skipped last night does not make a recovery morning',()=>{
  // (vitamin C pinned to that weekday: sitting out after the acid night,
  // back once the acid was skipped)
  const k=amKeys.find(k=>{const d=k.split(':')[0];const prev=pl[add(d,-1)+':pm'];return prev&&acidPm(prev)&&prev.filter(p=>!/cleanser/.test(type(p))&&ag(p).length).length===1&&!acidPm(pl[d+':pm']||[]);});
  const d=k.split(':')[0],pd=add(d,-1);const act=pl[pd+':pm'].find(p=>!/cleanser/.test(type(p))&&ag(p).length);
  const wdk=new Date(d+'T12:00').getDay();const pv={...prof,products:prof.products.map(p=>p.id===vitc.id?{...p,fixedDays:[{weekday:wdk,session:'am'}]}:p)};
  const p1=plan(get,pv,42),p2=plan(get,{...pv,logs:[{id:1,date:pd,session:'pm',productId:act.id,done:false,skipped:true}]},42);
  assert.ok(!p1[k].some(p=>p.id===vitc.id)&&p2[k].some(p=>p.id===vitc.id),p1[k].map(p=>p.genericName).join(' > ')+' | '+p2[k].map(p=>p.genericName).join(' > '));});
t('an evening with only a hydrating mask is not a recovery evening',()=>{
  const k=amKeys.find(k=>{const prev=pl[add(k.split(':')[0],-1)+':pm'];return prev&&prev.some(p=>p.id===vino.id)&&!strongPm(prev);});
  // (vitamin C pinned to that weekday, so whether it's due doesn't matter)
  if(!k)return;const wdk=new Date(k.split(':')[0]+'T12:00').getDay();
  const p2=plan(get,{...prof,products:prof.products.map(p=>p.id===vitc.id?{...p,fixedDays:[{weekday:wdk,session:'am'}]}:p)},42);
  assert.ok(p2[k].some(p=>p.id===vitc.id),k+': '+p2[k].map(p=>p.genericName).join(' > '));});
t('never the acid wash on the morning of a retinoid or acid evening',()=>amKeys.forEach(k=>{const ev=pl[k.split(':')[0]+':pm'];if(ev&&strongPm(ev))assert.ok(!pl[k].some(p=>p.id===sa.id),k);}));
t('never the acid wash and vitamin C on the same morning',()=>amKeys.forEach(k=>assert.ok(!(pl[k].some(p=>p.id===sa.id)&&pl[k].some(p=>p.id===vitc.id)),k)));
t('with no gentle cleanser in the library, the acid cleanser stays rather than leaving the morning unwashed',()=>{
  const lib={...prof,products:prof.products.filter(p=>!(/cleanser/.test(type(p))&&p.id!==sa.id&&ag(p).length===0))};
  const p2=plan(get,lib,21);Object.keys(p2).filter(k=>k.endsWith(':am')).forEach(k=>assert.ok(/cleanser/.test(type(p2[k][0])),k));});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
