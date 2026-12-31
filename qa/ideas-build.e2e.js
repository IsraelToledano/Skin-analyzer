// The accepted ideas in the browser (2026-11-30): week strip + night badge,
// weekly check-in, slim header (⋯ menu, ✦ in the tab bar), dark mode,
// check-up card and changes on the Ideas page, backup to GitHub.
const {chromium}=require('playwright-core');const serve=require('./server');
const {profile,P}=require('./fixture');const {loadApp}=require('./harness');
const MIG=loadApp().MIGRATIONS.map(m=>m.id);
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const products=[P(1,'Gel Cleanser','pm','daily'),P(2,'Topical Retinoid Cream 0.05%','pm','daily',{brandName:'Tretinoin'}),
  P(5,'water gel moisturizer','both','daily'),P(6,'Niacinamide 10% + Zinc 1%','am','daily',{brandName:'The Ordinary'})];
(async()=>{const server=await serve(8166);
const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
const open=async({hour=9,scheme='light',theme=null,seedX={}}={})=>{
  const ctx=await b.newContext({viewport:{width:375,height:762},colorScheme:scheme,timezoneId:'Asia/Jerusalem'});
  await ctx.addInitScript(({seed,hour,theme})=>{const R=Date;let off=new R(2026,10,30,hour,0).getTime()-R.now();
    class D extends R{constructor(...a){if(a.length===0)super(R.now()+off);else super(...a)}static now(){return R.now()+off}}window.Date=D;
    if(!localStorage.getItem('skinritual_v4'))localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));
    if(theme)localStorage.setItem('skinritual_theme',theme);},{seed:profile({products,migrations:MIG,...seedX}),hour,theme});
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost:8166/');await page.waitForSelector('[data-testid=calendar-date]');return {ctx,page,errors};};
// 1. calendar: no week strip (taken off 2026-12-18), badge, check-in
{const {ctx,page,errors}=await open({hour:9});
  ok(await page.locator('[data-testid=week-glance],[data-testid=week-day]').count()===0,'no week strip under the date');
  ok((await page.getAttribute('[data-testid=night-badge]','data-kind'))==='tretinoin'&&/Tretinoin night/i.test(await page.innerText('[data-testid=night-badge]')),'the evening header says "Tretinoin night"');
  await page.click('[aria-label="Next day"]');await page.click('[aria-label="Next day"]');await page.waitForTimeout(200);
  ok(/Dec 2/.test(await page.innerText('[data-testid=calendar-date]')),'› › opens Dec 2');
  ok(await page.locator('[data-testid=skin-checkin]').count()===0,'the check-in only shows on today');
  await page.click('text=Today');await page.waitForTimeout(150);
  ok(await page.locator('[data-testid=skin-checkin]').count()===1,'today: "How\'s your skin this week?"');
  await page.click('[data-testid=checkin-oily]');await page.waitForTimeout(250);
  ok(await page.locator('[data-testid=skin-checkin]').count()===0,'answered → gone');
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('skinritual_v4')).profile.skinCheckins);
  ok(JSON.stringify(saved)==='[{"date":"2026-11-30","answer":"oily"}]','the answer is saved: '+JSON.stringify(saved));
  await page.reload();await page.waitForSelector('[data-testid=usage-toggle]');
  ok(await page.locator('[data-testid=skin-checkin]').count()===0,'and stays answered after a reload');
  // header
  ok(await page.locator('button:has-text("Sync")').count()===0,'no Sync button in the header');
  // Settings (2026-12-31): one screen for the profile, appearance, sync and the update; ✕ goes back
  await page.click('[data-testid=tab-bar] button:has-text("Products")');await page.click('[data-testid=settings-button]');
  for(const id of ['menu-profile','menu-theme','menu-sync','refresh-app'])ok(await page.locator(`[data-testid=${id}]`).count()===1,'Settings holds '+id);
  ok((await page.getAttribute('[data-testid=menu-theme]','data-pref'))==='auto'&&/light now/.test(await page.innerText('[data-testid=settings]')),'Appearance: Auto (light now) at 9:00');
  await page.click('[data-testid=theme-dark]');await page.waitForTimeout(150);
  ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='dark'&&(await page.getAttribute('[data-testid=menu-theme]','data-pref'))==='dark','→ Dark');
  const bg=await page.evaluate(()=>getComputedStyle(document.body).backgroundColor);ok(bg==='rgb(11, 11, 11)','dark background, black #0B0B0B ('+bg+')');
  await page.click('[data-testid=theme-light]');await page.waitForTimeout(150);ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='light','→ Light');
  await page.click('[data-testid=theme-auto]');await page.waitForTimeout(150);
  ok((await page.getAttribute('[data-testid=menu-theme]','data-pref'))==='auto'&&await page.evaluate(()=>localStorage.getItem('skinritual_theme'))===null,'→ back to Auto');
  await page.click('[data-testid=menu-profile]');ok(await page.locator('[data-testid=person-row]').count()===1,'Profile opens inside Settings');
  await page.click('[data-testid=settings-back]');ok(await page.locator('[data-testid=menu-sync]').count()===1,'‹ goes back to Settings');
  await page.click('[data-testid=menu-profile]');await page.click('[data-testid=settings-close]');await page.waitForTimeout(150);
  ok(await page.locator('[data-testid=settings]').count()===0&&await page.locator('[data-testid=product-row]').count()>0,'✕ leaves Settings, back to the tab he was on');
  await page.click('[data-testid=settings-button]');await page.click('[data-testid=settings-button]');ok(await page.locator('[data-testid=settings]').count()===0,'the gear closes it too');
  await page.click('[data-testid=tab-bar] button:has-text("Routine")');
  // ✦ at the bottom, reachable while scrolled
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(200);
  const box=await page.locator('[data-testid=report-button]').boundingBox();const tb=await page.locator('[data-testid=tab-bar]').boundingBox();
  ok(box&&tb&&box.y>600&&box.x>300&&box.y+box.height<=762,'✦ sits at the bottom, on screen while scrolled ('+(box&&[Math.round(box.x),Math.round(box.y)])+')');
  ok(errors.length===0,'no page errors '+(errors[0]||''));await ctx.close();}
