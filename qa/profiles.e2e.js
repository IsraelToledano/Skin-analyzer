// Profiles behind the face in the header: a second profile starts empty, never
// gets Israel's products, and can't touch or overwrite his data.
const assert=require('assert');const {chromium}=require('playwright-core');const serve=require('./server');const {load,seedProfile}=require('./sim');
let pass=0,fail=0;const ok=(c,n)=>{if(c)pass++;else{fail++;console.log('✗',n);}};
(async()=>{
  const get=load([2026,11,17]);const prof=seedProfile(get);
  const server=await serve(8161);
  const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
  const ctx=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2});
  await ctx.addInitScript(seed=>{const R=Date;const fx=new R(2026,11,17,20,30).getTime();
    class D extends R{constructor(...a){if(a.length===0)super(fx);else super(...a)}static now(){return fx}}window.Date=D;
    if(!localStorage.getItem('skinritual_v4'))localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},prof);
  const page=await ctx.newPage();const errors=[];await require('./fontroute')(page);page.on('pageerror',e=>errors.push(e.message));
  const ready=async()=>{await page.waitForSelector('[data-testid=tab-bar]');await page.waitForTimeout(400);};
  const mine=()=>page.evaluate(()=>{const p=JSON.parse(localStorage.getItem('skinritual_v4')).profile;return JSON.stringify([p.products,p.type,p.concerns,p.logs]);});
  const tabs=()=>page.locator('[data-testid=tab-bar] button').allInnerTexts();
  await page.goto('http://localhost:8161/');await ready();
  const before=await mine();
  ok(!(await tabs()).some(t=>/profile/i.test(t)),'no Profile tab');
  await page.click('[data-testid=settings-button]');await page.click('[data-testid=menu-profile]');
  ok(await page.locator('[data-testid=person-row]').count()===1,'one profile to start');
  if(process.argv[2])await page.screenshot({path:`${process.argv[2]}/face-1.png`});
  await page.fill('[data-testid=person-new]','   ');
  ok(await page.locator('button:has-text("Add")').last().isDisabled(),'a blank name can\'t be added');
  await page.fill('[data-testid=person-new]','Guest');
  await Promise.all([page.waitForEvent('load'),page.press('[data-testid=person-new]','Enter')]);await ready();
  ok(await page.locator('[data-testid=person-row]').count()===2,'back on the profiles screen with two');
  const guest=await page.evaluate(()=>{const r=JSON.parse(localStorage.getItem('skinritual_people'));return {id:r.active,raw:localStorage.getItem('skinritual_v4:'+r.active)};});
  ok(!guest.raw||JSON.parse(guest.raw).profile.products.length===0,'the new profile has no products');
  ok(guest.raw&&!JSON.parse(guest.raw).profile.concerns.length&&!JSON.parse(guest.raw).profile.type,'none of his skin type or concerns');
  ok(!(await tabs()).some(t=>/insights/i.test(t)),'his Insights are not shown to another profile');
  await page.locator('select').first().selectOption('Dry');
  await page.reload();await ready();
  const g2=await page.evaluate(id=>JSON.parse(localStorage.getItem('skinritual_v4:'+id)).profile,guest.id);
  ok(g2.type==='Dry'&&g2.products.length===0&&!(g2.migrations||[]).length,'saved in its own key, still empty, no migrations');
  if(process.argv[2])await page.screenshot({path:`${process.argv[2]}/face-guest-today.png`});
  await page.click('[data-testid=settings-button]');await page.click('[data-testid=menu-profile]');
  if(process.argv[2])await page.screenshot({path:`${process.argv[2]}/face-2.png`});
  ok(await mine()===before,'his data is untouched');
  await Promise.all([page.waitForEvent('load'),page.locator('[data-testid=person-row]').first().click()]);await ready();
  ok((await tabs()).some(t=>/insights/i.test(t)),'Insights are back on his profile');
  ok(!(await page.locator('button:has-text("Delete")').count()),'his profile can\'t be deleted');
  await Promise.all([page.waitForEvent('load'),page.locator('[data-testid=person-row]').nth(1).click()]);await ready();
  await page.click('button:has-text("Delete")');
  ok(await page.locator('[data-testid=person-row]').count()===2,'one tap only asks');
  await Promise.all([page.waitForEvent('load'),page.click('button:has-text("Delete for good?")')]);await ready();
  ok(await page.locator('[data-testid=person-row]').count()===1,'deleted');
  ok(await page.evaluate(id=>localStorage.getItem('skinritual_v4:'+id),guest.id)===null,'its data is removed');
  ok(await mine()===before,'his data still untouched');
  for(const bad of ['{oops','{"active":"ghost","list":[null,{"id":"me","name":"x"}]}']){
    await page.evaluate(v=>localStorage.setItem('skinritual_people',v),bad);await page.reload();await ready();
    await page.click('[data-testid=settings-button]');await page.click('[data-testid=menu-profile]');
    ok(await page.locator('[data-testid=person-row]').count()===1&&await mine()===before,'a broken profile list falls back to his: '+bad);
  }
  assert.deepStrictEqual(errors,[]);
  console.log(`${pass} passed, ${fail} failed`);
  await b.close();server.close();process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
