// Ticking a step shows what to do before the next one: closes itself after
// its reading time — at least a minute (2026-12-11; was 5 s) — a tap keeps
// it open, ✕ closes it (2026-10-26). Tips that say how long
// to wait count down instead (2026-11-26, see wait-timer.e2e.js), so the
// 5-second behaviour is checked on a tip with no wait in it.
const {chromium}=require('playwright-core');const serve=require('./server');
const {profile,P}=require('./fixture');const {loadApp}=require('./harness');
const MIG=loadApp().MIGRATIONS.map(m=>m.id);
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const products=[P(1,'Gel Cleanser','pm','daily'),
  P(4,'Topical Retinoid Cream 0.05%','pm','daily',{brandName:'Ret-Avit (Tretinoin 0.05% w/w)',rotationRole:'none'}),
  P(5,'water gel moisturizer','pm','daily'),P(16,'overnight lip sleeping mask','pm','daily',{howTo:'A thin layer over the lips.'})];
(async()=>{const server=await serve(8155);
const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
await ctx.addInitScript(({seed})=>{const R=Date;let off=new R(2026,8,20,20,30).getTime()-R.now();window.__skip=ms=>{off+=ms;};
  // a fixed evening that still ticks forward, so timers behave
  class D extends R{constructor(...a){if(a.length===0)super(R.now()+off);else super(...a)}static now(){return R.now()+off}}window.Date=D;
  localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},{seed:profile({products,migrations:MIG})});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://localhost:8155/');await page.waitForSelector('[data-testid=usage-toggle]');
const row=name=>page.locator('[data-testid=step-card]',{has:page.locator(`[data-name*="${name}" i],[data-brand*="${name}" i]`)}).last();
const tick=async name=>{await row(name).locator('[data-testid=step-check]').click();await page.waitForTimeout(150);};
const toast=page.locator('[data-testid=step-tip]');
// 1. tick the cleanser → tip for the retinoid
await tick('Gel Cleanser');
ok(await toast.count()===1,'ticking the cleanser shows a tip');
const txt=(await toast.innerText()).replace(/\s+/g,' ');console.log('   tip:',txt);
ok(/Before (Topical Retinoid|Ret-Avit)/.test(txt)&&/completely dry/.test(txt),'it says to wait until skin is completely dry before the retinoid');
await page.screenshot({path:'step-tip.png'});
ok(await page.locator('[data-testid=step-tip-countdown]').count()===1,'that tip says to wait, so it counts down');
await page.locator('[data-testid=step-tip-close]').click();await page.waitForTimeout(150);ok(await toast.count()===0,'✕ closes it');
// 2. a tip with no wait in it stays up for its reading time (at least a minute), then closes itself
await tick('water gel moisturizer');
ok(await toast.count()===1&&/Before Overnight Lip Sleeping Mask/.test(await toast.innerText()),'ticking the moisturizer shows the lip-mask tip');
ok(await page.locator('[data-testid=step-tip-countdown]').count()===0,'no countdown on a tip with no wait');
const rs=+(await toast.getAttribute('data-read'));ok(rs>=60,`its reading time is at least a minute (${rs} s)`);
await page.waitForTimeout(6000);ok(await toast.count()===1,'still up after 6 seconds (it used to vanish after 5)');
await page.evaluate(()=>window.__skip(40*1000));await page.waitForTimeout(600);ok(await toast.count()===1,'still up after 46 seconds');
await page.evaluate(s=>window.__skip(s*1000),rs);await page.waitForTimeout(600);ok(await toast.count()===0,'it closes by itself once the reading time is up');
// 3. tap keeps it; ✕ closes
await tick('water gel moisturizer');await tick('water gel moisturizer');ok(await toast.count()===1,'re-ticking shows it again');
await page.evaluate(()=>window.__skip(50*1000));await page.waitForTimeout(400);await toast.click();await page.evaluate(()=>window.__skip(50*1000));await page.waitForTimeout(400);
ok(await toast.count()===1,'a tap gives the reading time again (100 seconds in, still up)');
await page.evaluate(()=>window.__skip(15*1000));await page.waitForTimeout(600);ok(await toast.count()===0,'and then it still closes by itself: no tap pins it');
// 4. ✕ also closes it before the time is up
await tick('water gel moisturizer');await tick('water gel moisturizer');ok(await toast.count()===1,'re-ticking shows it again');
await page.waitForTimeout(1000);await page.locator('[data-testid=step-tip-close]').click();await page.waitForTimeout(150);ok(await toast.count()===0,'✕ closes it right away');
// 5. no tip after the last step, or when unticking
await tick('overnight lip sleeping mask');ok(await toast.count()===0,'no tip after the last step');
await tick('overnight lip sleeping mask');ok(await toast.count()===0,'unticking shows nothing');
// 6. a skipped next step is passed over
await tick('Gel Cleanser');await page.locator('[data-testid=step-tip-close]').click().catch(()=>{});
await tick('water gel moisturizer');
await row('Topical Retinoid').getByRole('button',{name:'Skip',exact:true}).click();await page.waitForTimeout(150);
await tick('Gel Cleanser');await tick('Gel Cleanser');
ok(await toast.count()===0,'with the retinoid skipped, the cleanser tip goes to the moisturizer (nothing to say)');
ok(errors.length===0,'no page errors '+(errors[0]||''));
await b.close();server.close();console.log(fails?`\n${fails} FAILED`:'\nstep-tip e2e passed');process.exit(fails?1:0);})().catch(e=>{console.error('CRASH',e.message);process.exit(2)});
