// Reordering steps (2026-12-31): only from the handle on the right, and with a
// finger only after resting on it; the circle's side never moves a step.
const {chromium}=require('playwright-core');const serve=require('./server');const {load,seedProfile}=require('./sim');
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
(async()=>{const seed=seedProfile(load([2026,11,31]));const sv=await serve(8171);const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});await c.addInitScript(p=>{const R=Date,off=new R(2026,11,31,9,0).getTime()-R.now();class D extends R{constructor(...a){if(!a.length)super(R.now()+off);else super(...a)}static now(){return R.now()+off}}window.Date=D;localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:p}))},seed);
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8171/');await p.waitForSelector('[data-testid=step-drag]');
const B='[data-testid=routine-box-am] ';const names=()=>p.$$eval(B+'[data-testid=step-name]',e=>e.map(x=>x.dataset.name));
const cdp=await c.newCDPSession(p);const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
// from: the element pressed; hold: ms before moving; down one card
const pull=async(sel,i,hold,dir=1)=>{const e=p.locator(B+sel).nth(i);await e.scrollIntoViewIfNeeded();await p.evaluate(()=>window.scrollBy(0,150));await p.waitForTimeout(150);const a=await e.boundingBox(),n=await p.locator(B+'[data-testid=step-card]').nth(i+dir).boundingBox();const x=a.x+a.width/2,y=a.y+a.height/2,to=n.y+n.height*(dir>0?0.7:0.3);
  await touch('touchStart',x,y);await p.waitForTimeout(hold);for(let k=1;k<=8;k++){await touch('touchMove',x,y+(to-y)*k/8);await p.waitForTimeout(25);}await touch('touchEnd');await p.waitForTimeout(400);};
const n0=await names();ok(n0.length>=5,'the morning has its steps ('+n0.length+')');
await pull('[data-testid=step-drag]',1,30);ok((await names()).join()===n0.join(),'a quick brush over the handle moves nothing');
await pull('[data-testid=step-circle]',1,500);ok((await names()).join()===n0.join(),'pressing and pulling on the circle moves nothing');
await pull('[data-testid=step-number]',1,500);ok((await names()).join()===n0.join(),'nor on the number');
await pull('[data-testid=step-drag]',1,400);const n1=await names();ok(n1[1]===n0[2]&&n1[2]===n0[1],'resting on the handle, then dragging, swaps the two steps ('+n0.slice(0,4).join('>')+' → '+n1.slice(0,4).join('>')+')');
await pull('[data-testid=step-drag]',2,400,-1);ok((await names()).join()===n0.join(),'and dragging it back up restores the order');
const done=()=>p.$$eval(B+'[data-testid=step-check]',e=>e.filter(x=>x.getAttribute('aria-checked')==='true').length);const d0=await done();
await p.locator(B+'[data-testid=step-drag]').nth(2).tap();await p.waitForTimeout(400);ok(await done()===d0,'a tap on the handle does not tick the step');
await p.locator(B+'[data-testid=step-circle]').nth(2).tap();await p.waitForTimeout(300);ok(await done()===d0+1,'a tap on the circle does');
ok(!errs.length,'no page errors '+(errs[0]||''));await b.close();sv.close();console.log(fails?`\n${fails} failed`:'\nall passed');process.exit(fails?1:0)})().catch(e=>{console.error('CRASH',e.message);process.exit(2)});
