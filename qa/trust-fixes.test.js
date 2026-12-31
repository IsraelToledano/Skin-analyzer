// 2026-12-31 design critique: clashes only when two products really meet,
// tretinoin isn't replaced unnoticed, imports are read before they replace,
// and Edit says the same frequency as the card.
const assert=require('assert');const {load,seedProfile}=require('./sim');
let n=0;const t=(m,f)=>{f();n++;console.log('  ok   ',m)};
const get=load([2026,11,31]);const prof=seedProfile(get),T='2026-12-31';
const find=re=>prof.products.find(p=>re.test(`${p.genericName} ${p.brandName||''}`));
const clashes=get('clashesIn'),b64=s=>Buffer.from(s,'utf8').toString('base64');
const tret=find(/ret-avit/i),bha=find(/paula/i),a313=find(/a313/i),gel=find(/red bean water gel/i);
t('the fixtures exist and tretinoin + BHA is a real conflict',()=>{assert(tret&&bha&&a313&&gel);assert(get('productsConflict')(tret,bha))});
t('different days: no clash',()=>assert.deepStrictEqual(clashes({'2027-01-01':[{productId:tret.id}],'2027-01-02':[{productId:bha.id}]},prof.products,'pm',T),[]));
t('same evening twice: one row, first date, 2 times',()=>{const e=[{productId:tret.id},{productId:bha.id}];const c=clashes({'2027-01-05':e,'2027-01-02':[...e].reverse(),'2026-12-01':e},prof.products,'pm',T);assert.strictEqual(c.length,1);assert.strictEqual(c[0].date,'2027-01-02');assert.strictEqual(c[0].times,2)});
t('empty, missing and unknown entries are survived',()=>{assert.deepStrictEqual(clashes(null,null,'pm',T),[]);assert.deepStrictEqual(clashes({'2027-01-01':null,'2027-01-02':[{productId:'gone'}]},[null,tret],'pm',T),[])});
const real=[];['am','pm'].forEach(s=>get('nextDatesIn')(prof,s,T,150,plan=>real.push(...clashes(plan,prof.products,s,T))));
t(`his real plan, 150 days: ${real.length} clashes`,()=>assert.deepStrictEqual(real.map(c=>[c.p1.genericName,c.p2.genericName,c.date]),[]));
const ctx={session:'pm',ds:T,profile:prof},tonight=[find(/anua.*|gentle gel cleanser/i),tret,gel];
t('adding A313 on a tretinoin night names the tretinoin',()=>assert.strictEqual(get('tretinoinPushedOut')(a313,'add',tonight,ctx).id,tret.id));
t('no tretinoin tonight, or already ticked, or a swap: nothing to ask',()=>{const f=get('tretinoinPushedOut');assert.strictEqual(f(a313,'add',[gel],ctx),null);assert.strictEqual(f(a313,'swap',tonight,ctx),null);assert.strictEqual(f(null,'add',tonight,ctx),null);
  assert.strictEqual(f(a313,'add',tonight,{...ctx,profile:{...prof,logs:[{date:T,session:'pm',productId:tret.id,done:true}]}}),null)});
t('every Bad product carries its reason in the picker',()=>{const bad=prof.products.filter(p=>get('getProductRank')(p).tag==='bad');assert(bad.length);bad.forEach(p=>assert(/^Rated Bad/.test(get('pickerDrawbacks')(p,'swap',[],ctx)[0])))});
const ri=get('readImport');
t('a good copy reads back whole, Hebrew and line breaks included',()=>{const s=b64(JSON.stringify({v:4,profile:{...prof,name:'ישראל'}}));const r=ri('  '+s.replace(/(.{76})/g,'$1\n')+'\n');assert.strictEqual(r.products.length,prof.products.length);assert.strictEqual(r.name,'ישראל')});
t('truncated, empty, foreign or malformed copies are refused',()=>{const s=b64(JSON.stringify({v:4,profile:prof}));for(const x of [s.slice(0,s.length>>1),'','hello!',null,b64('{}'),b64('null'),b64('[]'),b64('{"profile":{}}'),b64('{"products":"x"}'),b64('{"products":[null]}'),b64('{"products":[1]}')])assert.strictEqual(ri(x),null,String(x).slice(0,20))});
t('a summary survives missing and broken logs',()=>{const f=get('profileSummary');assert.deepStrictEqual(f(null),{products:0,ticks:0,last:null,photos:0});assert.deepStrictEqual(f({products:[1],logs:[null,{done:true,date:'2026-12-02'},{done:true,date:'bad'},{date:'2026-12-09'}]}),{products:1,ticks:2,last:'2026-12-02',photos:0})});
const into={};['am','pm'].forEach(s=>get('daysAheadIn')(prof,s,T,into));const days=Object.fromEntries(Object.entries(into).map(([k,v])=>[k,v.size]));
t('Edit says the card\'s frequency for every scheduled product, no doubled choices',()=>prof.products.filter(p=>p.scheduled).forEach(p=>{const o=get('frequencyOptions')(p,days);assert.strictEqual(o.find(x=>x[0]===p.frequency)[1],get('frequencyText')(p,days),p.genericName);assert.strictEqual(new Set(o.map(x=>x[1])).size,o.length)}));
t('unscheduled, or before the count is ready: the plain list',()=>{assert.strictEqual(get('frequencyOptions')({scheduled:false},days).length,10);assert.strictEqual(get('frequencyOptions')(tret,null).length,10)});
const ec=(p,pr=prof)=>['am','pm'].filter(s=>p.session==='both'||p.session===s).map(s=>get('editCheckIn')(pr,p,s,T));
t('Edit check: every scheduled product runs, and none clashes or doubles up',()=>prof.products.filter(p=>p.scheduled).forEach(p=>{const r=ec(p);assert(r.some(x=>x.runs),p.genericName);assert.deepStrictEqual(r.flatMap(x=>x.clashes.map(c=>c.other.genericName)),[],p.genericName)}));
t('Edit check: a shared role is named, a linked pair is not one',()=>{const f=get('sharedRole'),c=find(/cetaphil/i),a=find(/gentle gel cleanser/i);assert(f(c,a));assert.strictEqual(f({...c,linkGroup:'x'},{...a,linkGroup:'x'}),null);assert.strictEqual(f(tret,gel),null)});
t('Edit check: a product not in the routine is checked as if it were, and nothing is saved',()=>{const was=JSON.stringify(prof),p={...a313,session:'pm',frequency:'weekly'};const r=ec(p,{...prof,products:prof.products.map(o=>o.id===p.id?p:o)});assert.strictEqual(typeof r[0].runs,'boolean');assert.strictEqual(JSON.stringify(prof),was)});
t('Edit check: two actives really pinned to one morning are reported once, with the count',()=>{const day=[{weekday:1,session:'am'}],P=(id,g,b)=>({id,genericName:g,brandName:b,scheduled:true,session:'am',frequency:'weekly',nextDate:T,fixedDays:day});
  const sched={'2027-01-04':[{productId:1},{productId:2}],'2027-01-11':[{productId:1},{productId:2}]},x=P(1,'Gentle Gel Cleanser','Anua'),y=P(2,'Exfoliating SA Cleanser','Cetaphil');const c=clashes(sched,[x,y],'am',T,(a,b)=>!!get('sharedRole')(a,b));assert.strictEqual(c.length,1);assert.strictEqual(get('clashWhen')(c[0]),'same morning, Mon, Jan 4 (2 times)')});
console.log(`\n${n} passed`);
