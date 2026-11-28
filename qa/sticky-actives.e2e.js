// 2026-11-28: the tab bar and the List ⇄ Day toggle stay on screen however
// far down the (long) list view goes; the Products tab shows how often each
// active runs.
const {chromium}=require('playwright-core');const serve=require('./server');
const {profile,P}=require('./fixture');const {loadApp}=require('./harness');
const MIG=loadApp().MIGRATIONS.map(m=>m.id);
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const products=[P(1,'Gel Cleanser','am','daily'),P(5,'water gel moisturizer','am','daily'),
  P(35,'Skin Perfecting 2% BHA Liquid Exfoliant','pm','twice-weekly',{brandName:"Paula's Choice"}),
  P(4,'Topical Retinoid Cream 0.05%','pm','three-weekly',{brandName:'Ret-Avit (Tretinoin 0.05% w/w)'}),
  P(2,'Gel Cleanser PM','pm','daily')];
// four months of ticked mornings → a very long list
const logs=[];const d0=new Date(2026,6,30);for(let i=0;i<120;i++){const d=new Date(d0);d.setDate(d0.getDate()+i);const ds=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  logs.push({id:i*3+1,date:ds,session:'am',productId:1,done:true});if(i%3===0)logs.push({id:i*3+2,date:ds,session:'pm',productId:35,done:true});}
(async()=>{const server=await serve(8165);
const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:375,height:762},deviceScaleFactor:2});
await ctx.addInitScript(seed=>{const R=Date;const off=new R(2026,10,28,11,40).getTime()-R.now();
  class D extends R{constructor(...a){if(a.length===0)super(R.now()+off);else super(...a)}static now(){return R.now()+off}}window.Date=D;
  localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},profile({products,logs,migrations:MIG}));
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://localhost:8165/');await page.waitForSelector('[data-testid=calendar-controls]');
// 1. list view, scrolled far down
await page.locator('[data-testid=calendar-controls] button',{hasText:/^list$/i}).click();await page.waitForTimeout(300);
const H=await page.evaluate(()=>document.documentElement.scrollHeight);ok(H>762*4,`the list is long (${H}px)`);
await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight*0.7));await page.waitForTimeout(300);
const tb=await page.locator('[data-testid=tab-bar]').boundingBox();const cc=await page.locator('[data-testid=calendar-controls]').boundingBox();
ok(tb&&Math.abs(tb.y)<1,`the tab bar stays at the top (y=${tb&&Math.round(tb.y)})`);
ok(cc&&cc.y>=tb.height-1&&cc.y<=tb.height+2,`the List/Day toggle sits right under it (y=${cc&&Math.round(cc.y)}, bar ${tb&&Math.round(tb.height)})`);
const covered=await page.evaluate(()=>{const c=document.querySelector('[data-testid=calendar-controls]').getBoundingClientRect();const el=document.elementFromPoint(c.left+30,c.top+c.height/2);return !!el&&!!el.closest('[data-testid=calendar-controls]');});
ok(covered,'nothing in the list draws over the toggle');
await page.screenshot({path:'sticky-list.png'});
await page.locator('[data-testid=calendar-controls] button',{hasText:/^day$/i}).click();await page.waitForTimeout(300);
ok(await page.locator('[data-testid=calendar-date]').count()===1,'one tap on "Day" leaves the list from deep down');
// 2. the tab bar also gets you out of the list from deep down
await page.locator('[data-testid=calendar-controls] button',{hasText:/^list$/i}).click();await page.waitForTimeout(200);
await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight*0.8));await page.waitForTimeout(200);
await page.locator('[data-testid=tab-bar] button',{hasText:'Products'}).click();await page.waitForTimeout(300);
ok(await page.locator('[data-testid=actives-card]').count()===1,'the tab bar works from deep in the list → Products tab');
// 3. the actives card
await page.waitForSelector('[data-testid=active-row]',{timeout:8000});
const rows=await page.$$eval('[data-testid=active-row]',els=>els.map(e=>e.dataset.key));
ok(rows.includes('bha')&&rows.includes('retinoid'),'rows for the BHA and the retinoid: '+rows.join(','));
const card=await page.locator('[data-testid=actives-card]').innerText();
ok(/Salicylic acid — leave-on BHA/.test(card)&&/PLANNED/i.test(card)&&/TICKED/i.test(card),'labelled planned vs ticked');
const ticked=await page.locator('[data-testid=active-row][data-key=bha] + div + div').innerText();ok(/^\d/.test(ticked),`the BHA he ticked shows (${ticked}/wk)`);
await page.locator('[data-testid=actives-card]').scrollIntoViewIfNeeded();await page.screenshot({path:'actives-card.png'});
await page.locator('[data-testid=actives-card] button').first().click();await page.waitForTimeout(150);
ok(await page.locator('[data-testid=active-row]').count()===0,'the card folds away with a tap');
// 4. a modal still covers the frozen bar
await page.locator('[data-testid=tab-bar] button').nth(0).click();await page.waitForTimeout(300);
const zi=await page.evaluate(()=>getComputedStyle(document.querySelector('[data-testid=tab-bar]')).zIndex);ok(+zi<100,`the bar sits below modals (z ${zi})`);
const sw=await page.evaluate(()=>document.documentElement.scrollWidth);ok(sw<=375,'no sideways scroll');
ok(errors.length===0,'no page errors '+(errors[0]||''));
await b.close();server.close();console.log(fails?`\n${fails} FAILED`:'\nsticky-actives e2e passed');process.exit(fails?1:0);})().catch(e=>{console.error('CRASH',e.message);process.exit(2)});
