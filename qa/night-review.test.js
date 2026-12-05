// The night review (2026-12-01, after "why so many steps after the BHA?"):
// every session of the coming weeks judged as a whole — the recipe of its
// kind of night, the order, actives doubled across products — not only the
// engine's own rules. Runs on his latest real report when it's here, and on
// the seed profile always.
const assert=require('assert');const fs=require('fs');const {load,plan,seedProfile}=require('./sim');
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const W=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const review=(label,get,prof,days,{week=true}={})=>{
  console.log(label);
  const pl=plan(get,prof,days);const DT=get('detectType'),NK=get('nightKind'),AG=get('classifyActiveGroups'),KA=get('keyActivesOf');
  const ord=get('canonicalStepOrder'),opt=get('isOptionalLayer'),washOff=get('isWashOffExfoliant'),leaveAcid=get('isLeaveOnAcid'),aze=get('isAzelaic'),salic=get('isSalicylicLeaveOn');
  const keys=Object.keys(pl).sort();const wd=k=>new Date(k.slice(0,10)+'T12:00').getDay();
  const nm=p=>p.genericName.slice(0,28);
  const pms=keys.filter(k=>k.endsWith(':pm')),ams=keys.filter(k=>k.endsWith(':am'));
  const treat=p=>AG(p).length>0||aze(p);
  if(week)t('the evenings follow the week: Sun tret · Mon BHA · Tue tret · Wed vit C · Thu retinol · Fri acid · Sat mask',()=>{
    const want=['tretinoin','bha','tretinoin','vitc','retinol','acid','mask'];
    pms.forEach(k=>assert.strictEqual(NK(pl[k]).key,want[wd(k)],`${k} ${W[wd(k)]}: ${pl[k].map(nm).join(' > ')}`));});
  // the rules below are written from how skin works, on purpose not read
  // from the engine's own recipe table (2026-12-05: a rule table can be wrong)
  const WASH=['cleanser','cleanser_oil'];
  const acidText=/salicylic|glycolic|lactic acid|mandelic|betaine salicylate|\bbha\b|\bahas?\b/i;
  const acidWash=p=>WASH.includes(DT(p))&&(AG(p).includes('acid-exfoliant')||acidText.test(p.genericName+' '+(p.brandName||''))||((get('getProductRank')(p)||{}).actives||[]).some(x=>acidText.test(x)));
  const clay=p=>get('conflictGroupsFor')(p).includes('clay-mask');
  const hydr=p=>opt(p);
  t('acid nights: one acid; a leave-on acid night is cleanser → acid → moisturizer → lip; a wash-off one adds exactly one hydrating layer after it; never an oil or acid wash',()=>pms.forEach(k=>{const l=pl[k];
    const acids=l.filter(p=>AG(p).includes('acid-exfoliant')&&!WASH.includes(DT(p)));if(!acids.length)return;
    assert.strictEqual(acids.length,1,k);const wo=washOff(acids[0]);
    l.forEach(p=>assert.ok(['cleanser','exfoliant','moisturizer','lip'].includes(DT(p))||wo&&hydr(p),`${k}: ${nm(p)} (${DT(p)}) on an acid night`));
    if(wo){const h=l.filter(hydr);assert.strictEqual(h.length,1,`${k}: hydrating layers ${h.map(nm)}`);assert.ok(l.indexOf(h[0])>l.indexOf(acids[0]),`${k}: hydration before the peel`);}
    l.filter(p=>WASH.includes(DT(p))).forEach(p=>assert.ok(!acidWash(p)&&DT(p)!=='cleanser_oil',`${k}: ${nm(p)} before the acid`));}));
  t('clay nights: one gentle wash (no oil, no acid wash) → clay → a hydrating layer → moisturizer',()=>pms.forEach(k=>{const l=pl[k];const c=l.findIndex(clay);if(c<0)return;
    const w=l.filter(p=>WASH.includes(DT(p)));assert.strictEqual(w.length,1,`${k}: washes ${w.map(nm)}`);assert.ok(!acidWash(w[0])&&DT(w[0])==='cleanser',`${k}: ${nm(w[0])} before clay`);
    const h=l.findIndex((p,i)=>i>c&&hydr(p)),m=l.findIndex(p=>DT(p)==='moisturizer');assert.ok(h>c&&m>h,`${k}: ${l.map(nm).join(' > ')}`);}));
  t('every session: at most one water wash; the oil cleanse only on an evening without clay or acid, never in the morning, always followed by a water wash',()=>keys.forEach(k=>{const l=pl[k];
    assert.ok(l.filter(p=>DT(p)==='cleanser').length<=1,`${k}: two water washes`);const oi=l.findIndex(p=>DT(p)==='cleanser_oil');if(oi<0)return;
    assert.ok(k.endsWith(':pm')&&!l.some(clay)&&!l.some(p=>AG(p).includes('acid-exfoliant')&&!WASH.includes(DT(p))),`${k}: oil cleanse here`);assert.ok(DT(l[oi+1]||{})==='cleanser',`${k}: oil not followed by a wash`);}));
  t('no acid wash on a retinoid night, under a leave-on acid, or before L-ascorbic vitamin C (the October stacking)',()=>keys.forEach(k=>{const l=pl[k];
    const strongC=l.some(p=>DT(p)==='vitc'&&!get('isVitaminCDerivative')(p));if(!(l.some(p=>DT(p)==='retinoid')||l.some(p=>leaveAcid(p))||strongC))return;
    l.filter(acidWash).forEach(p=>assert.fail(`${k}: ${nm(p)}`));}));
  // from the independent review, 2026-12-05
  const creamMask=p=>DT(p)==='mask'&&!get('isWashOffMask')(p)&&!clay(p);
  t('a wipe-off cream mask never goes over a retinoid, vitamin C, a leave-on acid or azelaic',()=>keys.forEach(k=>{const l=pl[k];
    if(!l.some(p=>DT(p)==='retinoid'||DT(p)==='vitc'||leaveAcid(p)||aze(p)))return;l.filter(creamMask).forEach(p=>assert.fail(`${k}: ${nm(p)}`));}));
  t('retinoid nights: wash → retinoid → moisturizer → lip, no watery layer over the retinoid',()=>pms.forEach(k=>{const l=pl[k];if(!l.some(p=>DT(p)==='retinoid'))return;
    l.forEach(p=>assert.ok(['cleanser','cleanser_oil','retinoid','moisturizer','lip'].includes(DT(p)),`${k}: ${nm(p)} (${DT(p)}) on a retinoid night`));}));
  t('no peel of any kind (wash-off, or leave-on of unknown strength) next to a retinoid night',()=>pms.forEach(k=>{const l=pl[k];if(!l.some(p=>/peel/i.test(p.genericName+' '+(p.brandName||''))))return;
    [-2,-1,1].forEach(n=>{const o=pl[`${addDay(k.slice(0,10),n)}:pm`]||[];assert.ok(!o.some(p=>DT(p)==='retinoid'),`${k}: retinoid ${n}`);});}));
  t('a wash-off peel never within the two nights before or the night after a retinoid',()=>pms.forEach(k=>{const l=pl[k];if(!l.some(p=>/peeling solution|gel peel/i.test(p.genericName+' '+(p.brandName||''))))return;
    [-2,-1,1].forEach(n=>{const o=pl[`${addDay(k.slice(0,10),n)}:pm`]||[];assert.ok(!o.some(p=>DT(p)==='retinoid'),`${k}: retinoid ${n>0?'the night after':'within 2 nights before'}`);});}));
  t('retinoid nights: nothing between the wash and the retinoid',()=>pms.forEach(k=>{const l=pl[k];const r=l.findIndex(p=>DT(p)==='retinoid');if(r<0)return;
    l.slice(0,r).forEach(p=>assert.ok(['cleanser','cleanser_oil'].includes(DT(p)),`${k}: ${nm(p)} before the retinoid`));}));
  t('order: washes first; a wash-off exfoliant or mask right after them; a toner before a leave-on acid; vitamin C before essences; moisturizer after treatments; sunscreen last in the morning',()=>keys.forEach(k=>{const l=pl[k];
    for(let i=1;i<l.length;i++)assert.ok(ord(l[i-1])<=ord(l[i])||DT(l[i-1])==='retinoid',`${k}: ${nm(l[i-1])} before ${nm(l[i])}`);
    const lastWash=Math.max(-1,...l.map((p,i)=>['cleanser','cleanser_oil'].includes(DT(p))?i:-1));
    l.forEach((p,i)=>{if(washOff(p)||get('isWashOffMask')(p))assert.strictEqual(i,lastWash+1,`${k}: ${nm(p)} not straight after the wash`);});
    const ti=l.findIndex(p=>DT(p)==='toner'),ai=l.findIndex(p=>leaveAcid(p));if(ti>=0&&ai>=0)assert.ok(ti<ai,`${k}: toner after the acid`);
    const vi=l.findIndex(p=>DT(p)==='vitc'),ei=l.findIndex(p=>DT(p)==='essence');if(vi>=0&&ei>=0)assert.ok(vi<ei,`${k}: essence before vitamin C`);
    if(k.endsWith(':am')){const si=l.findIndex(p=>DT(p)==='spf');assert.ok(si===l.length-1,`${k}: sunscreen not last`);}}));
  t('no optional layer doubles a treatment\'s active in the same session (the Ginseng 2% niacinamide case)',()=>keys.forEach(k=>{const l=pl[k];
    const tr=new Set();l.filter(treat).forEach(p=>KA(p).forEach(a=>tr.add(a)));
    l.filter(opt).forEach(p=>[...KA(p)].forEach(a=>assert.ok(!tr.has(a),`${k}: ${nm(p)} doubles ${a}`)));}));
  t('never two treatments with the same active in one session',()=>keys.forEach(k=>{const seen={};pl[k].filter(treat).forEach(p=>[...new Set(AG(p).concat(aze(p)?['azelaic']:[]))].forEach(g=>{assert.ok(!seen[g],`${k}: ${g} twice (${seen[g]}, ${nm(p)})`);seen[g]=nm(p);}));}));
  t('mornings: a wash, niacinamide, moisturizer and sunscreen every day; never two of azelaic / vitamin C / BHA',()=>ams.forEach(k=>{const l=pl[k];const T=l.map(DT);
    ['niacinamide','moisturizer','spf'].forEach(x=>assert.ok(T.includes(x),`${k}: no ${x}`));assert.ok(T.includes('cleanser')||T.includes('cleanser_oil'),`${k}: no wash`);
    const n=[l.some(aze),T.includes('vitc'),l.some(p=>leaveAcid(p))].filter(Boolean).length;assert.ok(n<=1,`${k}: ${l.map(nm).join(' > ')}`);}));
  t('the morning after an acid or retinoid night: no acid, no vitamin C; after an acid night no azelaic either',()=>ams.forEach(k=>{const prev=keys.find(x=>x===`${addDay(k.slice(0,10),-1)}:pm`);if(!prev)return;
    const strong=pl[prev].filter(p=>get('isStrongEveningStep')(p));if(!strong.length)return;const l=pl[k];
    l.forEach(p=>{assert.ok(!(AG(p).includes('acid-exfoliant')&&!get('isRinseOffProduct')(p)),`${k}: ${nm(p)} after ${strong.map(nm)}`);assert.ok(DT(p)!=='vitc',`${k}: vitamin C after ${strong.map(nm)}`);});
    if(strong.some(get('isAcidEveningStep')))assert.ok(!l.some(aze),`${k}: azelaic after an acid night`);}));
  t('a leave-on acid morning washes with a gentle cleanser',()=>ams.forEach(k=>{const l=pl[k];if(!l.some(p=>leaveAcid(p)))return;
    l.filter(p=>['cleanser','cleanser_oil'].includes(DT(p))).forEach(p=>assert.strictEqual(AG(p).length,0,`${k}: ${nm(p)}`));}));
  t('no session over the step cap (lip and sunscreen don\'t count)',()=>keys.forEach(k=>assert.ok(pl[k].filter(p=>get('countsTowardCap')(p)).length<=get('SESSION_CAP'),`${k}: ${pl[k].length}`)));
  return pl;
};
function addDay(ds,n){const d=new Date(ds+'T12:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);}
// his real data (the newest report here)
const rep=['/home/claude/data8/report.txt','/home/claude/data7/report.txt','/home/claude/data6/report.txt'].find(f=>fs.existsSync(f));
// from the day after the report (what's past is what he did — his own swaps
// included — not the plan), and never before the new week began
const repData=rep&&JSON.parse(fs.readFileSync(rep,'utf8'));
const startDay=(()=>{if(!repData)return [2026,11,2];const d=new Date(String(repData.capturedAt||'2026-12-01').slice(0,10)+'T12:00');d.setDate(d.getDate()+1);if(d<new Date('2026-12-02T12:00'))return [2026,11,2];return [d.getFullYear(),d.getMonth(),d.getDate()];})();
if(rep){const get=load(startDay);const prof=get('applyMigrations')(repData.profile);
  const pl=review(`his real report, 6 weeks from ${startDay[0]}-${startDay[1]+1}-${startDay[2]}`,get,prof,42);
  const DT=get('detectType'),aze=get('isAzelaic'),leaveAcid=get('isLeaveOnAcid'),salic=get('isSalicylicLeaveOn');
  const keys=Object.keys(pl).sort();const wd=k=>new Date(k.slice(0,10)+'T12:00').getDay();
  t('every week: BHA twice (Mon evening, Thu morning), the other acids once, vitamin C twice (Sun morning, Wed evening), azelaic Mon/Wed/Fri mornings',()=>{
    for(let w=0;w<5;w++){const wk=keys.filter(k=>{const d=Math.floor((new Date(k.slice(0,10)+'T12:00')-new Date('2026-12-06T12:00'))/864e5);return d>=w*7&&d<w*7+7;});
      const on=(f)=>wk.filter(k=>pl[k].some(f)).map(k=>W[wd(k)]+' '+k.slice(11));
      assert.deepStrictEqual(on(salic),['Mon pm','Thu am'],'BHA wk'+w);assert.deepStrictEqual(on(p=>DT(p)==='vitc'),['Sun am','Wed pm'],'vit C wk'+w);
      assert.deepStrictEqual(on(aze),['Mon am','Wed am','Fri am'],'azelaic wk'+w);
      assert.deepStrictEqual(on(p=>get('isAcidNightStep')(p)&&!salic(p)),['Fri pm'],'other acids wk'+w);}});
  t('the acids paused for the pore week are back in the Friday turn',()=>{const fri=new Set(keys.filter(k=>k.endsWith(':pm')&&wd(k)===5).flatMap(k=>pl[k].filter(p=>get('isAcidNightStep')(p)).map(p=>p.id)));assert.ok(fri.size>=4,[...fri].join());});
  t('Paula\'s BHA is the Thursday morning; the Vinopure serum the Monday evening',()=>keys.forEach(k=>pl[k].filter(salic).forEach(p=>assert.ok(/paula/i.test(p.brandName)?k.endsWith(':am')&&wd(k)===4:k.endsWith(':pm')&&wd(k)===1,k+' '+p.brandName))));
  t('the hydrating layers still run: toner on most mornings, an essence on Wednesdays',()=>{
    const ams=keys.filter(k=>k.endsWith(':am'));assert.ok(ams.filter(k=>pl[k].some(p=>DT(p)==='toner')).length>=ams.length*0.7);
    keys.filter(k=>k.endsWith(':pm')&&wd(k)===3).forEach(k=>assert.ok(pl[k].some(p=>DT(p)==='essence'||DT(p)==='serum'&&get('isOptionalLayer')(p)),k));});
  t('the migration: fixed days set, paused acids back, idempotent, his own how-to kept',()=>{const M=get('MIGRATIONS').find(m=>m.id==='pores_week_v2');
    const raw=JSON.parse(fs.readFileSync(rep,'utf8')).profile;const once=M.apply(raw);assert.strictEqual(M.apply(once),once);
    assert.ok(once.procedures.some(x=>x.plan==='winterPoresAHA'&&x.date==='2026-12-01'));assert.ok(!once.products.some(p=>p.poresPaused&&p.scheduled===false));
    const own={products:[{id:35,genericName:'Skin Perfecting 2% BHA Liquid Exfoliant',brandName:"Paula's Choice",session:'pm',scheduled:true,howTo:'mine'}],procedures:[]};
    assert.strictEqual(M.apply(own).products[0].howTo,'mine');assert.deepStrictEqual(M.apply(own).products[0].fixedDays,[{weekday:4,session:'am'}]);assert.doesNotThrow(()=>M.apply({}));});
  t('the how-tos he follows fit his evening: oil before the shower, acids and tretinoin ~20+ minutes after it, no scrubbing on retinoid skin; idempotent; his own text kept',()=>{
    const DT=get('detectType'),leaveAcid=get('isLeaveOnAcid'),aze=get('isAzelaic'),nm=p=>p.genericName.slice(0,28);
    const M=get('MIGRATIONS').find(m=>m.id==='review_howtos_2026_12_05_v1');const raw=JSON.parse(fs.readFileSync(rep,'utf8')).profile;const once=M.apply(raw);assert.strictEqual(M.apply(once),once);
    const hay=p=>p.genericName+' '+(p.brandName||'');const sched=once.products.filter(p=>p.scheduled!==false&&typeof p.howTo==='string');
    sched.filter(p=>DT(p)==='cleanser_oil').forEach(p=>assert.ok(/^before your shower/i.test(p.howTo),nm(p)));
    sched.filter(p=>leaveAcid(p)&&(p.session||'').includes('pm')&&!aze(p)).forEach(p=>assert.ok(/hot shower/i.test(p.howTo),nm(p)+': '+p.howTo));
    sched.filter(p=>DT(p)==='retinoid'&&/tretinoin|ret-avit/i.test(hay(p))).forEach(p=>assert.ok(/completely dry/i.test(p.howTo)&&/hot shower/i.test(p.howTo),nm(p)));
    sched.filter(p=>/massage gently in small circles until the capsules/i.test(p.howTo)).forEach(p=>assert.fail(nm(p)+' still scrubs'));
    const own={products:[{id:8,genericName:'cleansing oil',brandName:'SKIN1004 Madagascar Centella Light Cleansing Oil',howTo:'mine'}]};assert.strictEqual(M.apply(own).products[0].howTo,'mine');});
  const g0=load([2026,10,30]);t('before Dec 1 the migration does nothing',()=>{const raw=JSON.parse(fs.readFileSync(rep,'utf8')).profile;const M=g0('MIGRATIONS').find(m=>m.id==='pores_week_v2');assert.strictEqual(M.apply(raw),raw);});
}
// the seed profile (no report needed)
{const get=load([2026,11,2]);review('the seed profile, 4 weeks',get,seedProfile(get),28,{week:false});}
// fixed days: unit cases
{const get=load([2026,11,2]);console.log('fixed days');
  t('read and labelled; junk entries ignored',()=>{const F=get('fixedDaysOf');assert.deepStrictEqual(F({fixedDays:[{weekday:4,session:'am'},{weekday:9,session:'am'},{weekday:1,session:'noon'},null,'x']}),[{weekday:4,session:'am'}]);
    assert.deepStrictEqual(F({}),[]);assert.deepStrictEqual(F(null),[]);assert.strictEqual(get('fixedDaysLabel')({fixedDays:[{weekday:3,session:'pm'},{weekday:0,session:'am'}]}),'Sun AM · Wed PM');});
  t('wash-off vs leave-on exfoliants sit apart in the order',()=>{const o=get('canonicalStepOrder');const P=(g,b)=>({id:1,genericName:g,brandName:b});
    assert.strictEqual(o(P('powder exfoliant','Dermalogica Daily Microfoliant')),18);assert.strictEqual(o(P('chemical exfoliant / peeling solution','The Ordinary AHA 30% + BHA 2% Peeling Solution')),18);
    assert.strictEqual(o(P('Skin Perfecting 2% BHA Liquid Exfoliant',"Paula's Choice")),22);assert.ok(o(P('Hydrating/Soothing Toner','Anua'))<22);});
  t('key actives come from the ingredients too; low doses don\'t count',()=>{const K=get('keyActivesOf');
    assert.ok(K({id:27,genericName:'Ginseng Essence Water',brandName:'Beauty of Joseon'}).has('niacinamide'));
    assert.ok(!K({id:29,genericName:'Purifying Gel Cleanser',brandName:'Caudalie Vinopure Purifying Gel Cleanser'}).has('acid-exfoliant'),'small rinse-off dose');
    assert.deepStrictEqual([...K({id:9,genericName:'nothing known',brandName:'x'})],[]);assert.deepStrictEqual([...K(null)],[]);});
}
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
