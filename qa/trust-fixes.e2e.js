// The same fixes on screen, in a phone-sized browser.
const {chromium}=require('playwright-core');const serve=require('./server');const {load,seedProfile}=require('./sim');
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const seed=seedProfile(load([2026,11,31]));seed.logs=[{id:1,date:'2026-12-30',session:'am',productId:seed.products[0].id,done:true}];
const b64=o=>Buffer.from(JSON.stringify(o),'utf8').toString('base64');
const old=b64({v:4,profile:{...seed,products:seed.products.slice(0,3),logs:[{id:1,date:'2026-10-01',session:'am',productId:seed.products[0].id,done:true}]}});
(async()=>{const server=await serve(8197);const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
for(const width of [320,390]){console.log(width+'px');
const ctx=await b.newContext({viewport:{width,height:844},deviceScaleFactor:2});
await ctx.addInitScript(seed=>{const R=Date;const fx=new R(2026,11,31,19,0).getTime();class D extends R{constructor(...a){if(a.length===0)super(fx);else super(...a)}static now(){return fx}}window.Date=D;try{localStorage.setItem('skinritual_theme','light')}catch(e){}
  if(!localStorage.getItem('skinritual_v4'))localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},seed);
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./fontroute')(page);
await page.goto('http://localhost:8197/');await page.waitForSelector('[data-testid=usage-toggle]');
const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('skinritual_v4')).profile);
const shot=n=>page.screenshot({path:`/tmp/tf-${width}-${n}.png`});
// add step (the migrations may have left pins of their own)
const a313=seed.products.find(p=>/A313/i.test(`${p.genericName} ${p.brandName}`)).id,pinned=async()=>((await stored()).pins||[]).filter(p=>p.productId===a313);
const add=async()=>{await page.getByText('+ Add step').last().click();await page.waitForSelector('[data-testid=picker-row]');};
const row=()=>page.locator('[data-testid=picker-row],[data-testid=risky-row]').filter({hasText:'A313'});
await add();const blocks=await page.locator('[data-testid=picker-block]').allInnerTexts();
ok(!blocks.some(x=>/^\s*(Great|Good) fit/.test(x)&&/A313|Retinol B3/.test(x)),'neither A313 nor the Retinol B3 is offered as a fit on a tretinoin night');
ok(/Rated Bad/.test(await row().innerText())&&/Ret-Avit/.test(await row().innerText()),'A313 says why');await row().scrollIntoViewIfNeeded();await shot('picker');
await row().click();await page.waitForSelector('[data-testid=risk-prompt]');await shot('prompt');
ok(/replaces your tretinoin/i.test(await page.locator('[data-testid=risk-prompt]').innerText()),'choosing it asks first');
await page.locator('[data-testid=risk-cancel]').click();ok(!(await pinned()).length,'Keep Ret-Avit: nothing changes');
await add();await row().click();await page.locator('[data-testid=risk-add-anyway]').click();await page.waitForSelector('[data-testid=add-notice]');
ok((await pinned()).length===1&&(await pinned())[0].bumps.length>0,'Add anyway adds it');await page.evaluate(id=>{const s=JSON.parse(localStorage.getItem('skinritual_v4'));s.profile.pins=s.profile.pins.filter(p=>p.productId!==id);localStorage.setItem('skinritual_v4',JSON.stringify(s))},a313);await page.reload();await page.waitForSelector('[data-testid=tab-bar]');
// products
await page.locator('[data-testid=tab-bar] button',{hasText:/products/i}).click();
await page.waitForFunction(()=>{const x=[...document.querySelectorAll('[data-testid=next-date]')];return x.length&&x.every(e=>!e.innerText.includes('…'))},null,{timeout:60000});
ok(await page.locator('[data-testid=clashes]').count()===0,'no clash panel for a plan with no clashes');
ok(await page.locator('[data-testid=trash-row]').count()>0&&await page.getByText('How often each active runs').count()===1,'Recently deleted and the actives table are still there');
await page.locator('[data-testid=trash-row]').first().scrollIntoViewIfNeeded();await shot('foot');
await page.waitForFunction(()=>[...document.querySelectorAll('[data-testid=row-frequency]')].some(e=>/every 2 weeks/.test(e.innerText)),null,{timeout:60000});
for(const [name,fixed] of [['Gentle Exfoliating SA Cleanser',true],['Ret-Avit',false]]){const r=page.locator('[data-testid=product-row]',{hasText:name}).first();const card=(await r.locator('[data-testid=row-frequency]').innerText()).split(' · ').pop();
  await r.locator('[data-testid=row-edit]').click();const s=r.locator('[data-testid=edit-frequency]');const v=await s.evaluate(e=>e.selectedOptions[0].text);ok(v===card,`${name}: card "${card}" = form "${v}"`);
  ok(await s.evaluate(e=>{const c=document.createElement('canvas').getContext('2d'),t=getComputedStyle(e);c.font=t.font;return c.measureText(e.selectedOptions[0].text).width+parseFloat(t.paddingLeft)+parseFloat(t.paddingRight)+20<=e.clientWidth}),`${name}: the frequency isn't cut off`);
  ok(await s.isDisabled()===fixed&&await r.locator('[data-testid=planned-note]').count()===(fixed?1:0),`${name}: ${fixed?'days come from the plan, and it says so':'can be changed'}`);await r.locator('[data-testid=edit-check][data-state=clear]').waitFor({timeout:60000}).catch(()=>{});ok(await r.locator('[data-testid=edit-check]').getAttribute('data-state')==='clear'&&!/Duplicates/.test(await r.innerText()),`${name}: no false "Duplicates" warning`);if(fixed){await s.scrollIntoViewIfNeeded();await shot('edit');}await r.locator('[data-testid=row-edit]').click();}
// the warning itself still shows when two products do meet
const bha=seed.products.find(p=>/paula/i.test(p.brandName)).id;
await page.evaluate(ids=>{const s=JSON.parse(localStorage.getItem('skinritual_v4'));s.profile.pins=[...(s.profile.pins||[]),...ids.map((id,i)=>({id:9+i,date:'2026-12-31',session:'pm',productId:id,bumps:[]}))];localStorage.setItem('skinritual_v4',JSON.stringify(s))},[bha,seed.products.find(p=>/ret-avit/i.test(`${p.genericName} ${p.brandName}`)).id]);
await page.reload();await page.locator('[data-testid=tab-bar] button',{hasText:/products/i}).click();
{const r=page.locator('[data-testid=product-row]',{hasText:'Skin Perfecting'}).first();await r.locator('[data-testid=row-edit]').click();const k=r.locator('[data-testid=edit-check][data-state=clash]');await k.waitFor({timeout:30000}).catch(()=>{});ok(await k.count()===1&&/Clashes with Ret-Avit — same evening, Thu, Dec 31/.test(await k.innerText()),'a real clash is still shown, with its date');await page.locator('[data-testid=clashes]').waitFor({timeout:60000}).catch(()=>{});ok(await page.locator('[data-testid=clash-row]').count()===1,'and on the Products tab, once');if(await k.count())await k.scrollIntoViewIfNeeded();await shot('clash');}
// import
const before=await stored();
await page.locator('button').first().click();await page.getByText('Sync & backup').click();const box=page.locator('textarea[placeholder^=Paste]');const loadB=page.getByRole('button',{name:'Load This Data'});
await box.fill(old.slice(0,400));await loadB.click();ok(await page.getByText(/Couldn't read that data/).count()===1&&(await stored()).products.length===before.products.length,'a cut-off copy is refused');
await box.fill(old);await loadB.click();const c=page.locator('[data-testid=import-confirm]');ok(await c.count()===1&&(await stored()).products.length===before.products.length,'a good copy asks before replacing');
ok(await page.locator('[data-testid=import-older]').count()===1,'and says it is older');await c.scrollIntoViewIfNeeded();await shot('import');
ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'no sideways scroll');
await c.getByRole('button',{name:'Cancel'}).click();ok((await stored()).products.length===before.products.length,'Cancel changes nothing');
await loadB.click();await c.getByRole('button',{name:'Replace'}).click();ok((await stored()).products.length===3,'Replace loads it');await shot('undo');
await page.reload();await page.waitForSelector('[data-testid=tab-bar]');await page.locator('button').first().click();await page.getByText('Sync & backup').click();
await page.getByRole('button',{name:'Bring it back'}).click();const back=await stored();ok(back.products.length===before.products.length&&back.logs.length===before.logs.length,'after a restart, the earlier data comes back whole');
ok(await page.locator('[data-testid=import-undo-row]').count()===0,'and the offer is gone');
// a full phone: the kept copy gives way to a new save
const full=await page.evaluate(()=>{localStorage.setItem('skinritual_before_import:me',JSON.stringify({at:'2026-12-31',profile:{products:[],pad:'x'.repeat(100000)}}));
  const set=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k==='skinritual_v4'&&localStorage.getItem('skinritual_before_import:me'))throw new Error('quota');return set.call(this,k,v)};
  const r=save({products:[],marker:7});Storage.prototype.setItem=set;return [r,JSON.parse(localStorage.getItem('skinritual_v4')).profile.marker,localStorage.getItem('skinritual_before_import:me')]});
ok(full[0]===true&&full[1]===7&&full[2]===null,'when storage is full, saving today wins over the kept copy');
ok(!errors.length,'no page errors '+(errors[0]||''));await ctx.close();}
await b.close();server.close();console.log(fails?`\n${fails} failed`:'\nall passed');process.exit(fails?1:0);})().catch(e=>{console.error(e);process.exit(1)});
