// The night review (2026-12-01, after "why so many steps after the BHA?"):
// every session of the coming weeks judged as a whole — the recipe of its
// kind of night, the order, actives doubled across products — not only the
// engine's own rules. Runs on his latest real report when it's here, and on
// the seed profile always.
const assert=require('assert');const fs=require('fs');const {load,plan,seedProfile}=require('./sim');
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const W=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const review=(label,get,prof,days,{week=null}={})=>{
  console.log(label);
  const pl=plan(get,prof,days);const DT=get('detectType'),NK=get('nightKind'),AG=get('classifyActiveGroups'),KA=get('keyActivesOf');
  const ord=get('canonicalStepOrder'),opt=get('isOptionalLayer'),washOff=get('isWashOffExfoliant'),leaveAcid=get('isLeaveOnAcid'),aze=get('isAzelaic'),salic=get('isSalicylicLeaveOn');
  const keys=Object.keys(pl).sort();const wd=k=>new Date(k.slice(0,10)+'T12:00').getDay();
  const nm=p=>p.genericName.slice(0,28);
  const pms=keys.filter(k=>k.endsWith(':pm')),ams=keys.filter(k=>k.endsWith(':am'));
  const treat=p=>AG(p).length>0||aze(p);
  // the rest week (2026-12-05, his "כן"): from the plan's first Sunday
  const wkOf=k=>Math.floor((new Date(k.slice(0,10)+'T12:00')-new Date('2026-12-06T12:00'))/864e5/7);
  if(week==='rest')t('the evenings follow the week: Sun/Tue/Thu tretinoin · Mon/Wed/Fri rest · Sat one acid (even weeks) or clay (odd weeks)',()=>{
    const want=['tretinoin','rest','tretinoin','rest','tretinoin','rest',null];
    pms.forEach(k=>{const got=NK(pl[k]).key,w=want[wd(k)];const sat=wkOf(k)%2===0?['bha','acid']:['mask'];
      assert.ok(w?got===w:sat.includes(got),`${k} ${W[wd(k)]}: ${got}: ${pl[k].map(nm).join(' > ')}`);});});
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
  // (the One Step Peel left this rule on 2026-12-11: its maker sells it as a
  // buffered leave-on for once or twice a day — an acid toner's night)
  t('no peel (bar the One Step, a daily leave-on) next to a retinoid night',()=>pms.forEach(k=>{const l=pl[k];if(!l.some(p=>/peel/i.test(p.genericName+' '+(p.brandName||''))&&!/one step peel/i.test(p.genericName+' '+(p.brandName||''))))return;
    [-1,1].forEach(n=>{const o=pl[`${addDay(k.slice(0,10),n)}:pm`]||[];assert.ok(!o.some(p=>DT(p)==='retinoid'),`${k}: retinoid ${n}`);});}));
  // one night each side, not two (his call, 2026-12-11: "giving up so much
  // tretinoin and BHA is expensive"): a retinoid two nights before is ~48 h
  t('a wash-off peel never the night before or the night after a retinoid',()=>pms.forEach(k=>{const l=pl[k];if(!l.some(p=>/peeling solution|gel peel/i.test(p.genericName+' '+(p.brandName||''))))return;
    [-1,1].forEach(n=>{const o=pl[`${addDay(k.slice(0,10),n)}:pm`]||[];assert.ok(!o.some(p=>DT(p)==='retinoid'),`${k}: retinoid ${n>0?'the night after':'the night before'}`);});}));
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
  // (niacinamide every morning until his BHA week, 2026-12-07: then two)
  t('mornings: a wash, moisturizer and sunscreen every day (and niacinamide, before the BHA week); never two of azelaic / vitamin C / BHA',()=>ams.forEach(k=>{const l=pl[k];const T=l.map(DT);
    [...(week==='bha'?[]:['niacinamide']),'moisturizer','spf'].forEach(x=>assert.ok(T.includes(x),`${k}: no ${x}`));assert.ok(T.includes('cleanser')||T.includes('cleanser_oil'),`${k}: no wash`);
    const n=[l.some(aze),T.includes('vitc'),l.some(p=>leaveAcid(p))].filter(Boolean).length;assert.ok(n<=1,`${k}: ${l.map(nm).join(' > ')}`);}));
  // Vitamin C: before the BHA week none after either night; since then
  // (2026-12-07) vitamin C goes the morning after tretinoin — the standard
  // pairing — and after an acid night only the gentle derivative does: the
  // October redness came from strong vitamin C after an exfoliant night.
  t('the morning after an acid or retinoid night: no acid; strong vitamin C never after an acid night; after an acid night no azelaic either',()=>ams.forEach(k=>{const prev=keys.find(x=>x===`${addDay(k.slice(0,10),-1)}:pm`);if(!prev)return;
    const strong=pl[prev].filter(p=>get('isStrongEveningStep')(p));if(!strong.length)return;const l=pl[k];const acidN=strong.some(get('isAcidEveningStep'));
    l.forEach(p=>{assert.ok(!(AG(p).includes('acid-exfoliant')&&!get('isRinseOffProduct')(p)),`${k}: ${nm(p)} after ${strong.map(nm)}`);
      const okVitC=week==='bha'&&(acidN?get('isVitaminCDerivative')(p):true);assert.ok(DT(p)!=='vitc'||okVitC,`${k}: vitamin C after ${strong.map(nm)}`);});
    if(strong.some(get('isAcidEveningStep')))assert.ok(!l.some(aze),`${k}: azelaic after an acid night`);}));
  t('no L-ascorbic vitamin C on the morning of a leave-on acid evening (the October redness: acid and vitamin C the same day)',()=>ams.forEach(k=>{const ev=pl[k.slice(0,10)+':pm'];if(!ev||!ev.some(leaveAcid))return;
    assert.ok(!pl[k].some(p=>DT(p)==='vitc'&&!get('isVitaminCDerivative')(p)),k);}));
  t('a leave-on acid morning washes with a gentle cleanser',()=>ams.forEach(k=>{const l=pl[k];if(!l.some(p=>leaveAcid(p)))return;
    l.filter(p=>['cleanser','cleanser_oil'].includes(DT(p))).forEach(p=>assert.strictEqual(AG(p).length,0,`${k}: ${nm(p)}`));}));
  t('no session over the step cap (lip and sunscreen don\'t count)',()=>keys.forEach(k=>assert.ok(pl[k].filter(p=>get('countsTowardCap')(p)).length<=get('SESSION_CAP'),`${k}: ${pl[k].length}`)));
  if(week==='bha'){
    // the BHA week (2026-12-07, his choice): tretinoin Sun/Tue/Thu, BHA
    // Mon/Wed between them, Friday rest, Saturday the AHA or a clay mask;
    // mornings one active each. Rules from how skin copes with it:
    const wkB=k=>Math.floor((new Date(k.slice(0,10)+'T12:00')-new Date('2026-12-07T12:00'))/864e5/7);
    const exfAcid=p=>!aze(p)&&(acidWash(p)||AG(p).includes('acid-exfoliant'));
    const acidEve=l=>l.some(p=>exfAcid(p)&&!['cleanser','cleanser_oil'].includes(DT(p)));
    const hay=p=>p.genericName+' '+(p.brandName||'');
    const nia10=p=>/niacinamide 10%/i.test(hay(p));const lasc=p=>DT(p)==='vitc'&&!get('isVitaminCDerivative')(p);const vitc=p=>DT(p)==='vitc';
    // a strong peel's quiet nights (2026-12-11, cut to one each side the
    // same day: "giving up so much tretinoin and BHA is expensive"): the
    // night before and the night after go without a retinoid or another acid
    // (beyond the planned window too: the engine's own turn decides)
    // 2026-12-18 (independent review; Israel: "1 and 2 — yes"): every peel,
    // the One Step too, with two quiet nights after it and the Wednesday and
    // Thursday before it (the Friday is the rest it always is)
    const peel=p=>get('isStrongPeel')(p);const peelAny=p=>get('isPeelProduct')(p);
    const peelEve=d=>(pl[`${d}:pm`]||[]).some(peelAny)||get('peelNightOn')(prof.products,prof.procedures,d);
    const quiet=d=>[-2,-1,1,2,3].some(n=>peelEve(addDay(d,n)));
    t('the evenings follow the week: Sun/Tue/Thu tretinoin · Mon/Wed BHA (the Monday after an AHA Saturday a mild toner) · Fri rest · Sat the AHA (even weeks) or a clay mask (odd weeks); around a peel, rest',()=>{
      const want=['tretinoin','bha','tretinoin','bha','tretinoin','rest',null];
      pms.forEach(k=>{const got=NK(pl[k]).key;const w=quiet(k.slice(0,10))&&wd(k)!==6?'rest':want[wd(k)];const sat=wkB(k)%2===0?['acid']:['mask'];
        // (one Tuesday in four the La Roche-Posay retinol takes tretinoin's place, 2026-12-11)
        // (and since 2026-12-17 the Monday after an AHA Saturday is a mild toner, the Some By Mi or the COSRX, in turn: acid for acid)
        const wedToner=wd(k)===1&&w==='bha'&&got==='acid'&&pl[k].some(p=>/some by mi|miracle toner|aha\/bha clarifying/i.test(p.genericName+' '+(p.brandName||'')));
        // (and since 2026-12-18 one Wednesday in four is the Microfoliant's, the BHA's place)
        const wedMicro=wd(k)===3&&w==='bha'&&got==='acid'&&pl[k].some(p=>/microfoliant/i.test(p.genericName+' '+(p.brandName||'')));
        // (and since the peel's quiet days, 2026-12-18, the Wednesday after a peel is the COSRX, a mild toner for skin coming back)
        const wedCosrx=wd(k)===3&&w==='bha'&&got==='acid'&&peelEve(addDay(k.slice(0,10),-4))&&pl[k].some(p=>/aha\/bha clarifying/i.test(p.genericName+' '+(p.brandName||'')));
        assert.ok(w?got===w||wd(k)===2&&w==='tretinoin'&&got==='retinol'||wedToner||wedMicro||wedCosrx:sat.includes(got),`${k} ${W[wd(k)]}: ${got}: ${pl[k].map(nm).join(' > ')}`);});});
    // 2026-12-17 ("put them in the monthly scale"): every acid toner and both
    // acid washes come up at least once in any 30 days; the BHA keeps at
    // least six evenings in any four weeks (two Wednesdays went to the toners)
    t('the monthly scale: the Glycolic 7%, the COSRX toner, the Some By Mi, the Cetaphil SA and the Caudalie gel and the Microfoliant each at least once in any 30 days; the BHA at least 3 leave-on evenings in any 28, 4 with the Microfoliant',()=>{
      if(!prof.products.some(p=>/cetaphil/i.test(p.brandName||'')&&(p.fixedDays||[]).length))return; // a plan built before Dec 17
      const days=[...new Set(keys.map(k=>k.slice(0,10)))].sort().filter(d=>d>='2026-12-17');
      const has=(re,from,n)=>days.filter(d=>d>=from&&d<addDay(from,n)).some(d=>[`${d}:am`,`${d}:pm`].some(k=>(pl[k]||[]).some(p=>re.test(p.genericName+' '+(p.brandName||'')))));
      const want=[/glycolic acid 7%/i,/aha\/bha clarifying/i,/some by mi|miracle toner/i,/cetaphil/i,/vinopure purifying gel/i,/microfoliant/i].filter(re=>prof.products.some(p=>p.scheduled&&re.test(p.genericName+' '+(p.brandName||''))));
      for(let i=0;i+30<=days.length;i++)want.forEach(re=>assert.ok(has(re,days[i],30),`${re} not between ${days[i]} and ${addDay(days[i],29)}`));
      // (since 2026-12-18 one of them is the Microfoliant's — salicylic too, in a rinse-off; and the peel's quiet days
      // took two acid evenings in four weeks: of the three ways to share the six left, Israel's pick — the serum out,
      // the COSRX to the Wednesday after the peel, the Paula's three: three leave-on BHA evenings at least, four with the Microfoliant)
      const micro=l=>l.some(p=>/microfoliant/i.test(p.genericName+' '+(p.brandName||'')));
      for(let i=0;i+28<=days.length;i++){const ev=days.slice(i,i+28).map(d=>pl[`${d}:pm`]||[]);const n=ev.filter(l=>NK(l).key==='bha').length,m=ev.filter(micro).length;
        assert.ok(n+m>=4&&n>=3,`${days[i]}: ${n} BHA evenings and ${m} Microfoliant in 28 days`);}});
    t('the Vinopure salicylic serum is off the schedule (Israel\'s pick, 2026-12-18) and in no session',()=>{const se=p=>/blemish control salicylic/i.test(hay(p));
      if(!prof.products.some(p=>se(p)&&p.serumOut))return; // a plan built before Dec 18
      prof.products.filter(se).forEach(p=>assert.strictEqual(p.scheduled,false,hay(p)));keys.forEach(k=>assert.ok(!pl[k].some(se),k));});
    // 2026-12-18 ("the powder exfoliant should be part of the monthly routine"): its evening, rules from how skin copes
    t('the Microfoliant: once in any 28 days at most, a Wednesday after a clay Saturday — never in a week with an AHA Saturday or a toner Monday; after the wash, nothing acid or retinoid with it, a hydrating layer after it; the next morning no acid wash, azelaic or strong vitamin C; Saturday not a strong peel',()=>{
      const micro=l=>l.some(p=>/microfoliant/i.test(hay(p)));const days=[...new Set(keys.map(k=>k.slice(0,10)))].sort();
      const mk=pms.filter(k=>micro(pl[k]));const ds=mk.map(k=>k.slice(0,10));
      for(let i=1;i<ds.length;i++)assert.ok((new Date(ds[i])-new Date(ds[i-1]))/864e5>=28,ds.join(', '));
      mk.forEach(k=>{const d=k.slice(0,10),l=pl[k];assert.strictEqual(wd(k),3,`${k}: not a Wednesday`);
        const sat=pl[`${addDay(d,-4)}:pm`],mon=pl[`${addDay(d,-2)}:pm`];if(sat)assert.ok(sat.some(clay)&&!acidEve(sat),`${k}: the Saturday before was ${sat.map(nm).join(' > ')}`);
        if(mon)assert.ok(!mon.some(p=>/some by mi|miracle toner|aha\/bha clarifying/i.test(hay(p))),`${k}: a toner Monday that week`);
        const mi=l.findIndex(p=>/microfoliant/i.test(hay(p)));assert.ok(mi>0&&WASH.includes(DT(l[mi-1])),`${k}: not straight after the wash`);
        l.forEach((p,i)=>i!==mi&&assert.ok(!exfAcid(p)&&DT(p)!=='retinoid'&&!vitc(p)&&!clay(p),`${k}: ${nm(p)} with the Microfoliant`));
        assert.ok(l.slice(mi+1).some(p=>opt(p)||get('isCreamMask')(p)),`${k}: no hydrating layer after it`);
        const am=pl[`${addDay(d,1)}:am`]||[];am.forEach(p=>assert.ok(!acidWash(p)&&!aze(p)&&!lasc(p)&&!exfAcid(p),`${addDay(d,1)} am: ${nm(p)} after the Microfoliant`));
        const nsat=pl[`${addDay(d,3)}:pm`]||[];assert.ok(!nsat.some(peel),`${k}: a strong peel three days later`);});
      // and it does come: once in the first 28 days
      if(prof.products.some(p=>p.scheduled&&/microfoliant/i.test(hay(p)))&&days.length>=28)assert.ok(mk.some(k=>k.slice(0,10)<addDay(days[0],28)),'no Microfoliant in the first 28 days');
      prof.products.filter(p=>p.scheduled&&/microfoliant/i.test(hay(p))).forEach(p=>assert.ok(/in the shower/i.test(p.howTo||'')&&/skip it if/i.test(p.howTo||'')&&/lightly/i.test(p.howTo||''),p.howTo));});
    t('the Glycolic 7% never on an evening between two retinoid nights (independent review, 2026-12-17)',()=>pms.filter(k=>pl[k].some(p=>/glycolic acid 7%/i.test(p.genericName+' '+(p.brandName||'')))).forEach(k=>{const d=k.slice(0,10);
      const ret=x=>(pl[`${x}:pm`]||[]).some(p=>DT(p)==='retinoid');assert.ok(!(ret(addDay(d,-1))&&ret(addDay(d,1))),`${k}: between two retinoid nights`);}));
    t('the Monday after an acid Saturday is never the 2% BHA: a low-dose toner (independent review, 2026-12-17)',()=>{if(!prof.products.some(p=>/cetaphil/i.test(p.brandName||'')&&(p.fixedDays||[]).length))return;
      pms.filter(k=>k>='2026-12-17'&&wd(k)===6&&acidEve(pl[k])).forEach(k=>{const m=pl[`${addDay(k.slice(0,10),2)}:pm`];if(!m)return;
        m.forEach(p=>assert.ok(!/skin perfecting|paula/i.test(p.genericName+' '+(p.brandName||'')),`${addDay(k.slice(0,10),2)}: ${nm(p)} after the acid Saturday ${k.slice(0,10)}`));});});
    t('how-tos: an acid wash is instead of the everyday wash; the cream mask comes after washing, not a toner; the One Step Peel says when Sunday\'s tretinoin waits',()=>{if(!prof.products.some(p=>/cetaphil/i.test(p.brandName||'')&&(p.fixedDays||[]).length))return;
      prof.products.filter(p=>p.scheduled&&acidWash(p)).forEach(p=>assert.ok(/instead of your usual wash/i.test(p.howTo||'')&&!/just tick it/i.test(p.howTo||''),`${nm(p)}: ${p.howTo}`));
      prof.products.filter(p=>p.scheduled&&/vinohydra/i.test(p.brandName||'')).forEach(p=>assert.ok(!/after the toner/i.test(p.howTo||''),p.howTo));
      prof.products.filter(p=>p.scheduled&&/one step peel/i.test(p.genericName+' '+(p.brandName||''))).forEach(p=>assert.ok(/tretinoin/i.test(p.howTo||''),p.howTo));
      // (since 2026-12-18: two quiet nights after it, so no "tomorrow night's tretinoin")
      if(prof.products.some(p=>p.serumOut))prof.products.filter(p=>/one step peel/i.test(hay(p))).forEach(p=>assert.ok(/next two nights/.test(p.howTo||'')&&!/tomorrow night's tretinoin/i.test(p.howTo||''),p.howTo));
      prof.products.filter(p=>p.scheduled&&/tan-luxe/i.test(p.brandName||'')).forEach(p=>assert.ok(/with a pea of the gel/i.test(p.howTo||''),p.howTo));});
    // 2026-12-17 (his call: "the morning wash much more balanced — I want to finish them"):
    // the two acid washes take the mornings with no azelaic, vitamin C or leave-on acid
    t('the acid washes: mornings only, never with azelaic, vitamin C or a leave-on acid, never next to a peel; one wash a session; a skip rule in the how-to',()=>{
      keys.filter(k=>k>='2026-12-17').forEach(k=>{const l=pl[k];const w=l.filter(acidWash);if(!w.length)return;
        assert.ok(k.endsWith(':am'),`${k}: ${nm(w[0])} in the evening`);
        l.forEach(p=>assert.ok(acidWash(p)||!exfAcid(p)&&!vitc(p)&&!aze(p),`${k}: ${nm(p)} with the acid wash`));
        assert.strictEqual(l.filter(p=>WASH.includes(DT(p))).length,1,`${k}: washes`);
        const d=k.slice(0,10);[1,2].forEach(n=>assert.ok(!(pl[`${addDay(d,-n)}:pm`]||[]).some(peel),`${k}: ${n} day(s) after a strong peel`));
        // (independent review, 2026-12-17) nor a peel's own morning or the morning after any peel, the One Step too
        const anyPeel=p=>get('isPeelProduct')(p);[0,-1].forEach(n=>assert.ok(!(pl[`${addDay(d,n)}:pm`]||[]).some(anyPeel),`${k}: next to a peel (${n})`));
        // nor next to any AHA evening (independent review, 2026-12-17: AHAs irritate more than the BHA evenings he took the trade-off for)
        const aha=p=>get('isAcidEveningStep')(p)&&!get('isSalicylicLeaveOn')(p);[0,-1].forEach(n=>assert.ok(!(pl[`${addDay(d,n)}:pm`]||[]).some(aha),`${k}: next to an AHA evening (${n})`));
        // nor the morning after a self-tan (independent review, 2026-12-17: it lifts a developing tan unevenly)
        assert.ok(!(pl[`${addDay(d,-1)}:pm`]||[]).some(p=>DT(p)==='selftan'),`${k}: the morning after a self-tan`);});
      prof.products.filter(p=>p.scheduled&&acidWash(p)&&(p.fixedDays||[]).length>1).forEach(p=>assert.ok(/use the anua instead/i.test(p.howTo||''),`${nm(p)}: no skip rule`));});
    t('the morning washes are balanced: each acid wash 3–7 mornings in any 30 days, within 2 of each other, the Anua still the most-used wash',()=>{if(!prof.products.some(p=>/cetaphil/i.test(p.brandName||'')&&(p.fixedDays||[]).length>1))return;
      const days=[...new Set(keys.map(k=>k.slice(0,10)))].sort().filter(d=>d>='2026-12-17');
      for(let i=0;i+30<=days.length;i++){const win=days.slice(i,i+30);const c=re=>win.reduce((n,d)=>n+[`${d}:am`,`${d}:pm`].filter(k=>(pl[k]||[]).some(p=>re.test(p.genericName+' '+(p.brandName||'')))).length,0);
        const ce=c(/cetaphil/i),ca=c(/vinopure purifying gel/i),an=c(/anua/i);
        [ce,ca].forEach(n=>assert.ok(n>=3&&n<=7&&Math.abs(ce-ca)<=2,`${win[0]}: Cetaphil ${ce}, Caudalie ${ca}`));assert.ok(an>ce&&an>ca,`${win[0]}: Anua ${an}`);}});
    t('the mornings: one active each — azelaic Mon/Wed, gentle vitamin C Tue/Thu, Trader Joe\'s Fri, niacinamide Sat/Sun',()=>{
      const want=[nia10,aze,p=>vitc(p)&&!lasc(p),aze,p=>vitc(p)&&!lasc(p),lasc,nia10];
      // (a library without the Light On has nothing on Tue/Thu)
      const hasLightOn=prof.products.some(p=>p.scheduled!==false&&vitc(p)&&!lasc(p));
      ams.forEach(k=>{const l=pl[k];const acts=l.filter(p=>aze(p)||vitc(p)||nia10(p)||exfAcid(p)&&!['cleanser'].includes(DT(p)));
        if(!hasLightOn&&[2,4].includes(wd(k))&&!acts.length)return;
        if(!acts.length&&[-6,-5,-4,-3,-2,-1,0,1,2].some(n=>peelEve(addDay(k.slice(0,10),n))))return;
        assert.strictEqual(acts.length,1,`${k}: ${l.map(nm).join(' > ')}`);assert.ok(want[wd(k)](acts[0]),`${k} ${W[wd(k)]}: ${nm(acts[0])}`);});});
    t('never two acid evenings in a row, and every acid evening has no acid in the morning around it',()=>pms.forEach(k=>{if(!acidEve(pl[k]))return;const d=k.slice(0,10);
      const nx=pl[`${addDay(d,1)}:pm`];if(nx)assert.ok(!acidEve(nx),`${k} and the next evening`);
      // (a rinse-off acid wash is his call since 2026-12-17: it may sit next to an acid evening, never on it)
      [`${d}:am`,`${addDay(d,1)}:am`].forEach(m=>(pl[m]||[]).forEach(p=>assert.ok(!(exfAcid(p)&&!acidWash(p))&&!lasc(p),`${m}: ${nm(p)}`)));}));
    t('azelaic and strong vitamin C never the morning after an acid evening',()=>ams.forEach(k=>{const prev=pl[`${addDay(k.slice(0,10),-1)}:pm`];if(!prev||!acidEve(prev))return;
      pl[k].forEach(p=>assert.ok(!aze(p)&&!lasc(p),`${k}: ${nm(p)}`));}));
    t('the self-tan once a fortnight at most, only after a clay mask',()=>{const on=pms.filter(k=>pl[k].some(p=>DT(p)==='selftan'));
      on.forEach(k=>assert.ok(pl[k].some(clay),`${k}: ${pl[k].map(nm).join(' > ')}`));for(let i=1;i<on.length;i++)assert.ok((new Date(on[i].slice(0,10))-new Date(on[i-1].slice(0,10)))/864e5>=14,on.join(', '));});
    t('every peel, the One Step too (independent review, 2026-12-18): the Wednesday and Thursday before it and the two nights after it without a retinoid, acid or clay; tretinoin back on the Tuesday; from the Thursday morning to the Monday morning no azelaic, vitamin C, leave-on acid or acid wash; the two mornings after it a wash and no niacinamide 10%',()=>pms.filter(k=>pl[k].some(peelAny)).forEach(k=>{const d=k.slice(0,10);
      [-3,-2,-1,1,2].forEach(n=>(pl[`${addDay(d,n)}:pm`]||[]).forEach(p=>assert.ok(DT(p)!=='retinoid'&&!(exfAcid(p)&&!['cleanser'].includes(DT(p)))&&!acidWash(p)&&!clay(p),`${addDay(d,n)}: ${nm(p)} near the peel on ${d}`)));
      [-2,-1,0,1,2].forEach(n=>(pl[`${addDay(d,n)}:am`]||[]).forEach(p=>assert.ok(!aze(p)&&!vitc(p)&&!acidWash(p)&&!(exfAcid(p)&&!['cleanser'].includes(DT(p))),`${addDay(d,n)} am: ${nm(p)} around the peel on ${d}`)));
      [1,2].forEach(n=>{const m=pl[`${addDay(d,n)}:am`];if(!m)return;m.forEach(p=>assert.ok(!nia10(p),`${addDay(d,n)} am: ${nm(p)} after the peel`));assert.ok(m.some(p=>DT(p)==='cleanser'),`${addDay(d,n)} am: no wash`);});
      // (fourth review: and through the week after it, to the Friday, no azelaic and no vitamin C — the barrier is back around day 7)
      [1,2,3,4,5,6].forEach(n=>(pl[`${addDay(d,n)}:am`]||[]).forEach(p=>assert.ok(!aze(p)&&!vitc(p),`${addDay(d,n)} am: ${nm(p)} in the week after the peel on ${d}`)));
      const tue=pl[`${addDay(d,3)}:pm`];if(tue&&wd(`${addDay(d,3)}:pm`)===2)assert.ok(['tretinoin','retinol'].includes(NK(tue).key),`${addDay(d,3)}: ${tue.map(nm).join(' > ')}`);}));
    // second independent review, 2026-12-18: the shaving and patch-test rules
    // reach him in time — the two days before a peel and its own day say so
    t('a peel is announced from two days ahead (patch test the first time, no shaving the day before or the day itself), and not earlier',()=>{const days=[...new Set(keys.map(k=>k.slice(0,10)))].sort();const pmFor=d=>pl[`${d}:pm`];
      pms.filter(k=>pl[k].some(peelAny)).forEach(k=>{const d=k.slice(0,10);
        [[0,/no shaving today/i],[1,/no shaving today or tomorrow/i],[2,/patch-test.*no shaving tomorrow/i]].forEach(([n,re])=>{const ds=addDay(d,-n);if(ds<days[0])return;
          const h=get('peelHeadsUp')(pmFor,ds,days[0],[]);assert.ok(h&&h.inDays===n,`${ds}: ${JSON.stringify(h)}`);assert.ok(re.test(Object.values(get('peelHeadsUpText')(h)).join(' ')),ds);});
        // (third review: and the two days after it, no blade shave — the outer layer is thin for 24–48 h)
        [[1,/no blade shave today/i],[2,/no blade shave yet/i]].forEach(([n,re])=>{const ds=addDay(d,n);if(ds>days[days.length-1])return;
          const h=get('peelHeadsUp')(pmFor,ds,days[0],[]);assert.ok(h&&h.inDays===-n,`${ds}: ${JSON.stringify(h)}`);assert.ok(re.test(get('peelHeadsUpText')(h).body),ds);});
        assert.strictEqual(get('peelHeadsUp')(pmFor,addDay(d,1),days[0],[{date:d,session:'pm',productId:pl[k].find(peelAny).id,skipped:true}]),null,'a skipped peel leaves no after-notice');
        const early=addDay(d,-3);if(early>=days[0]&&!pms.some(q=>pl[q].some(peelAny)&&[0,1,2].some(n=>addDay(early,n)===q.slice(0,10))))assert.strictEqual(get('peelHeadsUp')(pmFor,early,days[0],[]),null,early);});});
    t('the how-tos say it when he reads it: every peel the two quiet nights after it; the azelaic on completely dry skin, the gel underneath if it still tickles',()=>{if(!prof.products.some(p=>p.serumOut))return; // a plan built before Dec 18
      prof.products.filter(p=>p.scheduled&&peelAny(p)).forEach(p=>assert.ok(/no tretinoin or other acid for the next two nights/i.test(p.howTo||''),hay(p)+': '+p.howTo));
      prof.products.filter(p=>p.scheduled&&aze(p)).forEach(p=>assert.ok(/completely dry/i.test(p.howTo||'')&&/gel/i.test(p.howTo||'')&&/shaved/i.test(p.howTo||''),p.howTo));
      // (fourth review: he shaves after his morning wash every day — the Microfoliant can't ask him to skip it on a shaved day, and the vitamin C waits after a shave)
      prof.products.filter(p=>p.scheduled&&/microfoliant/i.test(hay(p))).forEach(p=>assert.ok(!/you shaved today/i.test(p.howTo||'')&&/razor burn/i.test(p.howTo||''),p.howTo));
      prof.products.filter(p=>p.scheduled&&vitc(p)).forEach(p=>assert.ok(/shaved/i.test(p.howTo||''),hay(p)+': '+p.howTo));});
    t('a Microfoliant evening is announced from the morning: a trimmer, or no blade',()=>pms.filter(k=>pl[k].some(p=>/microfoliant/i.test(hay(p)))).forEach(k=>{const d=k.slice(0,10);
      const h=get('microfoliantHeadsUp')(pl[k],[],d,d);assert.ok(h&&/trimmer/i.test(h.body)&&/no blade/i.test(h.body),k);
      assert.strictEqual(get('microfoliantHeadsUp')(pl[k],[{date:d,session:'pm',productId:pl[k].find(p=>/microfoliant/i.test(hay(p))).id,done:true}],d,d),null,'done: no notice');}));
    t('the Wednesday after a peel is the COSRX, a mild toner for skin coming back (Israel\'s pick, 2026-12-18)',()=>{if(!prof.products.some(p=>p.scheduled&&/aha\/bha clarifying/i.test(hay(p))))return;
      pms.filter(k=>pl[k].some(peelAny)).forEach(k=>{const w=pl[`${addDay(k.slice(0,10),4)}:pm`];if(w)assert.ok(w.some(p=>/aha\/bha clarifying/i.test(hay(p))),`${addDay(k.slice(0,10),4)}: ${w.map(nm).join(' > ')}`);});});
    t('a strong peel night gets the cream mask after the rinse (kept off the evening before so its spacing allows it)',()=>{const cm=p=>get('isCreamMask')(p);if(!prof.products.some(p=>p.scheduled&&cm(p)))return;
      pms.filter(k=>pl[k].some(peel)).forEach(k=>assert.ok(pl[k].some(cm),`${k}: ${pl[k].map(nm).join(' > ')}`));});
    // (the One Step Peel had no quiet days from 2026-12-11 to 12-18; since then it has a peel's — see above)
    t('one rest evening a week, the Friday',()=>pms.filter(k=>wd(k)===5).forEach(k=>assert.ok(!pl[k].some(p=>DT(p)==='retinoid'||exfAcid(p)||clay(p)||vitc(p)),k)));
    t('niacinamide once a day: no niacinamide essence on an evening whose morning had the niacinamide serum',()=>pms.forEach(k=>{const am=pl[k.slice(0,10)+':am']||[];if(!am.some(nia10))return;
      pl[k].forEach(p=>assert.ok(!(opt(p)&&[...get('keyActivesOf')(p)].some(a=>/niacinamide/i.test(a))),`${k}: ${nm(p)}`));}));
    t('the how-tos fit this week: tretinoin\'s skip rule names tomorrow morning\'s active, azelaic doesn\'t wait for a niacinamide that isn\'t there, the self-tans name tretinoin',()=>{
      const sched=prof.products.filter(p=>p.scheduled!==false&&typeof p.howTo==='string');
      sched.filter(p=>DT(p)==='retinoid').forEach(p=>assert.ok(/tomorrow morning/i.test(p.howTo),p.howTo));
      sched.filter(aze).forEach(p=>assert.ok(!/niacinamide/i.test(p.howTo),p.howTo));
      sched.filter(p=>DT(p)==='selftan').forEach(p=>assert.ok(/tretinoin/i.test(p.howTo),hay(p)+': '+p.howTo));});
    t('the water gel every morning and evening; the Purito cream never',()=>keys.forEach(k=>{assert.ok(pl[k].some(p=>/red bean water gel/i.test(hay(p))),k);assert.ok(!pl[k].some(p=>/purito|bamboo panthenol/i.test(hay(p))),k);}));
  }
  if(week==='rest'){
    // the independent review's load rules (2026-12-05), from how skin on
    // tretinoin copes: real rest nights, no hard nights back to back, one
    // exfoliating acid a week besides azelaic, nothing acidic on an
    // azelaic day, vitamin C only in the morning
    const exfAcid=p=>!aze(p)&&(acidWash(p)||AG(p).includes('acid-exfoliant'));
    const hard=l=>l.some(p=>DT(p)==='retinoid'||exfAcid(p)||clay(p)||DT(p)==='cleanser_oil');
    const rest=l=>!hard(l)&&!l.some(p=>DT(p)==='vitc');
    const weeks=[...new Set(keys.map(wkOf))].filter(w=>w>=0&&keys.filter(k=>wkOf(k)===w).length===14);
    t('three real rest evenings every week (no retinoid, acid, acid wash, clay, oil or vitamin C)',()=>weeks.forEach(w=>{const n=pms.filter(k=>wkOf(k)===w&&rest(pl[k])).length;assert.ok(n>=3,`week ${w}: ${n}`);}));
    t('never two hard evenings in a row — only Saturday into Sunday\'s tretinoin',()=>pms.forEach(k=>{const nx=`${addDay(k.slice(0,10),1)}:pm`;if(!pl[nx]||wd(k)===6)return;assert.ok(!(hard(pl[k])&&hard(pl[nx])),`${k} and ${nx}`);}));
    t('at most one exfoliating acid a week besides azelaic (leave-on, wash-off or in the wash, morning or evening)',()=>weeks.forEach(w=>{const n=keys.filter(k=>wkOf(k)===w&&pl[k].some(exfAcid));assert.ok(n.length<=1,`week ${w}: ${n.join(', ')}`);}));
    t('nothing acidic besides the azelaic on an azelaic day — not in the wash, not in the evening, no vitamin C',()=>ams.filter(k=>pl[k].some(aze)).forEach(k=>{const day=[k,k.slice(0,10)+':pm'].filter(x=>pl[x]);
      day.forEach(x=>pl[x].forEach(p=>assert.ok(!exfAcid(p)&&DT(p)!=='vitc',`${x}: ${nm(p)}`)));}));
    t('vitamin C only in the morning, two mornings a week, and from Friday evening to Sunday morning nothing active',()=>{pms.forEach(k=>assert.ok(!pl[k].some(p=>DT(p)==='vitc'),k));weeks.forEach(w=>{const n=ams.filter(k=>wkOf(k)===w&&pl[k].some(p=>DT(p)==='vitc')).length;assert.ok(n>=2,`week ${w}: ${n}`);});
      ams.filter(k=>wd(k)===6).forEach(k=>assert.ok(!pl[k].some(p=>DT(p)==='vitc'||aze(p)||exfAcid(p)),k));});
    t('off the schedule while on tretinoin three nights: the OTC retinol, the cleansing oil, the Microfoliant and the peels',()=>keys.forEach(k=>pl[k].forEach(p=>assert.ok(!(DT(p)==='cleanser_oil'||DT(p)==='retinoid'&&!/tretinoin|ret-avit|retinoid cream/i.test(p.genericName+' '+(p.brandName||''))||/microfoliant|\bpeel\b/i.test(p.genericName+' '+(p.brandName||''))),`${k}: ${nm(p)}`))));
    t('no face self-tan the evening before an acid or clay evening (it would come off patchy)',()=>pms.forEach(k=>{if(!pl[k].some(p=>DT(p)==='selftan'))return;const nx=pl[`${addDay(k.slice(0,10),1)}:pm`]||[];
      assert.ok(!nx.some(p=>exfAcid(p)||clay(p)),k);}));
    t('a vitamin C morning after the toner says to wait until it has dried',()=>ams.forEach(k=>{const l=pl[k];const v=l.findIndex(p=>DT(p)==='vitc');if(v<1||DT(l[v-1])!=='toner')return;
      const tip=get('stepTip')(l[v-1],l[v]);assert.ok(tip&&tip.lines.some(x=>/wait/i.test(x)),k);}));
    t('every rest evening has one hydrating layer',()=>pms.filter(k=>rest(pl[k])).forEach(k=>assert.ok(pl[k].some(p=>opt(p)&&DT(p)!=='toner'),`${k}: ${pl[k].map(nm).join(' > ')}`)));
  }
  return pl;
};
function addDay(ds,n){const d=new Date(ds+'T12:00');d.setDate(d.getDate()+n);return d.toISOString().slice(0,10);}
// his Dec 5 report: the rest week as it was built (a regression of the
// rest-week migration; from Dec 7 the BHA week below takes over)
const rep=['/home/claude/data8/report.txt','/home/claude/data7/report.txt','/home/claude/data6/report.txt'].find(f=>fs.existsSync(f));
// from the day after the report (what's past is what he did — his own swaps
// included — not the plan), and never before the new week began
const repData=rep&&JSON.parse(fs.readFileSync(rep,'utf8'));
const startDay=(()=>{if(!repData)return [2026,11,2];const d=new Date(String(repData.capturedAt||'2026-12-01').slice(0,10)+'T12:00');d.setDate(d.getDate()+1);if(d<new Date('2026-12-02T12:00'))return [2026,11,2];return [d.getFullYear(),d.getMonth(),d.getDate()];})();
if(rep){const get=load(startDay);const prof=get('applyMigrations')(repData.profile);
  const pl=review(`his Dec 5 report (the rest week), 6 weeks from ${startDay[0]}-${startDay[1]+1}-${startDay[2]}`,get,prof,42,{week:'rest'});
  const DT=get('detectType'),aze=get('isAzelaic'),leaveAcid=get('isLeaveOnAcid'),salic=get('isSalicylicLeaveOn');
  const keys=Object.keys(pl).sort();const wd=k=>new Date(k.slice(0,10)+'T12:00').getDay();
  const wkOf=k=>Math.floor((new Date(k.slice(0,10)+'T12:00')-new Date('2026-12-06T12:00'))/864e5/7);
  t('every week: tretinoin Sun/Tue/Thu, azelaic Mon/Wed/Fri mornings, vitamin C Tue/Thu mornings; the Saturday acid alternates the BHA and the glycolic',()=>{
    const sat=[];for(let w=0;w<5;w++){const wk=keys.filter(k=>wkOf(k)===w);
      const on=(f)=>wk.filter(k=>pl[k].some(f)).map(k=>W[wd(k)]+' '+k.slice(11));
      assert.deepStrictEqual(on(p=>DT(p)==='retinoid'),['Sun pm','Tue pm','Thu pm'],'tretinoin wk'+w);
      assert.deepStrictEqual(on(aze),['Mon am','Wed am','Fri am'],'azelaic wk'+w);assert.deepStrictEqual(on(p=>DT(p)==='vitc'),['Tue am','Thu am'],'vit C wk'+w);
      const a=wk.filter(k=>k.endsWith(':pm')).flatMap(k=>pl[k].filter(p=>get('isAcidNightStep')(p)));
      if(w%2===0){assert.strictEqual(a.length,1,'acid wk'+w);sat.push(salic(a[0])?'bha':'other');}else assert.strictEqual(a.length,0,'acid wk'+w);}
    for(let i=1;i<sat.length;i++)assert.notStrictEqual(sat[i],sat[i-1],sat.join(' '));assert.strictEqual(sat[0],'bha');});
  t('Paula\'s BHA only on Saturday evenings; the Vinopure serum, COSRX, Some By Mi and the retinol not at all',()=>keys.forEach(k=>pl[k].forEach(p=>{const h=p.genericName+' '+(p.brandName||'');
    if(/paula/i.test(h))assert.ok(k.endsWith(':pm')&&wd(k)===6,k);assert.ok(!/vinopure blemish|aha\/bha clarifying|miracle toner|retinol b3/i.test(h),k+' '+h);})));
  t('the soothing toner every morning (it no longer sits out after an evening that used it)',()=>{
    keys.filter(k=>k.endsWith(':am')).forEach(k=>assert.ok(pl[k].some(p=>DT(p)==='toner'),k));});
  t('the rest-week migration: plan entry, fixed days moved, paused marked, idempotent, his own settings kept',()=>{const M=get('MIGRATIONS').find(m=>m.id==='rest_week_v1');
    const r0=JSON.parse(fs.readFileSync(rep,'utf8')).profile;const raw=get('applyMigrations')({...r0,migrations:(r0.migrations||[]).concat(['rest_week_v1'])});const once=M.apply(raw);assert.strictEqual(M.apply(once),once);
    assert.ok(once.procedures.some(x=>x.plan==='restWeek'&&x.date==='2026-12-06'));
    const by=re=>once.products.find(p=>re.test(p.genericName+' '+(p.brandName||'')));
    assert.deepStrictEqual(get('fixedDaysOf')(by(/trader joe's vitamin c/i)),[{weekday:2,session:'am'},{weekday:4,session:'am'}]);
    assert.ok(by(/paula/i).session==='pm'&&!get('fixedDaysOf')(by(/paula/i)).length&&/hot shower/.test(by(/paula/i).howTo));
    [/retinol b3/i,/cleansing oil/i,/vinopure blemish/i,/microfoliant/i,/one step peel/i].forEach(re=>{const p=by(re);assert.ok(p&&p.scheduled===false&&p.restWeekPaused,String(re));});
    assert.ok(by(/glycolic acid 7%/i).scheduled!==false);
    const own={products:[{id:35,genericName:'Skin Perfecting 2% BHA Liquid Exfoliant',brandName:"Paula's Choice",session:'am',scheduled:true,fixedDays:[{weekday:2,session:'am'}],howTo:'mine'}],procedures:[]};
    const o=M.apply(own).products[0];assert.deepStrictEqual(o.fixedDays,[{weekday:2,session:'am'}]);assert.strictEqual(o.howTo,'mine');assert.doesNotThrow(()=>M.apply({}));});
  t('the how-tos after the rest-week review: no overnight cream mask under the cream, azelaic once the niacinamide has dried, clay rinsed off without rubbing, evening acids say when to skip',()=>{
    const pr=get('applyMigrations')(JSON.parse(fs.readFileSync(rep,'utf8')).profile);const sched=pr.products.filter(p=>p.scheduled!==false&&typeof p.howTo==='string');const hay=p=>p.genericName+' '+(p.brandName||'');
    sched.filter(p=>get('isCreamMask')(p)).forEach(p=>assert.ok(!/overnight|wipe/i.test(p.howTo)&&/cream/i.test(p.howTo)&&/no rubbing/i.test(p.howTo),p.howTo));
    sched.filter(p=>DT(p)==='selftan').forEach(p=>assert.ok(/brows/i.test(p.howTo),hay(p)+': '+p.howTo));
    sched.filter(aze).forEach(p=>assert.ok(/has dried/i.test(p.howTo),p.howTo));
    sched.filter(p=>get('isWashOffMask')(p)).forEach(p=>assert.ok(!/massag|small circles/i.test(p.howTo),hay(p)+': '+p.howTo));
    sched.filter(p=>leaveAcid(p)&&!aze(p)).forEach(p=>assert.ok(/skip it if/i.test(p.howTo),hay(p)+': '+p.howTo));
    // the re-review: tretinoin and vitamin C say when to skip; sunscreen in a measurable amount
    sched.filter(p=>DT(p)==='retinoid'||DT(p)==='vitc').forEach(p=>assert.ok(/skip/i.test(p.howTo),hay(p)+': '+p.howTo));
    sched.filter(p=>DT(p)==='spf').forEach(p=>assert.ok(/ml/.test(p.howTo)&&!/finger/.test(p.howTo),p.howTo));
    const M=get('MIGRATIONS').find(m=>m.id==='review_howtos_2026_12_05_v2');assert.strictEqual(M.apply(pr),pr);
    const own={products:[{id:30,genericName:'Glycolic Acid 7% Toning Solution',brandName:'The Ordinary',howTo:'mine'}]};assert.strictEqual(M.apply(own).products[0].howTo,'mine');});
  const g4=load([2026,11,4]);t('before Dec 5 the rest-week migration does nothing',()=>{const raw=JSON.parse(fs.readFileSync(rep,'utf8')).profile;assert.strictEqual(g4('MIGRATIONS').find(m=>m.id==='rest_week_v1').apply(raw),raw);});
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
// his Dec 7 report: the BHA week
const rep9=['/home/claude/data9/report.txt'].find(f=>fs.existsSync(f));
if(rep9){const r9=JSON.parse(fs.readFileSync(rep9,'utf8'));const sd=(()=>{const d=new Date(String(r9.capturedAt).slice(0,10)+'T12:00');d.setDate(d.getDate()+1);return [d.getFullYear(),d.getMonth(),d.getDate()];})();
  const get=load(sd);const prof=get('applyMigrations')(r9.profile);const DT=get('detectType');
  const pl=review(`his Dec 7 report (the BHA week), 6 weeks from ${sd[0]}-${sd[1]+1}-${sd[2]}`,get,prof,42,{week:'bha'});
  const hay=p=>p.genericName+' '+(p.brandName||'');
  t('a skipped step waits for its own day — it never comes back the next day (the self-tan pushed Sunday\'s tretinoin out)',()=>{
    const B=get('buildSessionSchedule'),ep=get('computeEpoch')(prof.products,'pm'),to=addDay(get('todayStr')(),20),cap=get('SESSION_CAP');
    const base=B(prof.products,prof.logs,'pm',ep,to,cap,prof.pins,prof.procedures);
    Object.keys(base).filter(d=>d>=get('todayStr')()).sort().slice(0,14).forEach(d=>{(base[d]||[]).forEach(e=>{const p=prof.products.find(q=>q.id===e.productId);if(!p||['cleanser','moisturizer','lip','toner'].includes(DT(p)))return;
      const sk=B(prof.products,[...prof.logs,{id:Math.random(),date:d,session:'pm',productId:p.id,done:false,skipped:true}],'pm',ep,to,cap,prof.pins,prof.procedures);
      const nx=addDay(d,1);assert.deepStrictEqual((sk[nx]||[]).map(x=>x.productId),(base[nx]||[]).map(x=>x.productId),`skipping ${hay(p)} on ${d} changed ${nx}`);});});});
  t('the BHA-week migration: plan entry, fixed days, frequencies, paused Purito, idempotent, his own settings kept',()=>{const M=get('MIGRATIONS').find(m=>m.id==='bha_week_v1');
    const raw=get('applyMigrations')({...r9.profile,migrations:(r9.profile.migrations||[]).concat(['bha_week_v1'])});const once=M.apply(raw);assert.strictEqual(M.apply(once),once);
    assert.ok(once.procedures.some(x=>x.plan==='bhaWeek'&&x.date==='2026-12-07'));const by=re=>once.products.find(p=>re.test(hay(p)));const F=get('fixedDaysOf');
    assert.deepStrictEqual(F(by(/trader joe's vitamin c/i)),[{weekday:5,session:'am'}]);assert.deepStrictEqual(F(by(/light on/i)),[{weekday:2,session:'am'},{weekday:4,session:'am'}]);assert.ok(by(/light on/i).scheduled);
    assert.deepStrictEqual(F(by(/azelaic/i)),[{weekday:1,session:'am'},{weekday:3,session:'am'}]);assert.deepStrictEqual(F(by(/niacinamide 10%/i)),[{weekday:6,session:'am'},{weekday:0,session:'am'}]);
    assert.ok(by(/purito/i).scheduled===false&&by(/purito/i).bhaWeekPaused);assert.strictEqual(by(/red bean water gel/i).session,'both');assert.strictEqual(by(/paula/i).frequency,'twice-weekly');
    once.products.filter(p=>DT(p)==='selftan').forEach(p=>assert.strictEqual(p.frequency,'bi-weekly'));assert.ok(!/niacinamide/i.test(by(/light on/i).howTo)&&!/niacinamide/i.test(by(/azelaic/i).howTo));
    const own={products:[{id:'azelaic-acid-20-v1',genericName:'Azelaic Acid 20%',brandName:'Azelaic acid 20%',session:'am',scheduled:true,fixedDays:[{weekday:2,session:'am'}]}],procedures:[]};
    assert.deepStrictEqual(M.apply(own).products[0].fixedDays,[{weekday:2,session:'am'}]);assert.doesNotThrow(()=>M.apply({}));});
  const g6=load([2026,11,6]);t('before Dec 7 the BHA-week migration does nothing',()=>assert.strictEqual(g6('MIGRATIONS').find(m=>m.id==='bha_week_v1').apply(r9.profile),r9.profile));
}
// his Dec 10 report: the Light On is gone (only for the trip)
const rep10=['/home/claude/data10/report.txt'].find(f=>fs.existsSync(f));
if(rep10){const r10=JSON.parse(fs.readFileSync(rep10,'utf8'));const get=load([2026,11,11]);const prof=get('applyMigrations')(r10.profile);
  const pl=review('his Dec 10 report (the BHA week without the Light On), 6 weeks from 2026-12-11',get,prof,42,{week:'bha'});
  const hay=p=>p.genericName+' '+(p.brandName||'');const DT=get('detectType');
  t('the Light On: out of the routine, kept in history with this morning counted; no strong vitamin C on the mornings it left',()=>{
    assert.ok(!prof.products.some(p=>/light on/i.test(hay(p))));const rm=(prof.removedProducts||[]).find(p=>/light on/i.test(hay(p)));assert.ok(rm&&rm.removedAt>='2026-12-10');
    assert.ok(prof.logs.some(l=>l.productId===rm.id&&l.date==='2026-12-10'&&l.session==='am'&&l.done));
    assert.ok(prof.logs.filter(l=>l.productId===rm.id&&l.done).length>=r10.profile.logs.filter(l=>l.productId===rm.id&&l.done).length);
    Object.keys(pl).forEach(k=>assert.ok(!pl[k].some(p=>/light on/i.test(hay(p))),k));
    Object.keys(pl).filter(k=>k.endsWith(':am')&&[2,4].includes(new Date(k.slice(0,10)+'T12:00').getDay())).forEach(k=>assert.ok(!pl[k].some(p=>DT(p)==='vitc'),k));
    const M=get('MIGRATIONS').find(m=>m.id==='finish_light_on_v1');assert.strictEqual(M.apply(prof),prof);
    const g9=load([2026,11,9]);assert.strictEqual(g9('MIGRATIONS').find(m=>m.id==='finish_light_on_v1').apply(r10.profile),r10.profile);});
}
// his Dec 11 report: every product in turn ("you're dropping products")
const rep11=['/home/claude/data11/report.txt'].find(f=>fs.existsSync(f));
if(rep11){const r11=JSON.parse(fs.readFileSync(rep11,'utf8'));const get=load([2026,11,12]);const prof=get('applyMigrations')(r11.profile);
  review('his Dec 11 report (every product in turn), 6 weeks from 2026-12-12',get,prof,42,{week:'bha'});
  const hay=p=>p.genericName+' '+(p.brandName||'');const DT=get('detectType');const long=plan(get,prof,170);const ks=Object.keys(long).sort();
  const first=id=>{const k=ks.find(k=>long[k].some(p=>p.id===id));return k?Math.round((new Date(k.slice(0,10))-new Date(ks[0].slice(0,10)))/864e5):null;};
  // the acid washes: no safe morning in this week (each is next to a
  // retinoid, an acid or vitamin C) — told him 2026-12-11, his call
  const WAIT=/exfoliating sa cleanser|vinopure purifying gel/i;
  t('every product on the schedule gets its turn within its own cadence — nothing silently left out',()=>{const miss=[];
    prof.products.filter(p=>p.scheduled&&!WAIT.test(hay(p))).forEach(p=>{const lim=Math.max(30,Math.ceil((get('FREQ_DAYS')[p.frequency]||7)*1.25));const f=first(p.id);if(f===null||f>lim)miss.push(`${hay(p)} (${p.frequency}): ${f}`);});
    assert.deepStrictEqual(miss,[]);});
  t('Tuesday mornings the Ginseng essence; Thursday mornings the snail essence and the Marine Hyaluronics in turn',()=>{
    const am=ks.filter(k=>k.endsWith(':am')).slice(0,56);
    am.filter(k=>new Date(k.slice(0,10)+'T12:00').getDay()===2).forEach(k=>assert.ok(long[k].some(p=>/ginseng/i.test(hay(p))),k));
    const th=am.filter(k=>new Date(k.slice(0,10)+'T12:00').getDay()===4).map(k=>long[k].find(p=>/snail|marine/i.test(hay(p))));
    th.forEach((p,i)=>assert.ok(p,`Thursday ${i}`));for(let i=1;i<th.length;i++)assert.notStrictEqual(th[i].id,th[i-1].id);});
  t('the clay Saturdays go through all four masks in turn, each with one self-tan; the acid Saturdays through every acid toner and peel',()=>{
    const sat=ks.filter(k=>k.endsWith(':pm')&&new Date(k.slice(0,10)+'T12:00').getDay()===6);
    const masks=sat.map(k=>long[k].find(p=>get('isClayMaskStep')(p))).filter(Boolean);
    assert.strictEqual(new Set(masks.slice(0,4).map(p=>p.id)).size,4,masks.map(hay).join(', '));
    sat.filter(k=>long[k].some(p=>get('isClayMaskStep')(p))).forEach(k=>assert.strictEqual(long[k].filter(p=>DT(p)==='selftan').length,1,k));
    const acids=sat.map(k=>long[k].find(p=>get('isAcidNightStep')(p))).filter(Boolean).map(hay);
    [/glycolic acid 7%/i,/some by mi/i,/aha\/bha clarifying/i,/one step peel/i,/peeling solution/i,/gel peel/i].forEach(re=>assert.ok(acids.some(a=>re.test(a)),String(re)+': '+acids.join(', ')));});
  t('the full-cycle migration: acids and peels back, essences on their mornings, how-tos with the skip rule, idempotent, his own settings kept',()=>{const M=get('MIGRATIONS').find(m=>m.id==='full_cycle_v1');
    const raw=get('applyMigrations')({...r11.profile,migrations:(r11.profile.migrations||[]).concat(['full_cycle_v1'])});const once=M.apply(raw);assert.strictEqual(M.apply(once),once);
    const by=re=>once.products.find(p=>re.test(hay(p)));
    [/some by mi/i,/aha\/bha clarifying/i,/one step peel/i,/peeling solution/i,/gel peel/i].forEach(re=>{const p=by(re);assert.ok(p.scheduled&&!p.restWeekPaused,String(re));assert.ok(/skip it if/i.test(p.howTo||''),String(re)+': '+p.howTo);});
    assert.deepStrictEqual(get('fixedDaysOf')(by(/ginseng/i)).map(f=>f.weekday),[2]);assert.strictEqual(by(/snail 96/i).fixedDays[0].weekOffset,0);assert.strictEqual(by(/marine/i).fixedDays[0].weekOffset,1);
    // a tip line stays short; a peel gets its full instructions (patch test,
    // shaving, the creases, the stop rule, the sun — independent review)
    // (620 since 2026-12-18: the 30% peels carry the two quiet nights after them too)
    once.products.filter(p=>p.howTo).forEach(p=>assert.ok(p.howTo.length<=(get('isPeelProduct')(p)?620:240),hay(p)));
    once.products.filter(p=>p.scheduled&&get('isPeelProduct')(p)).forEach(p=>['patch-test','shaving','nostril','rinse|wash it off','sunscreen'].forEach(w=>assert.ok(new RegExp(w,'i').test(p.howTo),hay(p)+': '+w)));
    // second review: a patch test the same evening proves nothing (reactions
    // take 24–48 h), shaving the morning of counts, every peel keeps off the
    // eyes and lips; the Aztec comes off before it cracks; the Tan-Luxe goes
    // into moisturizer after a clay mask
    once.products.filter(p=>p.scheduled&&get('isPeelProduct')(p)).forEach(p=>{assert.ok(/2 days before/.test(p.howTo),hay(p));assert.ok(/day before/.test(p.howTo.replace(/2 days before/,'')),hay(p));assert.ok(/eyes/.test(p.howTo)&&/lips/.test(p.howTo),hay(p));});
    // third review: a rinse-off peel is patch-tested for minutes and rinsed
    [/peeling solution/i,/gel peel/i].forEach(re=>assert.ok(/behind the ear for \d+ minutes?, then rinse/.test(by(re).howTo),String(re)));
    // Yeouth's maker says 1–3 minutes: never longer than that
    {const y=by(/gel peel/i).howTo;assert.ok(/1 minute the first time, then up to 3/.test(y)&&!/up to [4-9]|up to 10/.test(y),y);}
    const az=by(/aztec/i);assert.ok(/before it dries/.test(az.howTo)&&!/10 minutes/.test(az.howTo),az.howTo);
    assert.ok(/^Mix 2–4 drops/.test(by(/tan-luxe/i).howTo),by(/tan-luxe/i).howTo);
    const own={products:[{id:17,genericName:'Essence / Hydrating Serum',brandName:'COSRX Advanced Snail 96 Mucin Power Essence',session:'pm',frequency:'daily',scheduled:true,fixedDays:[{weekday:1,session:'pm'}]}]};
    assert.deepStrictEqual(M.apply(own).products[0].fixedDays,[{weekday:1,session:'pm'}]);});
  // brought back 2026-12-11 ("bring back the salicylic serum and the
  // cleansing oil"): the oil on the Friday rest evening, the Vinopure serum
  // every other Wednesday; Monday's BHA stays the Paula's
  t('the cleansing oil: Fridays only, first, with a water wash after it — never next to an acid, BHA, clay or retinoid in the same evening',()=>{const pms=ks.filter(k=>k.endsWith(':pm'));let n=0;
    pms.forEach(k=>{const l=long[k];const i=l.findIndex(p=>DT(p)==='cleanser_oil');if(i<0)return;n++;const d=new Date(k.slice(0,10)+'T12:00').getDay();
      assert.strictEqual(d,5,k);assert.strictEqual(i,0,k);assert.ok(l.some(p=>DT(p)==='cleanser'&&!/salicylic|exfoliating sa|vinopure purifying/i.test(hay(p))),k);
      l.forEach(p=>assert.ok(!['retinoid','exfoliant','mask','selftan'].includes(DT(p))||get('isCreamMask')(p),`${k}: ${hay(p)}`));});
    assert.ok(n>=20,'oil evenings in 170 days: '+n);});
  t('Monday\'s BHA is always the Paula\'s; Wednesday alternates it with the Vinopure salicylic serum',()=>{const pms=ks.filter(k=>k.endsWith(':pm'));const wed=[];
    pms.forEach(k=>{const d=new Date(k.slice(0,10)+'T12:00').getDay();const l=long[k];const pc=l.some(p=>/skin perfecting/i.test(hay(p))),vp=l.some(p=>/blemish control salicylic/i.test(hay(p)));
      if(d===1&&(pc||vp))assert.ok(pc&&!vp,k);if(d===3&&(pc||vp)){assert.ok(pc!==vp,k);wed.push(vp?'V':'P');}});
    for(let i=1;i<wed.length;i++)assert.notStrictEqual(wed[i],wed[i-1],wed.join(''));assert.ok(wed.length>=20,wed.join(''));});
  t('the bring-back migration: oil and serum scheduled again, idempotent, his own settings kept, nothing before Dec 11',()=>{const M=get('MIGRATIONS').find(m=>m.id==='bring_back_v1');
    const by=re=>prof.products.find(p=>re.test(hay(p)));const oil=by(/cleansing oil/i),ser=by(/blemish control salicylic/i);
    assert.ok(oil.scheduled&&!oil.restWeekPaused&&oil.fixedDays[0].weekday===5,JSON.stringify(oil));const ret=by(/retinol b3/i);assert.ok(ret.scheduled&&ret.frequency==='monthly'&&/tomorrow morning/.test(ret.howTo),JSON.stringify(ret));assert.ok(ser.scheduled&&!ser.restWeekPaused,JSON.stringify(ser));
    // (review) the oil goes on to the rest of the evening; the serum has the stop rule and the dry-skin wait first
    assert.ok(/rest of tonight's steps/.test(oil.howTo)&&!/nothing more/.test(oil.howTo),oil.howTo);assert.ok(/^About 20 minutes after a hot shower/.test(ser.howTo)&&/Skip it if your face is red/.test(ser.howTo),ser.howTo);
    // (review) the retinol night is never followed by the serum's first returns: after a retinol Tuesday, Wednesday is the Paula's
    ks.filter(k=>long[k].some(p=>/retinol b3/i.test(hay(p)))).forEach(k=>{const w=ks.find(x=>x.startsWith(new Date(new Date(k.slice(0,10)+'T12:00').getTime()+864e5).toISOString().slice(0,10))&&x.endsWith(':pm'));if(w)assert.ok(!long[w].some(p=>/blemish control salicylic/i.test(hay(p))),w);});
    assert.strictEqual(M.apply(prof),prof);
    const own={products:[{id:8,genericName:'cleansing oil',brandName:'SKIN1004 Madagascar Centella Light Cleansing Oil',scheduled:false,restWeekPaused:true,fixedDays:[{weekday:0,session:'pm'}]}]};
    assert.deepStrictEqual(M.apply(own).products[0].fixedDays,[{weekday:0,session:'pm'}]);
    const notMine={products:[{id:14,genericName:'Blemish Control Salicylic Acid Serum',brandName:'Caudalie Vinopure Blemish Control Salicylic Serum',scheduled:false}]};assert.strictEqual(M.apply(notMine),notMine);
    const g10=load([2026,11,10]);assert.strictEqual(g10('MIGRATIONS').find(m=>m.id==='bring_back_v1').apply(r11.profile),r11.profile);});
  t('the La Roche-Posay retinol: Tuesdays only, once in four weeks at most ("once a month, no more"), in tretinoin\'s place; without it every Tuesday is tretinoin',()=>{
    const on=ks.filter(k=>long[k].some(p=>/retinol b3/i.test(hay(p))));assert.ok(on.length>=5,on.join(', '));
    on.forEach(k=>{assert.ok(k.endsWith(':pm')&&new Date(k.slice(0,10)+'T12:00').getDay()===2,k);assert.ok(!long[k].some(p=>/ret-avit|tretinoin/i.test(hay(p))),k);});
    for(let i=1;i<on.length;i++)assert.ok((new Date(on[i].slice(0,10))-new Date(on[i-1].slice(0,10)))/864e5>=28,on.join(', '));
    const off={...prof,products:prof.products.map(p=>/retinol b3/i.test(hay(p))?{...p,scheduled:false}:p)};const pl2=plan(get,off,56);
    Object.keys(pl2).filter(k=>k.endsWith(':pm')&&new Date(k.slice(0,10)+'T12:00').getDay()===2).forEach(k=>assert.ok(pl2[k].some(p=>/ret-avit/i.test(hay(p))),k));});
  t('the peel how-tos carry the tretinoin skip rule and a gradual climb (review, 2026-12-11); idempotent; his own text kept',()=>{const M=get('MIGRATIONS').find(m=>m.id==='peel_tretinoin_note_v1');
    const prof=get('applyMigrations')({...r11.profile,migrations:(r11.profile.migrations||[]).filter(x=>x!=='full_cycle_v1'&&x!=='peel_tretinoin_note_v1')});
    assert.ok((prof.migrations||[]).includes('peel_tretinoin_note_v1'));const once=M.apply(prof);assert.strictEqual(M.apply(once),once);
    const by=re=>prof.products.find(p=>re.test(hay(p)));
    [[/peeling solution/i,/1–2 minutes more each time, up to 10/],[/gel peel/i,/a minute more each time, up to 3/]].forEach(([re,climb])=>{const h=by(re).howTo;
      assert.ok(climb.test(h)&&/flaky or tight from the tretinoin/.test(h),h);assert.ok(h.length<=570,h.length);});
    const own={products:[{id:1,genericName:'chemical exfoliant / peeling solution',brandName:'The Ordinary AHA 30% + BHA 2% Peeling Solution',howTo:'My own words.'}]};assert.strictEqual(M.apply(own),own);});
  const g10=load([2026,11,10]);t('before Dec 11 the full-cycle migration does nothing',()=>assert.strictEqual(g10('MIGRATIONS').find(m=>m.id==='full_cycle_v1').apply(r11.profile),r11.profile));
}
// the seed profile (no report needed)
{const get=load([2026,11,2]);review('the seed profile, 4 weeks (the Dec 1 week)',get,seedProfile(get),28);}
{const get=load([2026,11,6]);review('the seed profile, 6 weeks (the rest week)',get,seedProfile(get),42,{week:'rest'});}
{const get=load([2026,11,8]);review('the seed profile, 6 weeks (the BHA week)',get,seedProfile(get),42,{week:'bha'});}
// the monthly turns (2026-12-17): toners on Wednesdays, acid washes on clay Saturdays
{const get=load([2026,11,17]);review('the seed profile, 8 weeks from Dec 17 (the monthly turns)',get,seedProfile(get),56,{week:'bha'});}
// the Microfoliant's Wednesday (2026-12-18)
{const get=load([2026,11,18]);review('the seed profile, 8 weeks from Dec 18 (the Microfoliant Wednesday)',get,seedProfile(get),56,{week:'bha'});}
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
