// A step added (or swapped in) by hand updates the routine it was added to
// AND the routines after it: it counts as that product's use, the next
// same-role rotation night right after it moves on, and the steps it took
// out come back on their next eligible night. Nothing before it changes.
const assert=require('assert');const {load,seedProfile}=require('./sim');const {checkDay}=require('./audit');const {P,T}=require('./fixture');
const get=load([2026,8,20],{plan:'standard'}); // rotation mechanics, written against the standard (summer) week
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const add=get('addDaysStr'),cap=get('SESSION_CAP'),rr=get('rotationRoleFor');
const build=(prods,logs,pins,session,days=30)=>get('buildSessionSchedule')(prods,logs,session,get('computeEpoch')(prods,session),add(T,days-1),cap,pins,[]);
const snap=(prods,logs,pins,days=30)=>{const o={};['am','pm'].forEach(s=>{const sc=build(prods,logs,pins,s,days);for(let i=0;i<days;i++){const d=add(T,i);o[`${d}:${s}`]=(sc[d]||[]).map(e=>e.productId).sort().join(',')}});return o;};
const ids=(sc,d)=>(sc[d]||[]).map(e=>e.productId);

const cl=P(1,'Gel Cleanser','pm','daily'),ess=P(17,'Snail 96 Mucin Power Essence','pm','daily',{brandName:'COSRX'});
const nia=P(2,'Niacinamide 10% + Zinc 1%','pm','daily'),mo=P(5,'water gel moisturizer','pm','daily');
const tretD={...P(4,'Topical Retinoid Cream 0.05%','pm','daily',{brandName:'Ret-Avit (Tretinoin 0.05% w/w)'}),rotationRole:'none'};
const clay=P(23,'Clay Face Mask / Bentonite Clay Mask','pm','weekly',{brandName:'Aztec Secret Indian Healing Clay',scheduled:false,nextDate:''});
const gly=P(30,'Glycolic Acid 7% Toning Solution','pm','weekly',{brandName:'The Ordinary',scheduled:false,nextDate:''});
const pep=P(40,'Peptide Serum','pm','daily',{scheduled:false,nextDate:''});
const ex=(id,name,brand)=>P(id,name,'pm','weekly',{brandName:brand,rotationAnchor:T});
const micro=ex(60,'powder exfoliant','Dermalogica Daily Microfoliant'),sbm=ex(61,'chemical exfoliant toner','Some By Mi AHA.BHA.PHA 30 Days Miracle Toner');
const acids=sc=>d=>ids(sc,d).filter(i=>[30,60,61].includes(i));
// anchor T is a Sunday: exfoliant rotation nights are Sundays and Tuesdays.

