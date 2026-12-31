// Swap sheet: the oil cleanser isn't a "Great fit" for the evening's only
// wash, and says why; a clay mask the night after one says so (2026-11-29).
const {chromium}=require('playwright-core');const serve=require('./server');
const {profile,P}=require('./fixture');const {loadApp}=require('./harness');
const MIG=loadApp().MIGRATIONS.map(m=>m.id);
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const products=[P('anua','8 Hyaluronic Acid Moisturizing Gentle Gel Cleanser','pm','daily',{brandName:'Anua'}),
  P(8,'cleansing oil','pm','weekly',{brandName:'SKIN1004 Madagascar Centella Light Cleansing Oil',scheduled:false,nextDate:''}),
  P(29,'Purifying Gel Cleanser','pm','twice-weekly',{brandName:'Caudalie Vinopure Purifying Gel Cleanser (Paris)',scheduled:false,nextDate:''}),
  P(10,'hydrating cream mask','pm','weekly',{brandName:'Caudalie VinoHydra Masque-Crème Hydratant',rotationRole:'none'}),
  P(32,'Masque Instant Détox','pm','weekly',{brandName:'Caudalie',scheduled:false,nextDate:''}),
  P(24,'Clay/Pore Cleansing Mask','pm','weekly',{brandName:'Beauty of Joseon Red Bean Refreshing Pore Mask',scheduled:false,nextDate:''}),
  P(43,'Panthenol Barrier Cream (moisturizer)','pm','daily',{brandName:'Purito Seoul Mighty Bamboo Panthenol Cream'})];
const logs=[8,32].map((id,i)=>({id:900+i,productId:id,date:'2026-11-28',session:'pm',done:true}));
(async()=>{const server=await serve(8165);
const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:390,height:900}});
await ctx.addInitScript(({seed})=>{const R=Date;const fx=new R(2026,10,29,21,30).getTime();
  class D extends R{constructor(...a){if(a.length===0)super(fx);else super(...a)}static now(){return fx}}window.Date=D;
  if(!localStorage.getItem('skinritual_v4'))localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},{seed:profile({products,logs,pins:[{id:1,date:'2026-11-29',session:'pm',productId:10,bumps:[]}],migrations:MIG})});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://localhost:8165/');await page.waitForSelector('[data-testid=usage-toggle]');
const row=n=>page.locator('[data-testid=step-card]',{has:page.locator(`[data-name*="${n}" i],[data-brand*="${n}" i]`)}).last();
const blocks=async()=>page.$$eval('[data-testid=picker-block]',bs=>bs.map(b=>({title:b.innerText.split('\n')[0],text:b.innerText})));
// 1. swap the gel wash
await row('8 Hyaluronic').getByRole('button',{name:/Swap/}).click();await page.waitForSelector('[data-testid=picker-row]');
let bl=await blocks();
const great=bl.find(x=>/Great fit/.test(x.title)),weak=bl.find(x=>/Not a great fit/.test(x.title));
ok(!great||!/cleansing oil/i.test(great.text),'the oil is not a "Great fit" for the wash');
ok(!bl.some(x=>/^Good fit/.test(x.title)&&/cleansing oil/i.test(x.text)),'nor a "Good fit"');
ok(weak&&/cleansing oil/i.test(weak.text),'it sits under "Not a great fit"');
ok(/first step.*doesn't replace the wash/.test(weak&&weak.text),'with the reason under it');
const first=await page.locator('[data-testid=picker-block]').first().locator('[data-testid=picker-row]').first().innerText();
ok(/Purifying Gel Cleanser/.test(first),'the Caudalie gel wash is the first choice ('+first.split('\n')[0]+')');
await page.screenshot({path:'swap-fit.png'});
const shot=await page.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>/^[×✕]$/.test(b.innerText.trim())).length);
await page.evaluate(()=>{const bs=[...document.querySelectorAll('button')].filter(b=>/^[×✕]$/.test(b.innerText.trim()));bs[bs.length-1].click();});await page.waitForTimeout(300);
console.log('   (day:',(await page.$$eval('[data-testid=usage-toggle]',bs=>bs.map(b=>b.closest('[data-testid=step-card]').querySelector('[data-testid=step-name]').dataset.name))).join(' | '),')');
// 2. swap the hydrating mask: the clay masks the night after Détox say so
await row('hydrating cream mask').getByRole('button',{name:/Swap/}).click();await page.waitForSelector('[data-testid=picker-row]');
const notes=await page.$$eval('[data-testid=picker-note]',ns=>ns.map(n=>n.innerText));
ok(notes.some(n=>/^Used yesterday — a clay mask is meant once a week/.test(n)),'Détox: used yesterday');
ok(notes.some(n=>/You had a clay mask \(Masque Instant Détox\) yesterday/.test(n)),'Red Bean: you had a clay mask yesterday');
bl=await blocks();ok(!bl.some(x=>/Great fit|^Good fit/.test(x.title)&&/Détox|Red Bean/.test(x.text)),'neither offered as a fit');
ok(errors.length===0,'no page errors '+(errors[0]||''));
await b.close();server.close();console.log(fails?`\n${fails} FAILED`:'\nswap-fit e2e passed');process.exit(fails?1:0);})().catch(e=>{console.error('CRASH',e.message);process.exit(2)});
