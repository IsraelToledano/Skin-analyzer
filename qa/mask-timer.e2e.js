// A wash-off clay mask, ticked on, counts its own time down (10 minutes for
// the Détox mask) and, when the time is up, stays open saying to rinse it
// off now — it doesn't vanish at the moment it matters (2026-11-28). The
// Détox mask's old two-line how-to is replaced by the full one on load.
const {chromium}=require('playwright-core');const serve=require('./server');
const {profile,P}=require('./fixture');const {loadApp}=require('./harness');
const MIG=loadApp().MIGRATIONS.map(m=>m.id).filter(id=>id!=='detox_mask_howto_v2');
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const products=[P(1,'Gel Cleanser','pm','daily'),
  P(32,'Masque Instant Détox','pm','weekly',{nextDate:'2026-11-28',rotationRole:'none',brandName:'Caudalie',howTo:'A light layer on clean skin. 5–10 minutes, then rinse off.'}),
  P(43,'Panthenol Barrier Cream (moisturizer)','pm','daily',{brandName:'Purito Seoul Mighty Bamboo Panthenol Cream'})];
const secs=s=>{const m=/(\d+):(\d\d)/.exec(s||'');return m?(+m[1])*60+(+m[2]):NaN;};
(async()=>{const server=await serve(8163);
const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:375,height:762},deviceScaleFactor:2});
await ctx.addInitScript(({seed})=>{const R=Date;let off=new R(2026,10,28,21,0).getTime()-R.now();
  class D extends R{constructor(...a){if(a.length===0)super(R.now()+off);else super(...a)}static now(){return R.now()+off}}window.Date=D;
  window.__skip=ms=>{off+=ms;};
  if(!localStorage.getItem('skinritual_v4'))localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},{seed:profile({products,pins:[{id:1,date:'2026-11-28',session:'pm',productId:32,bumps:[]}],migrations:MIG})});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://localhost:8163/');await page.waitForSelector('[data-testid=usage-toggle]');
const row=name=>page.locator('[data-testid=step-card]',{has:page.locator(`[data-name*="${name}" i],[data-brand*="${name}" i]`)}).last();
const tick=async name=>{await row(name).locator('[data-testid=step-check]').click();await page.waitForTimeout(200);};
const toast=page.locator('[data-testid=step-tip]');const cd=page.locator('[data-testid=step-tip-countdown]');
const lines=async()=>(await page.locator('[data-testid=step-tip-line]').allInnerTexts()).join(' | ');
// 1. cleanser → mask: the full how-to, from the migration
await tick('Gel Cleanser');
const l1=await lines();
ok(/away from the eyes and lips/.test(l1)&&/10 minutes/.test(l1)&&/lukewarm/.test(l1)&&/dry skin/.test(l1),'before the mask: the full how-to ('+l1.slice(0,60)+'…)');
ok(!/A light layer on clean skin/.test(l1),'the old two-line text is gone');
await page.locator('[data-testid=step-tip-close]').click();await page.waitForTimeout(150);
// 2. mask ticked on: a 10-minute countdown
await tick('Masque Instant');
ok(await toast.count()===1,'ticking the mask shows a tip');
ok((await toast.getAttribute('data-wait'))==='600','it carries 10 minutes');
const t0=secs(await cd.innerText());ok(t0>=598&&t0<=600,`the countdown starts at 10:00 (${await cd.innerText()})`);
ok(/Leave it on 10 minutes, then rinse it off/.test(await lines()),'it says to leave it 10 minutes, then rinse');
ok(/✕ to close/.test(await toast.innerText())&&!/closes by itself/.test(await toast.innerText()),'it doesn\'t promise to close by itself');
await page.screenshot({path:'mask-timer.png'});
await page.waitForTimeout(6000);ok(await toast.count()===1,'still up after the usual 5 seconds');
// 3. ten minutes later: stays open, "rinse it off now"
await page.evaluate(()=>window.__skip(10*60*1000));await page.waitForTimeout(600);
ok(await toast.count()===1,'when the time is up it stays open');
ok((await toast.getAttribute('data-ended'))==='1','it shows the time is up');
ok(/rinse the mask off now/i.test(await page.locator('[data-testid=step-tip-ended]').innerText()),'"Time\'s up — rinse the mask off now."');
ok(await cd.count()===0&&await page.locator('[data-testid=step-tip-bar]').count()===0,'no countdown or bar left');
await page.screenshot({path:'mask-timer-ended.png'});
await page.waitForTimeout(6000);ok(await toast.count()===1,'and it stays up to be read');
// a locked phone isn't reading time
await page.evaluate(()=>window.__skip(10*60*1000));await page.waitForTimeout(600);ok(await toast.count()===1,'ten minutes with the phone locked: still there when he comes back');
const slow=async n=>{for(let i=0;i<n;i++){await page.evaluate(()=>window.__skip(1700));await page.waitForTimeout(270);}};
await slow(20);ok(await toast.count()===1,'under a minute of screen time: still up');await slow(18);ok(await toast.count()===0,'after a minute on screen it goes by itself');
await tick('Masque Instant');await tick('Masque Instant');await page.locator('[data-testid=step-tip-close]').click();await page.waitForTimeout(150);ok(await toast.count()===0,'✕ closes it');
// 4. after a reload the new how-to is saved (the migration ran once, stored)
await page.reload();await page.waitForSelector('[data-testid=usage-toggle]');
const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('skinritual_v4')).profile.products.find(p=>p.id===32).howTo);
ok(/away from the eyes and lips/.test(saved),'the new how-to is saved');
ok(errors.length===0,'no page errors '+(errors[0]||''));
await b.close();server.close();console.log(fails?`\n${fails} FAILED`:'\nmask-timer e2e passed');process.exit(fails?1:0);})().catch(e=>{console.error('CRASH',e.message);process.exit(2)});