console.log('the routines after an added step reflow');
t('YOUR CASE: an acid added the night before an acid night moves that acid to its next slot',()=>{
  const prods=[cl,mo,micro,sbm,gly];
  const base=acids(build(prods,[],[],'pm',15)),after=acids(build(prods,[],[{date:add(T,1),session:'pm',productId:30}],'pm',15));
  assert.ok(base(add(T,2)).length===1,'fixture: Tuesday is an acid night');
  assert.deepStrictEqual(after(add(T,1)),[30]);
  assert.deepStrictEqual(after(add(T,2)),[],'acid still the very next night');
  assert.strictEqual(after(add(T,7)).length,1,'the moved acid night did not come back on the next slot');
});
t('an acid added on an acid night is the only acid that night',()=>{
  const prods=[cl,mo,micro,sbm,gly];
  assert.deepStrictEqual(acids(build(prods,[],[{date:T,session:'pm',productId:30}],'pm',3))(T),[30]);
});
t('a weekly product added early is not repeated on its old day',()=>{
  const wk={...P(50,'Retinol Serum 0.5%','pm','weekly'),rotationRole:'none',nextDate:add(T,3)};
  const sc=build([cl,mo,wk],[],[{date:T,session:'pm',productId:50}],'pm',12);
  assert.ok(ids(sc,T).includes(50));assert.ok(!ids(sc,add(T,3)).includes(50),'still on its old day');
  assert.ok(ids(sc,add(T,7)).includes(50),'next use is not a week after the add');
});
t('a step the add took out comes back the next eligible night',()=>{
  const sc=build([cl,ess,tretD,mo,clay],[],[{date:T,session:'pm',productId:23,bumps:[4]}],'pm',4);
  assert.ok(!ids(sc,T).includes(4));assert.ok(ids(sc,add(T,1)).includes(4),'retinoid did not come back');
});
t('nothing before the add changes, and the other session only from the next morning on',()=>{
  const prof=seedProfile(get);const prods=prof.products;const base=snap(prods,[],[],24);let n=0;
  for(let i=0;i<10;i++){const d=add(T,i);
    for(const s of ['am','pm']){
      const list=get('queueFor')(build(prods,[],[],s,24),prods,get('parseDate')(d));
      prods.filter(p=>!list.some(x=>x.id===p.id)).slice(0,12).forEach(p=>{
        const bumps=get('computeAddStepBumps')(p,'add',null,list,{session:s,ds:d,profile:prof});
        const after=snap(prods,[],[{id:1,date:d,session:s,productId:p.id,bumps}],24);n++;
        // Evenings never depend on mornings; a morning can depend on the
        // evening before it (a product that ran at night sits out the next
        // morning), so an evening add may reflow the mornings after it.
        Object.keys(base).forEach(k=>{const [kd,ks]=k.split(':');
          // (since 2026-12-05 a morning still ahead also reads its own
          // evening — an acid that night takes the vitamin C and the acid wash
          // out of that morning — so an evening add on a later day may change
          // that day's morning; today's morning, already over, holds)
          const mustHold=kd<d||(ks!==s&&(s==='am'||kd<d||kd===d&&d===T));
          // (since 2026-12-30 a leave-on acid added to a morning takes that
          // evening's acid out, so the evenings from that day on may move)
          if(s==='am'&&ks==='pm'&&kd>=d&&get('isAcidEveningStep')(p))return;
          if(mustHold)assert.strictEqual(after[k],base[k],`${p.genericName} on ${d}:${s} changed ${k}`)});
      });
    }}
  assert.ok(n>100,`only ${n} adds simulated`);
});
t('real library: after every add, that night and the week after pass the routine rules, with no same-role rotation step the next night',()=>{
  const prof=seedProfile(get);const prods=prof.products;const problems=[];
  for(let i=0;i<7;i++){const d=add(T,i);
    for(const s of ['am','pm']){
      const list=get('queueFor')(build(prods,[],[],s,20),prods,get('parseDate')(d));
      const fits=p=>{const sess=p.scheduled?p.session:get('suggestSchedule')(p).session;return sess===s||sess==='both';};
      prods.filter(p=>!list.some(x=>x.id===p.id)&&fits(p)).forEach(p=>{
        const bumps=get('computeAddStepBumps')(p,'add',null,list,{session:s,ds:d,profile:prof});
        const pr={...prof,pins:[{id:1,date:d,session:s,productId:p.id,bumps}]};
        const sc=build(prods,[],pr.pins,s,20);
        for(let j=0;j<=7;j++){const dd=add(d,j);
          const day=get('sortForDay')(get('queueFor')(sc,prods,get('parseDate')(dd)),pr,dd,s);
          checkDay(get,`${dd}:${s}`,day,(sev,k,msg)=>{if(sev==='high')problems.push(`${p.genericName}@${d}:${s} → ${dd}: ${msg}`)});
          if(j===0&&!day.some(x=>x.id===p.id))problems.push(`${p.genericName} missing on ${d}`);
          if(j===0)bumps.forEach(b=>{if(day.some(x=>x.id===b))problems.push(`bumped ${b} still on ${d}`)});
          if(j===1&&rr(p)&&day.some(x=>x.id!==p.id&&rr(x)===rr(p)&&!x.pinned))problems.push(`${p.genericName}@${d}: another ${rr(p)} the next night`);
        }
      });
    }}
  if(problems.length){const g={};problems.forEach(x=>{const k=x.replace(/^[^@]*@[^ ]* → [^:]*: /,"").replace(/^[^@]*@\S+: /,"");(g[k]=g[k]||[]).push(x)});console.log(JSON.stringify(Object.entries(g).map(([k,v])=>[k,v.length,v.slice(0,3)]),null,1).slice(0,3000));}assert.deepStrictEqual(problems.slice(0,5),[]);
});
console.log('the routine it was added to');
t('a conflicting step leaves that night (clay mask removes the retinoid)',()=>{
  const sc=build([cl,ess,tretD,mo,clay],[],[{date:T,session:'pm',productId:23}],'pm',2);
  assert.ok(ids(sc,T).includes(23)&&!ids(sc,T).includes(4));
});
t('a same-role step is replaced (second essence)',()=>{
  const ess2=P(18,'Hydrating Serum','pm','daily',{brandName:'The Ordinary Marine Hyaluronics',scheduled:false,nextDate:''});
  const sc=build([cl,ess,mo,ess2],[],[{date:T,session:'pm',productId:18}],'pm',2);
  assert.ok(ids(sc,T).includes(18)&&!ids(sc,T).includes(17));
});
// a vitamin C night, not a retinoid one: since 2026-12-05 a retinoid night
// is lean (wash, retinoid, moisturizer, lip) and never reaches the cap
t('the cap bump recorded on the pin is applied: one in, one out',()=>{
  const vitc=P(6,'Vitamin C Serum 15% L-ascorbic acid','pm','daily',{brandName:"Trader Joe's Vitamin C Serum"});
  const prods=[cl,ess,nia,mo,vitc,pep];
  const list=get('queueFor')(build(prods,[],[],'pm',2),prods,get('parseDate')(T));
  const bumps=get('computeAddStepBumps')(pep,'add',null,list,{session:'pm',ds:T,profile:{logs:[]}});
  assert.ok(bumps.length===1,JSON.stringify({list:list.map(p=>p.id),bumps}));
  const day=ids(build(prods,[],[{date:T,session:'pm',productId:40,bumps}],'pm',2),T);
  assert.ok(day.includes(40)&&!day.includes(bumps[0]),JSON.stringify({list:list.map(p=>p.id),bumps,day}));assert.ok(day.length===list.length,JSON.stringify({list:list.map(p=>p.id),bumps,day}));
});
t('swap: the swapped-out step is off that night',()=>{
  const prods=[cl,ess,nia,mo,pep];const bumps=get('computeAddStepBumps')(pep,'swap',nia,prods,{session:'pm',ds:T,profile:{logs:[]}});
  const day=ids(build(prods,[],[{date:T,session:'pm',productId:40,bumps}],'pm',2),T);
  assert.ok(day.includes(40)&&!day.includes(2));
});
t('removing the pin restores every routine exactly',()=>{
  const prods=[cl,ess,tretD,mo,clay,micro,sbm,gly];
  assert.deepStrictEqual(snap(prods,[],[],10),snap(prods,[],[{date:add(T,12),session:'pm',productId:23}],10));
});
t('a step already marked done is never removed by an add',()=>{
  const prods=[cl,ess,tretD,mo,clay];const logs=[{date:T,session:'pm',productId:4,done:true}];
  assert.deepStrictEqual(get('computeAddStepBumps')(clay,'add',null,[cl,ess,tretD,mo],{session:'pm',ds:T,profile:{logs}}),[]);
  assert.ok(ids(build(prods,logs,[{date:T,session:'pm',productId:23,bumps:[4]}],'pm',2),T).includes(4),'done retinoid removed');
});
t('pinning a step already on the night adds no duplicate',()=>{
  const sc=build([cl,ess,mo],[],[{date:T,session:'pm',productId:17}],'pm',2);
  assert.strictEqual(ids(sc,T).filter(i=>i===17).length,1);assert.ok(sc[T].find(e=>e.productId===17).pinned);
});
console.log('skips');
// (2026-12-07: nothing carries any more — a skipped step waits for its own day)
t('a skipped scheduled step does not move to the next night',()=>{
  const sc=build([cl,ess,mo],[{date:T,session:'pm',productId:17,skipped:true,done:false}],[],'pm',3);
  assert.ok(!Object.values(sc).some(l=>l.some(e=>e.carried)));
});
t('skipping a hand-added (unscheduled) step does not invent a standing step',()=>{
  const sc=build([cl,mo,pep],[{date:T,session:'pm',productId:40,skipped:true,done:false}],[{date:T,session:'pm',productId:40}],'pm',4);
  [1,2,3].forEach(i=>assert.ok(!ids(sc,add(T,i)).includes(40)));
});
console.log('Update routine is gone');
t('its functions and the routineSync field are removed',()=>{
  ['analyzeRoutine','computeRoutineUpdate','scheduleAddedProduct','routineSnapshot','RoutineUpdateBar'].forEach(n=>assert.throws(()=>get(n),n));
  assert.ok(!('routineSync' in get('EMPTY_PROFILE')));
});
t('drop_routine_sync_v1 strips the old baseline, keeps everything else, and is idempotent',()=>{
  const m=get('MIGRATIONS').find(x=>x.id==='drop_routine_sync_v1');assert.ok(m);
  const p={id:1,products:[cl],pins:[{date:T}],routineSync:{on:T,snapshot:{a:[1]}},migrations:[]};
  assert.deepStrictEqual(m.apply(p),{id:1,products:[cl],pins:[{date:T}],migrations:[]});
  const out=get('applyMigrations')(p);assert.ok(!('routineSync' in out));assert.strictEqual(get('applyMigrations')(out),out);
  const q={id:1,products:[]};assert.strictEqual(m.apply(q),q);assert.strictEqual(m.apply(null),null);
});
console.log('malformed input');
t('null logs/pins, unknown products, other-session pins and bad bumps are ignored',()=>{
  const prods=[cl,ess,mo];const base=build(prods,[],[],'pm',3);
  const sc=build(prods,[null],[null,{},{date:T,session:'pm',productId:999},{date:T,session:'am',productId:17,bumps:[1]},{date:T,session:'pm',productId:17,bumps:'x'}],'pm',3);
  assert.deepStrictEqual(sc[add(T,1)],base[add(T,1)]);assert.ok(ids(sc,T).includes(1));
});
console.log('retinoids are one family (2026-11-26)');
{
  const tret={...P(4,'Topical Retinoid Cream 0.05%','pm','three-weekly',{brandName:'Ret-Avit (Tretinoin 0.05% w/w)'}),rotationAnchor:T};
  const ret={...P(2,'Retinol Serum','pm','weekly',{brandName:'La Roche-Posay Retinol B3 Serum'}),rotationAnchor:T};
  const prods=[cl,mo,tret,ret,micro,sbm];
  const retNights=sc=>{const o=[];for(let i=0;i<21;i++){const d=add(T,i);if(ids(sc,d).some(x=>x===2||x===4))o.push(d)}return o;};
  const base=build(prods,[],[],'pm',21);
  const tretNight=retNights(base).find(d=>ids(base,d).includes(4));
  const before=add(tretNight,-1);
  t('YOUR CASE: a retinol added the night before a tretinoin night moves the tretinoin on',()=>{
    assert.ok(!ids(base,before).some(x=>x===2||x===4),'fixture: the night before is not a retinoid night');
    const sc=build(prods,[{date:before,session:'pm',productId:2,done:true}],[{date:before,session:'pm',productId:2,bumps:[]}],'pm',21);
    assert.ok(ids(sc,before).includes(2),'the added retinol is on its night');
    assert.ok(!ids(sc,tretNight).some(x=>x===2||x===4),`a retinoid still runs the very next night (${ids(sc,tretNight)})`);
    assert.ok(ids(sc,add(tretNight,7)).includes(4),'tretinoin did not come back on its next week\'s night');
  });
  t('…and a tretinoin added the night before a retinol night moves the retinol on',()=>{
    const retNight=retNights(base).find(d=>ids(base,d).includes(2));assert.ok(retNight,'fixture: a retinol night');
    const prev=add(retNight,-1);
    if(ids(base,prev).some(x=>x===2||x===4))return; // fixture already has a retinoid there
    const sc=build(prods,[],[{date:prev,session:'pm',productId:4,bumps:[]}],'pm',21);
    assert.ok(!ids(sc,retNight).some(x=>x===2||x===4),`a retinoid still runs the very next night (${ids(sc,retNight)})`);
  });
  t('across three weeks of random retinoid adds, never two retinoid nights in a row after an add',()=>{
    for(let k=0;k<14;k++){const d=add(T,k);if(ids(base,d).some(x=>x===2||x===4))continue;
      [2,4].forEach(pid=>{const sc=build(prods,[],[{date:d,session:'pm',productId:pid,bumps:[]}],'pm',21);
        assert.ok(!ids(sc,add(d,1)).some(x=>x===2||x===4),`adding ${pid} on ${d} leaves a retinoid on ${add(d,1)}`);
        assert.ok(!ids(sc,add(d,-1)).some(x=>x===2||x===4)||ids(base,add(d,-1)).some(x=>x===2||x===4),'a night before the add changed');});}
  });
  t('a non-retinoid add the night before a tretinoin night leaves the tretinoin alone',()=>{
    const sc=build(prods,[],[{date:before,session:'pm',productId:60,bumps:[]}],'pm',21);
    assert.ok(ids(sc,tretNight).includes(4),'tretinoin moved for a non-retinoid add');
  });
}
console.log('his Nov 25 retinol (migration retinol_used_2026_11_25_v1)');
{
  const g=load([2026,10,26]);const fs=require('fs');const path=require('path');
  const M=g('MIGRATIONS').find(m=>m.id==='retinol_used_2026_11_25_v1');
  const tretP={...P(4,'Topical Retinoid Cream 0.05%','pm','three-weekly',{brandName:'Ret-Avit (Tretinoin 0.05% w/w)'})};
  const retP={...P(2,'Retinol Serum','pm','weekly',{brandName:'La Roche-Posay Retinol B3 Serum'})};
  const prof=(extra={})=>({...g('EMPTY_PROFILE'),products:[cl,mo,tretP,retP],logs:[],pins:[],...extra});
  t('records the retinol as a ticked, added step on Nov 25',()=>{
    const r=M.apply(prof());
    assert.deepStrictEqual(r.logs.map(l=>[l.date,l.session,l.productId,l.done]),[['2026-11-25','pm',2,true]]);
    assert.deepStrictEqual(r.pins.map(p=>[p.date,p.session,p.productId]),[['2026-11-25','pm',2]]);
  });
  t('drops a Skip tapped on tonight\'s tretinoin, keeps everything else',()=>{
    const keep={id:7,date:'2026-11-26',session:'pm',productId:1,done:true},skip={id:8,date:'2026-11-26',session:'pm',productId:4,skipped:true};
    const r=M.apply(prof({logs:[keep,skip]}));
    assert.ok(r.logs.includes(keep)&&!r.logs.includes(skip));
  });
  t('a second run changes nothing; already recorded → untouched',()=>{
    const once=M.apply(prof());assert.strictEqual(M.apply(once),once);
  });
  t('no retinol in the library, or malformed data → profile unchanged, no throw',()=>{
    const p0=prof({products:[cl,mo,tretP]});assert.strictEqual(M.apply(p0),p0);
    [{...prof(),logs:null,pins:undefined},{...prof(),logs:[null,{}],pins:[null]},{...prof(),products:[null,retP]}].forEach(x=>{const r=M.apply(x);assert.ok(r&&Array.isArray(r.logs));});
  });
  t('his real data: tonight has no retinoid, and no two retinoid nights in a row for 30 days',()=>{
    const rep=path.join('/home/claude/data2/report.txt');if(!fs.existsSync(rep))return;
    const real=g('applyMigrations')(JSON.parse(fs.readFileSync(rep,'utf8')).profile);
    const prods=real.products,byId=new Map(prods.map(p=>[p.id,p]));
    const sc=g('buildSessionSchedule')(prods,real.logs,'pm',g('computeEpoch')(prods,'pm'),g('addDaysStr')('2026-11-26',30),g('SESSION_CAP'),real.pins,real.procedures);
    const isRet=d=>(sc[d]||[]).some(e=>g('detectType')(byId.get(e.productId))==='retinoid');
    assert.ok(!isRet('2026-11-26'),'tonight still has a retinoid');
    for(let i=0;i<30;i++){const d=g('addDaysStr')('2026-11-25',i);assert.ok(!(isRet(d)&&isRet(g('addDaysStr')(d,1))),`retinoids on ${d} and the night after`);}
  });
}
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
