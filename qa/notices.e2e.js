// 2027-01-02, Israel: "every reminder should disappear by itself after a
// reasonable reading time". The day's notices and the notes under the steps.
const {chromium}=require('playwright-core');const serve=require('./server');const {load,seedProfile}=require('./sim');
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const seed=seedProfile(load([2027,0,2]));
(async()=>{const server=await serve(8198);const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
await ctx.addInitScript(seed=>{const R=Date;const start=localStorage.getItem('t0')||new R(2027,0,21,8,0).getTime();let off=+start-R.now();window.__skip=ms=>{off+=ms};
  class D extends R{constructor(...a){if(a.length===0)super(R.now()+off);else super(...a)}static now(){return R.now()+off}}window.Date=D;
  if(!localStorage.getItem('skinritual_v4'))localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},seed);
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./fontroute')(page);
const at=async(d,h)=>{await page.evaluate(([d,h])=>localStorage.setItem('t0',String(new Date(2027,0,d,h,0).getTime())),[d,h]);await page.reload();await page.waitForSelector('[data-testid=tab-bar]');await page.waitForTimeout(300)};
const slow=async n=>{for(let i=0;i<n;i++){await page.evaluate(()=>window.__skip(1700));await page.waitForTimeout(260)}};
const peel=page.locator('[data-testid=peel-heads-up]'),clay=page.locator('[data-testid=mask-heads-up]');
await page.goto('http://localhost:8198/');await page.waitForSelector('[data-testid=tab-bar]');
ok(/Peel on Saturday/.test(await peel.innerText()),'Jan 21, morning: the peel notice');const read=+(await peel.getAttribute('data-read'));ok(read>=60,`it asks for at least a minute (${read} s)`);
await page.evaluate(()=>window.__skip(30*60*1000));await page.waitForTimeout(500);ok(await peel.count()===1,'half an hour with the phone locked is not reading time');
await slow(18);ok(await peel.count()===1,'half a minute of reading: still up');
await page.locator('[data-testid=tab-bar] button').nth(1).click();await page.waitForTimeout(200);await page.locator('[data-testid=tab-bar] button').first().click();await page.waitForTimeout(300);ok(await peel.count()===1,'another tab and back: still there');
await slow(20);ok(await peel.count()===0,'and it goes on with what was read, then leaves by itself');
await at(21,9);ok(await peel.count()===0,'the same morning it does not come back');
await at(21,19);ok(await peel.count()===1,'in the evening it shows once more');
await at(22,8);ok(/Peel tomorrow/.test(await peel.innerText()),'the next day its own notice shows');
// scrolled away: nothing is read
await page.evaluate(()=>scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(300);await slow(40);await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(300);ok(await peel.count()===1,'out of view it is not counted as read');
// never under his finger
await slow(25);for(let i=0;i<10;i++){await page.evaluate(()=>window.__skip(1700));await page.locator('[data-testid=calendar-date]').dispatchEvent('pointerdown');await page.waitForTimeout(260)}
ok(await peel.count()===1,'while he is tapping it waits');await slow(4);ok(await peel.count()===0,'a still moment later it goes');
// tretinoin back after the peel
await at(26,8);const t=await peel.innerText();console.log('   '+t.replace(/\n/g,' | '));ok(/Ret-Avit is back tonight/.test(t)&&/Only if your skin is calm/.test(t),'Jan 26: the tretinoin is back tonight, if the skin is calm');await page.screenshot({path:'/tmp/n-back.png'});
await slow(5);const store=await page.evaluate(()=>JSON.parse(localStorage.getItem('skinritual_notices:me')));ok(Object.keys(store).every(k=>k>='2027-01-25'),'only today and yesterday are remembered: '+Object.keys(store).length);
await at(28,8);ok(await peel.count()===0,'Jan 28: no such notice');
// clay evening
await at(30,8);ok(await page.locator('[data-testid=routine-box-pm] [data-testid=mask-heads-up]').count()===1&&await clay.count()===1,'Jan 30: the clay mask is announced inside the evening routine');
// notes under the steps
await at(28,19);await page.getByText('+ Add step').last().click();await page.waitForSelector('[data-testid=picker-row]');await page.locator('[data-testid=picker-row]').first().click();await page.waitForTimeout(300);if(await page.locator('[data-testid=risk-add-anyway]').count())await page.locator('[data-testid=risk-add-anyway]').click();
const add=page.locator('[data-testid=add-notice]');await add.waitFor();await add.scrollIntoViewIfNeeded();await page.waitForTimeout(300);await page.screenshot({path:'/tmp/n-add.png'});await slow(20);ok(await add.count()===1,'"Added …" is up while he reads');await slow(40);ok(await add.count()===0,'and leaves by itself');
await page.evaluate(()=>localStorage.setItem('skinritual_notices:me','not json'));await at(26,8);ok(await peel.count()===1,'a broken memory just shows the notice');
ok(!errors.length,'no page errors '+(errors[0]||''));await b.close();server.close();console.log(fails?`\n${fails} failed`:'\nall passed');process.exit(fails?1:0);})().catch(e=>{console.error(e);process.exit(1)});
