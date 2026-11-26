// "About this product" is judged on the ingredient list: expanding a step
// shows its key ingredients and whether the list was checked; an unchecked
// or unreviewed product asks for a photo of the back; the usage window
// reads "Last 30 days" (2026-11-26).
const {chromium}=require('playwright-core');const serve=require('./server');
const {profile,P}=require('./fixture');const {loadApp}=require('./harness');
const MIG=loadApp().MIGRATIONS.map(m=>m.id);
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const products=[P(1,'Gel Cleanser','am','daily'),
  P(27,'Ginseng Essence Water','am','daily',{brandName:'Beauty of Joseon'}),
  P(50,'Mystery Serum','am','daily',{brandName:'Nobody'}),
  P(16,'overnight lip sleeping mask','am','daily',{brandName:'Petitfée Oil Blossom Lip Mask'}),
  P(21,'Sunscreen Serum SPF 50+ PA++++','am','daily',{brandName:'SKIN1004 Madagascar Centella Hyalu-Cica Water-Fit Sun Serum'})];
(async()=>{const server=await serve(8161);
const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
await ctx.addInitScript(seed=>{const R=Date;const fx=new R(2026,8,20,8,30).getTime();
  class D extends R{constructor(...a){if(a.length===0)super(fx);else super(...a)}static now(){return fx}}window.Date=D;
  localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},profile({products,migrations:MIG}));
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://localhost:8161/');await page.waitForSelector('[data-testid=usage-toggle]');
const cards=page.locator('[data-testid=usage-toggle]');
const idx=async name=>page.evaluate(n=>[...document.querySelectorAll('[data-testid=usage-toggle]')].findIndex(b=>b.closest('div[style*="flex-wrap"]').innerText.includes(n)),name);
const open=async name=>{await cards.nth(await idx(name)).click();await page.waitForSelector('[data-testid=usage-panel] [data-testid=ingredient-facts]');return page.locator('[data-testid=usage-panel]');};
const row=name=>page.locator('div[style*="flex-wrap"]',{has:page.locator(`span:has-text("${name}")`)}).last();
const close=async name=>{await cards.nth(await idx(name)).click();await page.waitForTimeout(150);};
// 1. a product whose full list was checked
let panel=await open('Ginseng Essence Water');let txt=await panel.innerText();
ok(txt.includes('Last 30 days')&&!txt.includes('Last month'),'the usage window reads "Last 30 days"');
const lbl=page.locator('[data-testid=usage-panel] div',{hasText:/^Last 30 days$/}).first();
const lb=await lbl.boundingBox();ok(lb&&lb.height<24,`"Last 30 days" fits on one line (${lb&&Math.round(lb.height)}px)`);
ok((await panel.locator('[data-testid=ingredient-facts]').getAttribute('data-inci'))==='full','the ginseng essence is marked as fully checked');
ok(/KEY INGREDIENTS/i.test(txt)&&/Niacinamide, 2%/.test(txt)&&/Adenosine/.test(txt),'its key ingredients are listed (2% niacinamide, adenosine)');
ok((await panel.locator('[data-testid=inci-checked]').count())===1&&(await panel.locator('[data-testid=inci-missing]').count())===0,'a checked list shows the ✓ line, not the photo request');
ok(!/marketing claims/i.test(txt),'no marketing claim sold as a reason it works');
const order=['What it is','Key ingredients','Why it sits here'].map(s=>txt.toLowerCase().indexOf(s.toLowerCase()));
ok(order.every(i=>i>=0)&&order[0]<order[1]&&order[1]<order[2],'key ingredients sit between "What it is" and "Why it sits here"');
await page.screenshot({path:'ingredients-checked.png'});
await close('Ginseng Essence Water');
// 2. a reviewed product whose list hasn't been checked
panel=await open('overnight lip sleeping mask');
ok((await panel.locator('[data-testid=inci-missing]').count())===1,'an unchecked list asks for a photo');
ok(/photo of the back/i.test(await panel.locator('[data-testid=inci-missing]').innerText()),'…of the back of the pack');
await close('overnight lip sleeping mask');
// 3. the sunscreen: the photo request says what it would settle
panel=await open('Sunscreen Serum');
ok(/filters differ by market/i.test(await panel.locator('[data-testid=inci-missing]').innerText()),'the sunscreen says the photo settles which filter set it has');
await page.screenshot({path:'ingredients-missing.png'});
await close('Sunscreen Serum');
// 4. a product nobody has reviewed
panel=await open('Mystery Serum');
ok(/Not reviewed yet/.test(await panel.locator('[data-testid=inci-missing]').innerText()),'an unreviewed product asks for a photo so it can be reviewed');
await close('Mystery Serum');
// 5. the "why this step" sheet (tap the rank badge) shows the same facts
await row('Ginseng Essence Water').locator('span[title="Tap for why"]').first().click();await page.waitForTimeout(300);
const sheet=page.locator('[data-testid=ingredient-facts]');
ok((await sheet.count())===1&&/Niacinamide, 2%/.test(await sheet.innerText()),'the "why this step" sheet shows the key ingredients too');
await page.screenshot({path:'ingredients-sheet.png'});
await page.mouse.click(195,60);await page.waitForTimeout(200);
// 6. nothing overflows sideways on a phone
const sw=await page.evaluate(()=>document.documentElement.scrollWidth);ok(sw<=390,'no sideways scroll');
ok(errors.length===0,'no page errors '+(errors[0]||''));
await b.close();server.close();console.log(fails?`\n${fails} failed`:'\nall passed');process.exit(fails?1:0);})().catch(e=>{console.error('CRASH',e.message);process.exit(2)});
