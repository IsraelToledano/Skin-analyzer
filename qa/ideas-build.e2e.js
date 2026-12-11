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
  await page.goto('http://localhost:8166/');await page.waitForSelector('[data-testid=week-glance]');return {ctx,page,errors};};
// 1. calendar: week strip, badge, check-in
{const {ctx,page,errors}=await open({hour:9});
  const days=await page.$$eval('[data-testid=week-day]',bs=>bs.map(b=>({d:b.dataset.date,k:b.dataset.kind,t:b.innerText})));
  ok(days.length===7&&days[0].d==='2026-11-29'&&days[6].d==='2026-12-05','the week strip: Sun 29 to Sat 5');
  ok(days.every(x=>['tretinoin','rest'].includes(x.k))&&days.some(x=>x.k==='tretinoin')&&days.some(x=>x.k==='rest'),'each evening named (tretinoin or rest here): '+days.map(x=>x.k).join());
  ok(days[1].k===(await page.getAttribute('[data-testid=night-badge]','data-kind')),'today\'s cell matches the evening badge');
  ok(/Tret/.test(days[1].t),'the cell shows the short tag');
  ok((await page.getAttribute('[data-testid=night-badge]','data-kind'))==='tretinoin'&&/Tretinoin night/.test(await page.innerText('[data-testid=night-badge]')),'the evening header says "Tretinoin night"');
  await page.click('[data-testid=week-day][data-date="2026-12-02"]');await page.waitForTimeout(200);
  ok(/Dec 2/.test(await page.innerText('[data-testid=calendar-date]')),'tapping a day opens it');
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
  await page.click('[data-testid=header-menu]');
  ok(await page.locator('[data-testid=menu-sync]').count()===1&&await page.locator('[data-testid=refresh-app]').count()===1&&await page.locator('[data-testid=menu-theme]').count()===1,'⋯ holds Sync & backup, Appearance and Load latest');
  ok((await page.getAttribute('[data-testid=menu-theme]','data-pref'))==='auto'&&/light now/.test(await page.innerText('[data-testid=menu-theme]')),'Appearance: Auto (light now) at 9:00');
  await page.click('[data-testid=menu-theme]');await page.waitForTimeout(150);
  ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='dark'&&(await page.getAttribute('[data-testid=menu-theme]','data-pref'))==='dark','→ Dark');
  const bg=await page.evaluate(()=>getComputedStyle(document.body).backgroundColor);ok(bg==='rgb(19, 17, 15)','dark background, espresso #13110F ('+bg+')');
  await page.click('[data-testid=menu-theme]');await page.waitForTimeout(150);
  ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='light','→ Light');
  await page.click('[data-testid=menu-theme]');await page.waitForTimeout(150);
  ok((await page.getAttribute('[data-testid=menu-theme]','data-pref'))==='auto'&&await page.evaluate(()=>localStorage.getItem('skinritual_theme'))===null,'→ back to Auto');
  await page.mouse.click(20,700);await page.waitForTimeout(150);ok(await page.locator('[data-testid=header-menu-list]').count()===0,'a tap outside closes the menu');
  // ✦ in the tab bar, reachable while scrolled
  await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(200);
  const box=await page.locator('[data-testid=report-button]').boundingBox();const tb=await page.locator('[data-testid=tab-bar]').boundingBox();
  ok(box&&tb&&box.y>=tb.y&&box.y+box.height<=tb.y+tb.height+1&&box.x>300&&box.y+box.height<=762,'✦ sits at the end of the sticky tab bar, on screen while scrolled ('+(box&&[Math.round(box.x),Math.round(box.y)])+')');
  ok(errors.length===0,'no page errors '+(errors[0]||''));await ctx.close();}
// 2. after sunset in Israel: dark by itself; phone dark at noon too; pinned light wins
{const {ctx,page}=await open({hour:17});ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='dark','17:00 (after sunset): dark');await ctx.close();}
{const {ctx,page}=await open({hour:12});ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='light','12:00: light');await ctx.close();}
{const {ctx,page}=await open({hour:12,scheme:'dark'});ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='dark','phone in dark mode: dark at noon');await ctx.close();}
{const {ctx,page}=await open({hour:21,theme:'light'});ok((await page.evaluate(()=>document.documentElement.dataset.theme))==='light','pinned Light stays light at night');await ctx.close();}
// 3. Ideas page
{const {ctx,page,errors}=await open({hour:9});await page.click('[data-testid=tab-bar] button:has-text("Ideas")');await page.waitForSelector('[data-testid=checkup-card]');
  ok((await page.getAttribute('[data-testid=checkup-card]','data-due'))==='0'&&/30\.12/.test(await page.innerText('[data-testid=checkup-card]')),'check-up card: next on 30.12');
  ok(await page.locator('[data-testid=claude-change]').count()>=3,'"what Claude changed" lists the changes');
  ok(await page.locator('[data-testid^=suggestion-ux-week-glance],[data-testid^=suggestion-ui-dark],[data-testid^=suggestion-mech-backup]').count()===0,'built cards are gone');
  ok(errors.length===0,'no page errors');await ctx.close();}
// 4. backup: set up → a real PUT to the repo, then a status line
{const {ctx,page,errors}=await open({hour:9});const puts=[];
  await page.route('https://api.github.com/**',async route=>{const r=route.request();
    if(r.method()==='GET')return route.fulfill({status:404,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{}'});
    puts.push({url:r.url(),auth:r.headers()['authorization'],body:r.postData()});return route.fulfill({status:201,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:'{"content":{}}'});});
  await page.click('[data-testid=header-menu]');await page.click('[data-testid=menu-sync]');await page.waitForSelector('[data-testid=backup-panel]');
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
