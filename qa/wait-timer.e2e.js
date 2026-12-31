// A step tip that says to wait counts the time down and closes when it's
// over — but never before its reading time (at least a minute, 2026-12-11);
// ✕ closes it early (2026-11-26).
const {chromium}=require('playwright-core');const serve=require('./server');
const {profile,P}=require('./fixture');const {loadApp}=require('./harness');
const MIG=loadApp().MIGRATIONS.map(m=>m.id);
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const products=[P(1,'Gel Cleanser','pm','daily'),
  P(4,'Topical Retinoid Cream 0.05%','pm','daily',{brandName:'Ret-Avit (Tretinoin 0.05% w/w)',rotationRole:'none'}),
  P(5,'water gel moisturizer','pm','daily'),
  P(16,'overnight lip sleeping mask','pm','daily',{waitInstruction:'Wait 3 seconds for the cream to settle.'})];
const secs=s=>{const m=/(\d+):(\d\d)/.exec(s||'');return m?(+m[1])*60+(+m[2]):NaN;};
(async()=>{const server=await serve(8162);
const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
await ctx.addInitScript(({seed})=>{const R=Date;let off=new R(2026,8,20,20,30).getTime()-R.now();window.__skip=ms=>{off+=ms;};
  // a fixed evening that still ticks forward, so timers behave
  class D extends R{constructor(...a){if(a.length===0)super(R.now()+off);else super(...a)}static now(){return R.now()+off}}window.Date=D;
  localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},{seed:profile({products,migrations:MIG})});
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.goto('http://localhost:8162/');await page.waitForSelector('[data-testid=usage-toggle]');
const row=name=>page.locator('[data-testid=step-card]',{has:page.locator(`[data-name*="${name}" i],[data-brand*="${name}" i]`)}).last();
const tick=async name=>{await row(name).locator('[data-testid=step-check]').click();await page.waitForTimeout(200);};
const toast=page.locator('[data-testid=step-tip]');const cd=page.locator('[data-testid=step-tip-countdown]');
// 1. cleanser → retinoid: "wait about 10 minutes" → a 10:00 countdown
await tick('Gel Cleanser');
ok(await toast.count()===1,'ticking the cleanser shows the tip');
ok((await toast.getAttribute('data-wait'))==='600','the tip carries a 10-minute wait');
const t0=secs(await cd.innerText());ok(t0>=598&&t0<=600,`the countdown starts at 10:00 (${await cd.innerText()})`);
await page.screenshot({path:'wait-timer.png'});
await page.waitForTimeout(2300);
const t1=secs(await cd.innerText());ok(t1<=t0-2&&t1>=t0-3,`it counts down (${t0} → ${t1})`);
await page.waitForTimeout(4000);ok(await toast.count()===1,'a timed tip does not close after the usual 5 seconds');
await toast.click();ok((await toast.getAttribute('data-kept'))==='0','a tap does not turn it into a kept-open tip');
const bar=await page.locator('[data-testid=step-tip-bar]').evaluate(e=>getComputedStyle(e).transform);ok(bar&&bar!=='none','the bar shrinks with the time left');
await page.locator('[data-testid=step-tip-close]').click();await page.waitForTimeout(150);
ok(await toast.count()===0,'✕ closes it before the time is up');
// 2. retinoid → moisturizer: "let it absorb for a minute" → 1:00
await tick('Topical Retinoid');
ok((await toast.getAttribute('data-wait'))==='60'&&secs(await cd.innerText())>=59,'the retinoid tip counts down one minute');
await page.locator('[data-testid=step-tip-close]').click();await page.waitForTimeout(150);
// 3. moisturizer → lip mask with its own "wait 3 seconds" note: when the wait
//    is over it says so but stays up for the reading time, then closes itself
await tick('water gel moisturizer');
ok(await toast.count()===1&&(await toast.getAttribute('data-wait'))==='3','a 3-second wait from the product\'s own note');
await page.waitForTimeout(1200);ok(await toast.count()===1,'still open while time is left');
await page.waitForTimeout(2600);ok(await toast.count()===1,'the 3-second wait is over but the tip is still up');
ok(await page.locator('[data-testid=step-tip-waited]').count()===1&&await cd.count()===0,'it says the wait is over, no countdown');
await toast.click();ok((await toast.getAttribute('data-kept'))==='1','after the wait, a tap keeps it open');
await page.evaluate(()=>window.__skip(6*60*1000));await page.waitForTimeout(600);ok(await toast.count()===1,'kept open stays even past the reading time');
await page.locator('[data-testid=step-tip-close]').click();await page.waitForTimeout(150);
await tick('water gel moisturizer');await tick('water gel moisturizer');
await page.waitForTimeout(3600);ok(await toast.count()===1,'again: still up after the wait');
await page.evaluate(()=>window.__skip(5*60*1000));await page.waitForTimeout(600);ok(await toast.count()===0,'it closes by itself after the reading time');
// 4. leaving and coming back (phone locked) keeps the countdown on the clock
await tick('Topical Retinoid');await tick('Gel Cleanser');await tick('Gel Cleanser');
ok((await toast.getAttribute('data-wait'))==='600','with the retinoid open again, the cleanser tip counts 10 minutes again');
const a=secs(await cd.innerText());
await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await page.waitForTimeout(1100);
const c=secs(await cd.innerText());ok(c<a&&c>=a-2,`after a visibility change it still follows the clock (${a} → ${c})`);
await page.locator('[data-testid=step-tip-close]').click();
ok(errors.length===0,'no page errors '+(errors[0]||''));
await b.close();server.close();console.log(fails?`\n${fails} FAILED`:'\nwait-timer e2e passed');process.exit(fails?1:0);})().catch(e=>{console.error('CRASH',e.message);process.exit(2)});
