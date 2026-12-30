// The tab bar (2026-12-30): Routine, Products, Insights, centred on the screen.
const {chromium}=require('playwright-core');const serve=require('./server');const {load,seedProfile}=require('./sim');
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
(async()=>{const seed=seedProfile(load([2026,11,30]));const sv=await serve(8163);const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
for(const [width,badge] of [[390,0],[390,1],[375,1],[430,0]]){const c=await b.newContext({viewport:{width,height:800},deviceScaleFactor:2});
  const ids=load([2026,11,30])('IDEAS').map(x=>x.id);
  await c.addInitScript(p=>localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:p})),{...seed,suggestionDecisions:badge?{}:Object.fromEntries(ids.map(i=>[i,{decision:'reject',at:'2026-11-30'}]))});
  const p=await c.newPage();await require('./fontroute')(p);await p.goto('http://localhost:8163/');await p.waitForSelector('[data-testid=tabs]');await p.waitForTimeout(400);
  const r=await p.evaluate(()=>{const B=[...document.querySelectorAll('[data-testid=tabs] button')],bar=document.querySelector('[data-testid=tab-bar]'),x=document.querySelector('[data-testid=report-button]').getBoundingClientRect();
    const a=B[0].getBoundingClientRect(),z=B[B.length-1].getBoundingClientRect();return{names:B.map(e=>e.firstChild.textContent),mid:(a.left+z.right)/2,right:z.right,star:x.left,starRight:x.right,over:bar.scrollWidth-bar.clientWidth}});
  if(width===390&&!badge)ok(r.names.join()==='Routine,Products,Insights','the three tabs: '+r.names);
  ok(Math.abs(r.mid-width/2)<=3,`${width}px${badge?' with the badge':''}: centred (${Math.round(r.mid)} of ${width/2})`);
  ok(r.right<=r.star&&r.starRight<=width&&r.over<=0,`${width}px${badge?' with the badge':''}: clear of the ✦, nothing cut off`);await c.close();}
await b.close();sv.close();process.exit(fails?1:0)})();