// 2. after sunset in Israel: dark by itself; phone dark at noon too; pinned light wins
{const {ctx,page}=await open({hour:17});ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='dark','17:00 (after sunset): dark');await ctx.close();}
{const {ctx,page}=await open({hour:12});ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='light','12:00: light');await ctx.close();}
{const {ctx,page}=await open({hour:12,scheme:'dark'});ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='dark','phone in dark mode: dark at noon');await ctx.close();}
{const {ctx,page}=await open({hour:21,theme:'light'});ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='light','pinned Light stays light at night');await ctx.close();}
// 3. Ideas page
{const {ctx,page,errors}=await open({hour:9});await page.click('[data-testid=tab-bar] button:has-text("Insights")');await page.waitForSelector('[data-testid=checkup-card]');
  ok((await page.getAttribute('[data-testid=checkup-card]','data-due'))==='0'&&/29\.0?1/.test(await page.innerText('[data-testid=checkup-card]')),'check-up card: next on 29.1');
  ok(await page.locator('[data-testid=claude-change]').count()===0&&!/מה Claude שינה/.test(await page.innerText('[data-testid=suggestions]')),'no history of changes');
  ok(await page.locator('[data-testid^=suggestion-ux-week-glance],[data-testid^=suggestion-ui-dark],[data-testid^=suggestion-mech-backup]').count()===0,'built cards are gone');
  ok(errors.length===0,'no page errors');await ctx.close();}
// 4. backup: set up → a real PUT to the repo, then a status line
{const {ctx,page,errors}=await open({hour:9});const puts=[];
  await page.route('https://api.github.com/**',async route=>{const r=route.request();
    if(r.method()==='GET')return route.fulfill({status:404,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{}'});
    puts.push({url:r.url(),auth:r.headers()['authorization'],body:r.postData()});return route.fulfill({status:201,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"content":{}}'});});
  await page.click('[data-testid=settings-button]');await page.click('[data-testid=menu-sync]');await page.waitForSelector('[data-testid=backup-panel]');
  ok(await page.isDisabled('[data-testid=backup-save]'),'"Turn on" waits for a repository and a token');
  await page.fill('[data-testid=backup-repo]','IsraelToledano/skin-ritual-backup');await page.fill('[data-testid=backup-token]','github_pat_'+'z'.repeat(40));
  await page.click('[data-testid=backup-save]');await page.waitForSelector('[data-testid=backup-status]');await page.waitForTimeout(300);
  ok(puts.length===1&&/skin-ritual-backup\/contents\/skin-ritual-data\.json$/.test(puts[0].url)&&/^Bearer github_pat_z+$/.test(puts[0].auth),'the first copy goes to the repo with the token');
  const data=puts[0]&&JSON.parse(Buffer.from(JSON.parse(puts[0].body).content,'base64').toString('utf8'));
  ok(data&&data.kind==='skinritual-report'&&data.profile.products.length===products.length,'the file is the report data');
  ok(/Backed up/.test(await page.innerText('[data-testid=backup-status]')),'status: Backed up …');
  const inProfile=await page.evaluate(()=>localStorage.getItem('skinritual_v4').includes('github_pat_'));ok(!inProfile,'the token is not in the profile (so never in a report)');
  await page.click('[data-testid=backup-now]');await page.waitForTimeout(400);ok(puts.length===2,'"Back up now" sends again');
  await page.click('[data-testid=backup-off]');await page.waitForTimeout(150);ok(await page.locator('[data-testid=backup-repo]').count()===1&&await page.evaluate(()=>localStorage.getItem('skinritual_backup'))===null,'"Turn off" forgets it');
  ok(errors.length===0,'no page errors '+(errors[0]||''));await ctx.close();}
await b.close();server.close();console.log(fails?`\n${fails} FAILED`:'\nideas-build e2e passed');process.exit(fails?1:0);})().catch(e=>{console.error('CRASH',e.message);process.exit(2)});
