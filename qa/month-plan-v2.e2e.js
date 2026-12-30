// 2026-12-29: his phone, opened with last night's data, moves to the approved month.
const {chromium}=require('playwright-core');const serve=require('./server');const fs=require('fs');const {load,seedProfile}=require('./sim');
let fails=0;const ok=(c,m)=>{console.log(c?'  ok   ':'  FAIL ',m);if(!c)fails++};
const g=load([2026,11,28]);const seed=process.argv[2]?JSON.parse(fs.readFileSync(process.argv[2],'utf8')).profile:g('applyMigrations')(seedProfile(g));
seed.migrations=seed.migrations.filter(m=>!/^month_plan_v[23]$/.test(m));if(!seed.products.some(p=>p.genericName==='Solution'))seed.products.push({id:1797836123781,genericName:'Solution',brandName:'The ordinary',scheduled:false,session:'',frequency:''});
(async()=>{const server=await serve(8173);const b=await chromium.launch({executablePath:require('./chrome'),args:['--no-sandbox']});const ctx=await b.newContext({viewport:{width:375,height:762},deviceScaleFactor:2});
await ctx.addInitScript(seed=>{const R=Date;const fx=new R(2026,11,29,19,0).getTime();class D extends R{constructor(...a){if(a.length===0)super(fx);else super(...a)}static now(){return fx}}window.Date=D;if(!localStorage.getItem('skinritual_v4'))localStorage.setItem('skinritual_v4',JSON.stringify({v:4,profile:seed}));},seed);
const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));await require('./fontroute')(page);await page.route(/^https:\/\/(?!fonts)/,r=>r.abort());
await page.goto('http://localhost:8173/');await page.waitForSelector('[aria-label="Next day"]');const body=()=>page.locator('body').innerText();const next=async n=>{for(let i=0;i<n;i++){await page.locator('[aria-label="Next day"]').click();await page.waitForTimeout(120);}};
await next(3);ok(/Patch test, day 1 of 3/i.test(await body()),'Jan 1: the patch test');await next(3);let t=await body();ok(/First time tonight/i.test(t)&&/Salicylic Acid 2% Solution/.test(t),'Jan 4: the new salicylic, and the reminder');await page.screenshot({path:'/tmp/jan4.png',fullPage:true});
await next(19);ok(/Peeling Solution/i.test(await body()),'Jan 23: the peel');
const p=await page.evaluate(()=>JSON.parse(localStorage.getItem('skinritual_v4')).profile);ok(p.procedures.some(x=>x.plan==='month5')&&!p.procedures.some(x=>x.plan==='month4'),'saved on the phone');ok(p.logs.length===seed.logs.length,'the history is untouched');
ok(!errors.length,'no page errors '+(errors[0]||''));await b.close();server.close();console.log(fails?`\n${fails} failed`:'\nall passed');process.exit(fails?1:0);})();
