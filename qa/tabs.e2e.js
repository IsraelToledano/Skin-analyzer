// The tab bar (2026-12-30): Routine, Products, Insights, sharing the
// whole width since 2026-12-31, with the ✦ at the bottom of the screen.
const {chromium}=require('playwright-core');const serve=require('./server');const {load,seedProfile}=require('./sim');
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
(async()=>{const seed=seedProfile(load([2026,11,30]));const sv=await serve(8163);const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});
for(const [width,badge] of [[320,1],[390,0],[390,1],[375,1],[430,0]]){const c=await b.newContext({viewport:{width,height:800},deviceScaleFactor:2});
  const ids=load([2026,11,30])('IDEAS').map(x=>x.id);
  await c.addInitScript(p=>localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:p})),{...seed,suggestionDecisions:badge?{}:Object.fromEntries(ids.map(i=>[i,{decision:'reject',at:'2026-11-30'}]))});
  const p=await c.newPage();await require('./fontroute')(p);await p.goto('http://localhost:8163/');await p.waitForSelector('[data-testid=tabs]');await p.waitForTimeout(400);
  const r=await p.evaluate(()=>{const B=[...document.querySelectorAll('[data-testid=tabs] button')],bar=document.querySelector('[data-testid=tab-bar]'),x=document.querySelector('[data-testid=report-button]').getBoundingClientRect();
    const a=B[0].getBoundingClientRect(),z=B[B.length-1].getBoundingClientRect();return{names:B.map(e=>e.firstChild.textContent),mid:(a.left+z.right)/2,right:z.right,left:a.left,starTop:x.top,cut:B.some(e=>e.scrollWidth>e.clientWidth+1),size:parseFloat(getComputedStyle(B[0]).fontSize),over:bar.scrollWidth-bar.clientWidth}});
  if(width===390&&!badge)ok(r.names.join()==='Routine,Products,Insights','the three tabs: '+r.names);
  ok(Math.abs(r.mid-width/2)<=3,`${width}px${badge?' with the badge':''}: centred (${Math.round(r.mid)} of ${width/2})`);
  ok(r.left<=12&&r.right>=width-12&&r.over<=0&&!r.cut,`${width}px${badge?' with the badge':''}: they fill the width, nothing cut off`);ok(r.size>=12.5&&r.starTop>600,`${width}px: larger text (${r.size}px), the ✦ is at the bottom`);await c.close();}
await b.close();sv.close();process.exit(fails?1:0)})();
