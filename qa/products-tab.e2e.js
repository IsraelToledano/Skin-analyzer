// 2026-12-29: one list by type, each product once with its rank and next
// date; bigger photos; a photo that won't load falls back to the next one.
const {chromium}=require('playwright-core');const serve=require('./server');const fs=require('fs');const {load,seedProfile}=require('./sim');
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const get=load([2026,11,29]);const REPORT=process.argv[2];
const seed=REPORT?JSON.parse(fs.readFileSync(REPORT,'utf8')).profile:seedProfile(get);
const px=(w,h,c)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="${c}"/></svg>`;
(async()=>{const server=await serve(8171);const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
for(const width of [320,375,430]){const ctx=await b.newContext({viewport:{width,height:762},deviceScaleFactor:2});
  await ctx.addInitScript(seed=>{const R=Date;const fx=new R(2026,11,29,8,0).getTime();class D extends R{constructor(...a){if(a.length===0)super(fx);else super(...a)}static now(){return fx}}window.Date=D;
    if(!localStorage.getItem('skinritual_v4'))localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},seed);
  const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./fontroute')(page);
  await page.route(/incidecoder-content|dodoskin|pharma-gdd|dealcosmetics/,r=>r.fulfill({contentType:'image/svg+xml',body:px(600,900,'#b9c4b4')}));
  await page.route(/livelovespa/,r=>r.fulfill({status:404,body:''}));
  await page.goto('http://localhost:8171/');await page.locator('[data-testid=tab-bar] button',{hasText:/products/i}).click();
  await page.waitForFunction(()=>{const x=[...document.querySelectorAll('[data-testid=next-date]')];return x.length&&x.every(e=>!e.innerText.includes('…'))},null,{timeout:60000});
  const n=await page.evaluate(()=>JSON.parse(localStorage.getItem('skinritual_v4')).profile.products.length);
  const rows=page.locator('[data-testid=product-row]');ok(await rows.count()===n,`${width}px: ${n} products, ${n} rows — each once`);
  const txt=await page.locator('body').innerText();ok(!/\branked\b/i.test(txt),`${width}px: no Ranked list`);
  const nd=await page.locator('[data-testid=next-date]').allInnerTexts();ok(nd.every(x=>/^Next: /.test(x)),`${width}px: every scheduled product has a next date`);
  const g=await page.evaluate(()=>[...document.querySelectorAll('[data-testid=product-row]')].map(r=>{const p=r.querySelector('[data-testid=product-photo]').getBoundingClientRect(),q=r.getBoundingClientRect();return [p.width,p.height,Math.max(...[...r.querySelectorAll('button,span,div')].map(e=>e.getBoundingClientRect().right))<=q.right+1]}));
  ok(g.every(x=>Math.abs(x[0]-Math.min(144,width*.38))<1&&x[1]===184),`${width}px: photos are 144×184 (narrower on the smallest phones)`);ok(g.every(x=>x[2]),`${width}px: nothing spills out of a row`);
  ok(await page.evaluate(()=>document.documentElement.scrollWidth)<=width,`${width}px: no sideways scroll`);
  const peel=rows.filter({hasText:'One Step Peel'}).first();await peel.scrollIntoViewIfNeeded();await page.waitForTimeout(500);
  ok(/dealcosmetics/.test(await peel.locator('img').getAttribute('src')),`${width}px: One Step Peel falls back to its second photo`);
  if(width===375){await page.evaluate(()=>window.scrollTo(0,250));await page.waitForTimeout(500);await page.screenshot({path:'/tmp/products-1.png'});await peel.scrollIntoViewIfNeeded();await page.waitForTimeout(400);await page.screenshot({path:'/tmp/products-2.png'});
    await peel.locator('[data-testid=product-photo]').click();await page.waitForTimeout(400);ok(/^Next: /.test(await page.locator('[data-testid=detail-next-date]').innerText()),'the detail view has the next date');await page.screenshot({path:'/tmp/products-3.png'});await page.locator('[aria-label=Close]').click();
    await rows.filter({hasText:'Gentle Gel Cleanser'}).first().locator('[data-testid=product-photo]').click();const own=page.locator('[data-testid=alt-owned]').first();await own.scrollIntoViewIfNeeded();ok(/you own it[\s\S]*(In your routine|On your shelf)/i.test(await own.innerText()),'the Anua cleanser: the Cetaphil is marked as his');await page.screenshot({path:'/tmp/owned.png'});await page.locator('[aria-label=Close]').click();
    await peel.locator('button',{hasText:'Edit'}).click();ok(await page.locator('text=Save Schedule').count()===1,'Edit opens one form, in place');
    await page.locator('[data-testid=tab-bar] button',{hasText:/calendar/i}).click();await page.locator('[data-testid=usage-toggle]').first().click();await page.waitForTimeout(400);await page.locator('button',{hasText:/^list$/i}).click();await page.waitForTimeout(300);}
  ok(errors.length===0,`${width}px: no page errors `+(errors[0]||''));await ctx.close();}
await b.close();server.close();console.log(fails?`\n${fails} failed`:'\nall passed');process.exit(fails?1:0);})();
