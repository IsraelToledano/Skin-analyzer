// Screenshots of the main screens with Israel's library (seed + migrations), for design work.
//   node qa/shots.js <outdir> [tag]
const {chromium}=require('playwright-core');const serve=require('./server');const {load,seedProfile}=require('./sim');
const out=process.argv[2]||'/tmp/shots',tag=process.argv[3]||'now',theme=process.argv[4]||'light';
(async()=>{
  const get=load([2026,11,17]);const prof=seedProfile(get);
  const server=await serve(8150);
  const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:3});
  await ctx.addInitScript(({seed,THEME})=>{const R=Date;const fx=new R(2026,11,17,20,30).getTime();
    class D extends R{constructor(...a){if(a.length===0)super(fx);else super(...a)}static now(){return fx}}window.Date=D;
    try{localStorage.setItem('skinritual_theme',THEME)}catch(e){}
    if(!localStorage.getItem('skinritual_v4'))localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},{seed:prof,THEME:theme});
  const page=await ctx.newPage();const errors=[];await require('./fontroute')(page);page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://localhost:8150/');await page.waitForSelector('[data-testid=tab-bar]');await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(800);
  const shot=async n=>{await page.screenshot({path:`${out}/${tag}-${n}.png`,fullPage:false});};
  await shot('1-today');
  await page.evaluate(()=>window.scrollTo(0,500));await page.waitForTimeout(200);await shot('2-today-scroll');
  if(await page.locator('[data-testid=skin-checkin]').count()){await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight));await page.waitForTimeout(200);await shot('2b-today-bottom');}
  await page.evaluate(()=>window.scrollTo(0,0));
  const t=await page.$('[data-testid=usage-toggle]');if(t){await t.click();await page.waitForTimeout(400);await shot('3-step-open');
    const el=await page.$('[data-testid=usage-panel]');if(el){await el.scrollIntoViewIfNeeded();await page.waitForTimeout(200);await shot('3b-step-panel');}}
  await page.evaluate(()=>window.scrollTo(0,0));
  const chip=await page.$('span[title="Tap for why"]');if(chip){await chip.click();await page.waitForTimeout(500);await shot('3c-detail-modal');await page.mouse.click(10,10);await page.waitForTimeout(300);}
  const tabs=await page.$$('[data-testid=tab-bar] button');
  for(const [i,n] of [[2,'4-products'],[1,'6-profile'],[3,'7-ideas']]){if(tabs[i]){await tabs[i].click();await page.waitForTimeout(500);await page.evaluate(()=>window.scrollTo(0,0));await shot(n);
    if(i===2){const pt=await page.$$('[data-testid=usage-toggle]');if(pt[0]){await pt[0].click();await page.waitForTimeout(400);await shot('5-product-open');await page.evaluate(()=>window.scrollBy(0,400));await page.waitForTimeout(200);await shot('5b-product-open-scroll');}}}}
  console.log('errors:',errors.slice(0,5));
  await b.close();server.close();
})();
