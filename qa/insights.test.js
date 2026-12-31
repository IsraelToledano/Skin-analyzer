// The Insights tab (2026-12-30): each insight is worked out from his own logs.
const assert=require('assert');const {load}=require('./sim');const get=load([2026,11,30]);const add=get('addDaysStr'),T='2026-12-30';
let pass=0,fail=0;const t=(n,f)=>{try{f();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const P=(id,genericName,brandName,session,more)=>({id,genericName,brandName,session,scheduled:true,frequency:'daily',stepOrder:10,isOneOff:false,nextDate:T,notes:'',...more});
const wash=P(1,'gentle cleanser','Anua','both'),spf=P(2,'Sunscreen SPF 50+','Sun Serum','am',{stepOrder:90}),bha=P(3,'2% BHA liquid exfoliant',"Paula's Choice",'pm',{scheduled:false}),vc=P(4,'vitamin C serum','Vit C','am',{scheduled:false}),lip=P(5,'overnight lip mask','Lip','pm'),ceta=P(6,'SA cleanser','Cetaphil','am',{scheduled:false});
const products=[wash,spf,bha,vc,lip,ceta];const L=(n,session,productId,o={done:true})=>({date:add(T,-n),session,productId,...o});
const days=n=>Array.from({length:n},(_,i)=>i+1);const run=o=>get('insightsOf')({products,logs:[],pins:[],procedures:[],...o},T);const by=(r,id)=>r.items.find(x=>x.id===id);
const am=days(20).map(n=>L(n,'am',1));
t('too little logged: no insights; empty and missing data are safe',()=>{assert.deepStrictEqual(run({logs:am.slice(0,3)}).items,[]);assert.deepStrictEqual(get('insightsOf')({},T).items,[]);assert.deepStrictEqual(get('insightsOf')(null,T).items,[]);});
t('sunscreen: the count, and advice only when it is often unticked; today and older days are left out',()=>{
  const low=by(run({logs:[...am,...days(5).map(n=>L(n,'am',2)),L(0,'am',2),L(40,'am',2)]}),'spf').body;assert.ok(/5 מתוך 20/.test(low)&&/אם לא מרחת/.test(low),low);
  const ok=by(run({logs:[...am,...days(19).map(n=>L(n,'am',2))]}),'spf').body;assert.ok(/19 מתוך 20/.test(ok)&&!/אם לא מרחת/.test(ok),ok);});
t('an acid with vitamin C in one morning is named by date',()=>{assert.ok(/29\.12/.test(by(run({logs:[...am,L(1,'am',3),L(1,'am',4)]}),'acid-vitc').body));assert.ok(!by(run({logs:[...am,L(1,'am',3),L(2,'am',4)]}),'acid-vitc'));});
t('a product he adds three times is raised; twice, or added and not used, is not',()=>{const pins=n=>days(n).map(i=>({date:add(T,-i),session:'am',productId:6,bumps:[]}));const used=n=>[...am,...days(n).map(i=>L(i,'am',6))];
  assert.ok(/3 פעמים/.test(by(run({logs:used(3),pins:pins(3)}),'added-6').body));assert.ok(!by(run({logs:used(2),pins:pins(2)}),'added-6'));assert.ok(!by(run({logs:used(2),pins:pins(4)}),'added-6'));});
t('a step he keeps skipping is raised, not one out of the routine',()=>{const sk=id=>days(4).map(n=>L(n,'pm',id,{skipped:true,done:false}));assert.ok(/4 דילוגים מול 0/.test(by(run({logs:[...am,...sk(5)]}),'skipped-5').body));assert.ok(!by(run({logs:[...am,...sk(6)]}),'skipped-6'));});
t('the load: a calmer month ahead is said as such',()=>{const r=run({logs:[...am,...days(9).map(n=>L(n*2,'pm',3))]});assert.ok(/לעומת 9/.test(by(r,'load-down').body));assert.ok(!by(r,'load-up'));});
t('skin check-ins in order; the evening before an irritated one is named without claiming a cause',()=>{const skinCheckins=[{date:add(T,-2),answer:'good'},{date:add(T,-9),answer:'irritated'}];const b=by(run({logs:[...am,L(10,'pm',3)],skinCheckins}),'skin').body;assert.ok(b.startsWith('21.12 מגורה · 28.12 טוב'),b);assert.ok(/Paula's/.test(b)&&/לא מוכיחה/.test(b));});
t('the profile is not touched',()=>{const p={products,logs:am,pins:[],procedures:[]};const j=JSON.stringify(p);get('insightsOf')(p,T);assert.strictEqual(JSON.stringify(p),j);});
t('acting on an insight: ask is recorded with its words, dismiss hides, both lapse after 28 days',()=>{const D=get('decideInsight'),O=get('insightDecisionOf');const x={id:'load-up',title:'t',body:'\u2068b\u2069',act:{kind:'ask',label:'l'}};
  const p1={products,...D({products},x,'ask',T)};assert.deepStrictEqual(p1.insightDecisions['load-up'],{decision:'ask',at:T,title:'t',body:'b',label:'l'});assert.strictEqual(p1.products,products);
  assert.ok(O(p1,'load-up',add(T,27))&&!O(p1,'load-up',add(T,28)));assert.deepStrictEqual(D(p1,x,null,T).insightDecisions,{});assert.strictEqual(O(null,'x',T),null);});
t('taking a product out from an insight: unscheduled, and undo puts back exactly what was',()=>{const D=get('decideInsight');const lip2={...lip,fixedDays:[{weekday:3,session:'pm'}]};const p0={products:[wash,lip2]};const x={id:'skipped-5',title:'t',body:'b',act:{kind:'unschedule',label:'l',productId:5}};
  const p1={...p0,...D(p0,x,'done',T)};assert.strictEqual(p1.products[1].scheduled,false);assert.deepStrictEqual(p1.products[1].fixedDays,[]);assert.strictEqual(p1.products[0],wash);
  const p2={...p1,...D(p1,{id:'skipped-5'},null,T)};assert.deepStrictEqual(p2.products[1],lip2);assert.deepStrictEqual(p2.insightDecisions,{});
  assert.deepStrictEqual(D({products:[]},x,'done',T),{insightDecisions:{}});});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
