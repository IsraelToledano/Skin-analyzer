// Audits a generated plan against skincare layering and scheduling rules.
// Every rule here is independent of the scheduler's own code paths, so a bug
// in the scheduler can't hide itself by also being in the checker.
const RINSE_OFF=p=>{
  const t=[p.genericName,p.brandName].join(' ').toLowerCase();
  return /cleans|face wash|foaming/.test(t)||/microfoliant|powder exfoliant/.test(t)
    ||/clay|pore mask|pore cleansing mask|instant d[eé]tox/.test(t)
    ||/peeling solution|gel peel/.test(t);
};
function checkDay(get,key,list,add){
  const type=p=>get('detectType')(p);
  const nameOf=p=>`${p.genericName}${p.brandName?' ('+p.brandName.split(' ').slice(0,3).join(' ')+')':''}`;
    const [d,session]=key.split(':');
    const types=list.map(type);
    const skin=list.filter(p=>type(p)!=='lip');
    if(!list.length){add('high',key,'empty session');return;}
    // R1 cleanser first; oil cleanse followed by a water cleanse
    if(!['cleanser','cleanser_oil'].includes(types[0]))add('high',key,`first step is ${types[0]}, not a cleanser`);
    const oi=types.indexOf('cleanser_oil');
    if(oi>=0&&types[oi+1]!=='cleanser')add('high',key,'oil cleanse not followed by a water cleanse');
    // R2 rinse-off steps all precede every leave-on step
    const lastRinse=list.map(RINSE_OFF).lastIndexOf(true);
    const firstLeave=list.findIndex(p=>!RINSE_OFF(p));
    if(lastRinse>firstLeave&&firstLeave>=0)add('high',key,`rinse-off "${nameOf(list[lastRinse])}" comes after leave-on "${nameOf(list[firstLeave])}" — it would wash it off`);
    // R3 SPF: every morning, last; never at night
    if(session==='am'){if(!types.includes('spf'))add('high',key,'no sunscreen');else if(types[types.length-1]!=='spf')add('high',key,'sunscreen is not the last step');}
    if(session==='pm'&&types.includes('spf'))add('high',key,'sunscreen at night');
    // R4 moisturizer every session
    if(!types.includes('moisturizer'))add('med',key,'no moisturizer');
    // R5 layering order (leave-on part): toner < essence < treatments < eye < mask < oil < moisturizer < lip < spf
    // 2026-12-01: a leave-on acid follows the toner (the makers' order; what
    // washes off is out of this leave-on check), vitamin C goes before the essences
    const rank={toner:1,mist:1,exfoliant:1.5,vitc:1.7,essence:2,niacinamide:3,retinoid:3,serum:3.5,eye:4,mask:5,faceoil:6,moisturizer:7,selftan:7.5,lip:8,spf:9};
    const leave=list.filter(p=>!RINSE_OFF(p));
    // on a retinoid night the hydrating layer (essence / leave-on cream mask)
    // goes after the retinoid, so it ranks just above it there
    const retNight=types.includes('retinoid');
    const rk=p=>retNight&&!RINSE_OFF(p)&&get('classifySingletonGroups')(p).includes('layer:essence')?3.2:(rank[type(p)]??3.5);
    for(let i=1;i<leave.length;i++){const a=rk(leave[i-1]),b=rk(leave[i]);if(a>b&&!(leave[i-1].beforeRetinoid&&type(leave[i])==='retinoid'))add('high',key,`"${nameOf(leave[i])}" (${type(leave[i])}) after "${nameOf(leave[i-1])}" (${type(leave[i-1])})`);}
    // nothing but cleansing before a retinoid
    if(retNight){const ri=types.indexOf('retinoid');/* beforeRetinoid: the Ginseng, his word 2027-01-02, straight after the wash only */list.slice(0,ri).forEach((p,i)=>{if(!p.pinned&&!(p.beforeRetinoid&&['cleanser','cleanser_oil'].includes(types[i-1]))&&!['cleanser','cleanser_oil'].includes(type(p)))add('high',key,`"${nameOf(p)}" before the retinoid`)});}
    // R6 conflicts on the skin at the same time (leave-on only, plus acid wash + retinoid)
    const has=g=>list.some(p=>get('conflictGroupsFor')(p).includes(g));
    const leaveHas=g=>leave.some(p=>get('conflictGroupsFor')(p).includes(g));
    if(has('retinoid')&&has('acid-exfoliant'))add('high',key,'retinoid and acid in the same session');
    if(has('retinoid')&&has('vitamin-c'))add('high',key,'retinoid and vitamin C in the same session');
    const others=list.filter(p=>type(p)!=='selftan');const oHas=g=>others.some(p=>get('conflictGroupsFor')(p).includes(g));
    if(types.includes('selftan')&&(oHas('retinoid')||oHas('acid-exfoliant')||oHas('vitamin-c')))add('high',key,'self-tan with an active');
    // vitamin C + niacinamide in one morning is allowed since 2026-11-28 (niacinamide runs daily)
    // R7 duplicates
    const dup=(t,label)=>{if(types.filter(x=>x===t).length>1)add('med',key,`two ${label}`)};
    dup('cleanser','water cleansers');dup('toner','toners');dup('essence','essences');dup('moisturizer','moisturizers');dup('retinoid','retinoids');dup('spf','sunscreens');dup('mask','masks');
    if(leave.filter(p=>get('conflictGroupsFor')(p).includes('acid-exfoliant')).length>1)add('high',key,'two leave-on acids');
    // R8 cap (skin steps; sunscreen doesn't count — it's the last morning
    // step and never optional, 2026-11-10)
    const capSteps=skin.filter(p=>type(p)!=='spf');
    if(capSteps.length>get('SESSION_CAP'))add('med',key,`${capSteps.length} skin steps (cap ${get('SESSION_CAP')})`);
      // R11 a wash-off clay mask night carries no retinoid or leave-on acid:
    // clay is drying and the mask night is meant to be the barrier's break.
    const clay=list.some(p=>type(p)==='mask'&&RINSE_OFF(p));
    if(clay&&leave.some(p=>get('conflictGroupsFor')(p).some(g=>g==='retinoid'||g==='acid-exfoliant')))add('high',key,'clay mask on the same night as a retinoid or leave-on acid');
}
function audit(get,profile,planObj,days){
  const type=p=>get('detectType')(p);
  const issues=[];const add=(sev,key,msg)=>issues.push({sev,key,msg});
  const counts={};const fair={};
  const nameOf=p=>`${p.genericName}${p.brandName?' ('+p.brandName.split(' ').slice(0,3).join(' ')+')':''}`;
  Object.entries(planObj).forEach(([key,list])=>{
    const session=key.split(':')[1];
    // a gentle cleanser borrowed for a recovery morning isn't a session mismatch
    list.forEach(p=>{if(p.recovery)return;counts[p.id]=counts[p.id]||{am:0,pm:0};counts[p.id][session]++;});
    // fair-turn checks look at the scheduler's own picks: a step carried over
    // from a skip is the user's doing, not the rotation's
    // (and a packed trip's days are what he packed, not the rotation's turns)
    const kitOn=d=>(profile.procedures||[]).some(t=>t&&t.type==='trip'&&Array.isArray(t.kit)&&t.date<=d&&d<=t.until);
    if(!kitOn(key.split(':')[0]))list.forEach(p=>{if(p.recovery||p.carried)return;fair[p.id]=fair[p.id]||{am:0,pm:0};fair[p.id][session]++;});
    checkDay(get,key,list,add);
  });
  // R9 frequency adherence
  const expected={daily:days,'three-weekly':days*3/7,'twice-weekly':days*2/7,weekly:days/7,'bi-weekly':days/14,monthly:days/30};
  const role=p=>get('rotationRoleFor')(p);
  const layer=p=>get('classifySingletonGroups')(p).find(g=>g.startsWith('layer:'));
  const scheduled=profile.products.filter(p=>p.scheduled);
  const info=[];
  // Trips (profile.procedures type "trip"): a light routine in strong sun.
  // Checked here from the trip's own data, not the scheduler's helpers.
  const trips=(profile.procedures||[]).filter(x=>x&&x.type==='trip'&&x.date&&x.until);
  const tripOf=d=>trips.find(t=>t.date<=d&&d<=t.until);
  const kitDay=d=>{const t=tripOf(d);return !!(t&&Array.isArray(t.kit));};
  const planDays=[...new Set(Object.keys(planObj).map(k=>k.split(':')[0]))].sort();
  const tripDays=planDays.filter(d=>tripOf(d)).length;
  const isTretinoin=p=>/tretinoin/i.test([p.genericName,p.brandName].join(' '));
  const tripOut=p=>['mask','selftan'].includes(type(p))||(get('classifyActiveGroups')(p).length>0&&!isTretinoin(p));
  // R14 trip days: no acids (an acid wash only when there's no gentle one),
  // vitamin C, niacinamide, masks, self-tan or OTC retinol; tretinoin on at
  // most 2 of any 7 trip nights and never on the nights around the dives
  const gentleWash=scheduled.some(p=>type(p)==='cleanser'&&!get('classifyActiveGroups')(p).length);
  Object.entries(planObj).forEach(([key,list])=>{
    const d=key.split(':')[0];const t=tripOf(d);if(!t)return;
    if(Array.isArray(t.kit)){const sess=key.split(':')[1];
      // a step that takes turns ({every, turn}, counted from the trip's first day) is only wanted on its own days
      const gap=Math.round((Date.UTC(...d.split('-').map((x,i)=>i===1?x-1:+x))-Date.UTC(...t.date.split('-').map((x,i)=>i===1?x-1:+x)))/864e5);
      const myTurn=k=>!(Number.isInteger(k.every)&&k.every>1)||gap%k.every===(Number.isInteger(k.turn)?k.turn:0)%k.every;
      const want=t.kit.filter(k=>(k.session===sess||k.session==='both')&&myTurn(k)).map(k=>k.productId).filter(id=>profile.products.some(p=>p.id===id));
      list.forEach(p=>{if(!p.pinned&&!want.includes(p.id))add('high',key,`"${nameOf(p)}" on a trip day, not in what he packed`)});
      want.forEach(id=>{if(!list.some(p=>p.id===id))add('high',key,`packed "${nameOf(profile.products.find(p=>p.id===id))}" missing`)});
      return;}
    list.forEach(p=>{if(p.pinned||!tripOut(p))return;if(type(p)==='cleanser'&&!gentleWash)return;add('high',key,`"${nameOf(p)}" on a trip day`)});
    if(key.endsWith(':pm')&&list.some(p=>type(p)==='retinoid')){
      if((t.noRetinoid||[]).includes(d))add('high',key,'retinoid on a night around the dives');
      let n=0;for(let i=1;i<=6;i++){const dd=get('addDaysStr')(d,-i);if(dd<t.date)break;if((planObj[dd+':pm']||[]).some(p=>type(p)==='retinoid'))n++;}
      if(n>=2)add('high',key,`retinoid on a 3rd night within 7 trip nights`);
    }
  });
  // a) weekly rotation pools: total nights per pool, and every member gets a turn
  // slots come from the plan in force each day (standard / winter / a dated
  // switch); a slot whose role has no member goes to its fallback role; on a
  // trip day only tretinoin keeps its slot
  const slotsExp={};planDays.forEach(d=>{get('rotationSlotsOn')(profile.procedures,d).forEach(s=>{
    const r=s.fallback&&!scheduled.some(p=>role(p)===s.role)?s.fallback:s.role;
    // a trip keeps only tretinoin's slots; a packed trip only what he packed
    if(tripOf(d)){if(kitDay(d)){if(!tripOf(d).kit.some(k=>{const p=profile.products.find(x=>x.id===k.productId);return p&&role(p)===r;}))return;}else if(r!=='tretinoin')return;}
    // a slot that runs every other week (everyWeeks: 2) counts half
    const ew=Number.isInteger(s.everyWeeks)&&s.everyWeeks>1?s.everyWeeks:1;
    slotsExp[r]=(slotsExp[r]||0)+1/(7*ew);});});
  Object.entries(slotsExp).forEach(([r,exp])=>{
    const members=scheduled.filter(p=>role(p)===r);if(!members.length)return;
    const total=members.reduce((n,p)=>n+((counts[p.id]||{}).pm||0),0);
    info.push(`pool ${r}: ${total} nights (slots ~${Math.round(exp)}): `+members.map(p=>`${p.genericName.slice(0,18)} ${(counts[p.id]||{}).pm||0}`).join(', '));
    if(total<exp*0.7)add('med','freq:pool',`${r} rotation ran ${total} nights in ${days}, slots allow ~${Math.round(exp)}`);
    // a salicylic-first plan (winterFull, 2026-11-10) gives the other
    // members one night every `othersEvery` days between them, so each
    // non-salicylic member is only owed a night when that adds up to one
    const salicylic=p=>{const h=[p.genericName,p.brandName].join(' ').toLowerCase();return /\bbha\b|salicylic/.test(h)&&!/\baha\b|glycolic|lactic|mandelic|\bpha\b|peel/.test(h);};
    // a weekday slot only prefers salicylic on its own weekday (winterPoresAHA:
    // Monday is the BHA, Friday the other acids)
    const slotOn=(s,d)=>!Number.isInteger(s.weekday)||get('weekdayOf')(d)===s.weekday;
    const preferDays=planDays.filter(d=>!tripOf(d)&&get('rotationSlotsOn')(profile.procedures,d).some(s=>s.role===r&&s.prefer==='salicylic'&&slotOn(s,d)));
    const othersEvery=(get('rotationSlotsOn')(profile.procedures,preferDays[0]||planDays[0]).find(s=>s.role===r&&s.prefer)||{}).othersEvery||14;
    const others=members.filter(p=>!salicylic(p));
    const owedOther=preferDays.length?preferDays.length/othersEvery/Math.max(1,others.length):Infinity;
    if(days>=56)members.forEach(p=>{if(!((counts[p.id]||{}).pm)&&(salicylic(p)||!preferDays.length||owedOther>=1))add('high','freq:pool',`"${nameOf(p)}" never gets a ${r} night in ${days} days`)});
    // and on those days most exfoliant nights are salicylic
    if(preferDays.length>=14){const nights=preferDays.map(d=>planObj[d+':pm']||[]).filter(l=>l.some(p=>role(p)===r&&!p.pinned));
      const sal=nights.filter(l=>l.some(p=>role(p)===r&&salicylic(p))).length;
      if(nights.length&&sal<nights.length*0.6)add('med','freq:pool',`salicylic on only ${sal}/${nights.length} ${r} nights of a salicylic-first plan`);
      info.push(`salicylic-first: ${sal}/${nights.length} ${r} nights salicylic`);}
  });
  // b) daily products sharing a one-per-session slot: the slot is filled, members take fair turns
  ['am','pm'].forEach(s=>{
    const groups={};
    scheduled.filter(p=>!role(p)&&p.frequency==='daily'&&(p.session===s||p.session==='both')&&layer(p)).forEach(p=>{(groups[layer(p)]=groups[layer(p)]||[]).push(p)});
    Object.entries(groups).filter(([,m])=>m.length>1).forEach(([g,m])=>{
      const c=m.map(p=>(fair[p.id]||{})[s]||0);const tot=c.reduce((a,b)=>a+b,0);
      info.push(`${s.toUpperCase()} ${g}: ${m.map((p,i)=>`${p.genericName.slice(0,18)} ${c[i]}`).join(', ')}`);
      // the slot counts as filled by anything that holds it that night (a
      // leave-on hydrating mask fills the essence slot)
      const filled=Object.entries(planObj).filter(([k,l])=>k.endsWith(':'+s)&&l.some(p=>get('classifySingletonGroups')(p).includes(g))).length;
      // retinoid nights deliberately leave the toner and essence slots empty (lean nights)
      // retinoid nights leave the toner out (the retinoid goes on dry skin);
      // the hydrating layer now comes after it (winter), so only toner is lean
      // and since 2026-12-01 acid nights are lean too: no toner, no essence
      const acidNight=l=>l.some(p=>!['cleanser','cleanser_oil'].includes(get('detectType')(p))&&get('classifyActiveGroups')(p).includes('acid-exfoliant'));
      // and since 2026-12-05 retinoid nights have no hydrating layer at all,
      // while a wash-off acid (rinsed away) gets one
      const leaveOnAcidNight=l=>l.some(p=>!['cleanser','cleanser_oil'].includes(get('detectType')(p))&&get('classifyActiveGroups')(p).includes('acid-exfoliant')&&!get('isWashOffExfoliant')(p));
      const lean=Object.entries(planObj).filter(([k,l])=>k.endsWith(':'+s)&&(((g==='layer:toner'||g==='layer:essence')&&l.some(p=>get('detectType')(p)==='retinoid'))||(g==='layer:toner'&&acidNight(l))||(g==='layer:essence'&&leaveOnAcidNight(l)))).length;
      const kitN=planDays.filter(kitDay).length;
      if(filled<(days-lean-kitN)*0.9)add('med',`freq:${s}`,`${g} slot filled only ${filled}/${days-lean-kitN} ${s.toUpperCase()}s`);
      // fair turns are judged per unit of share: a product with shareWeight 2
      // is meant to get about twice the nights of its peers
      const w=m.map(p=>get('shareWeightOf')(p)),wt=w.reduce((a,b)=>a+b,0),n=c.map((x,i)=>x/w[i]*wt/m.length);
      if(Math.max(...n)-Math.min(...n)>Math.max(3,tot/m.length*0.35))add('med',`freq:${s}`,`${g} alternation uneven: ${c.join('/')}`);
    });
  });
  // c) everything else: its own frequency
  scheduled.forEach(p=>{
    const c=counts[p.id]||{am:0,pm:0};
    const sessions=p.session==='both'?['am','pm']:[p.session];
    sessions.forEach(s=>{
      if(role(p))return;
      const l=layer(p);const shared=l&&p.frequency==='daily'&&scheduled.some(o=>o!==p&&!role(o)&&o.frequency==='daily'&&layer(o)===l&&(o.session===s||o.session==='both'));
      if(shared)return;
      let exp=expected[p.frequency];if(!exp)return;
      // fixed days (2026-12-01): owed exactly its weekdays in this session
      const fx=get('fixedDaysOf')(p);
      // (every-other-week fixed days counted as they run, 2026-12-11)
      if(fx.length){exp=planDays.filter(d=>get('fixedOn')(p,d,s)).length;if(!exp)return;}
      // self-tan only goes on an evening without a retinoid, an acid or
      // vitamin C; the self-tans share those evenings
      // (and since 2026-12-05 not the evening before an acid or clay evening)
      if(type(p)==='selftan'&&s==='pm'){const strip=d=>(planObj[d+':pm']||[]).some(q=>get('isAcidNightStep')(q)||get('isClayMaskStep')(q));
        const free=planDays.filter(d=>!(tripOut(p)&&tripOf(d))&&!(planObj[d+':pm']||[]).some(q=>get('classifyActiveGroups')(q).some(g=>['retinoid','acid-exfoliant','vitamin-c'].includes(g))&&type(q)!=='selftan'&&!['cleanser','cleanser_oil'].includes(type(q)))&&!strip(get('addDaysStr')(d,1))).length;
        const tans=scheduled.filter(q=>type(q)==='selftan'&&(q.session==='pm'||q.session==='both')).length||1;exp=Math.min(exp*(tripOut(p)?(days-tripDays)/days:1),free/tans);}
      else if(tripOut(p))exp*=(days-tripDays)/days; // the trip leaves it out
      // a product starting on a later date (p.activeFrom) is judged only on
      // the days it is active
      if(/^\d{4}-\d{2}-\d{2}$/.test(p.activeFrom||'')){const act=planDays.filter(d=>d>=p.activeFrom).length;if(!act)return;exp*=act/days;}
      const got=c[s]||0;
      // the session recipes (2026-12-05) can leave a step few sessions: an
      // acid wash never under vitamin C, an acid or a retinoid; a cream
      // mask or essence never over a retinoid or a leave-on acid; strong
      // vitamin C never the morning after an active evening or before an
      // acid one. When the recipes are what holds it back, that's by
      // design: info, with the count
      // (and, for the morning actives: strong vitamin C not after an acid
      // evening (after tretinoin it may, since 2026-12-07) nor before one;
      // azelaic not after an acid evening; one of azelaic / vitamin C / a
      // leave-on acid per morning; nothing active inside a procedure's
      // blocked nights)
      const PT=get('PROCEDURE_TYPES');const blockedByProc=d=>(profile.procedures||[]).some(x=>{const df=PT[x.type];if(!df||!df.blockNights||!x.date)return false;const g=get('daysBetween')(x.date,d);return g>=0&&g<df.blockNights;});
      const mornActive=q=>get('isAzelaic')(q)||type(q)==='vitc'||get('isLeaveOnAcid')(q);
      const fits=(l,d)=>{if(l.some(q=>q.id===p.id))return true;const r=get('sessionRecipe')(l,s);
        const act=get('classifyActiveGroups')(p).some(g=>g==='retinoid'||g==='acid-exfoliant')||get('isAzelaic')(p)||type(p)==='vitc';
        if(act&&(blockedByProc(d)||get('skinBreakOn')(profile.procedures||[],d)))return false;
        if(s==='am'&&mornActive(p)&&l.some(mornActive))return false;
        const prevA=(planObj[get('addDaysStr')(d,-1)+':pm']||[]).some(get('isAcidEveningStep'));
        if(s==='am'&&get('isAzelaic')(p)&&prevA)return false;
        if(s==='am'&&get('isLAscorbic')(p)){const ev=planObj[d+':pm']||[];if(prevA||ev.some(get('isAcidEveningStep')))return false;}
        // a peel's window (2026-12-18 reviews): no azelaic or vitamin C from the Thursday before it to the Friday after
        if(s==='am'&&(get('isAzelaic')(p)||type(p)==='vitc')&&[-6,-5,-4,-3,-2,-1,0,1,2].some(n=>get('peelNightOn')(profile.products,profile.procedures,get('addDaysStr')(d,n))))return false;
        return get('fitsRecipe')(r,p)&&!(r.noOil&&type(p)==='cleanser_oil')&&!(r.noAcidWash&&get('isAcidWash')(p))&&!(r.noCreamMask&&get('isCreamMask')(p))&&!(get('isOptionalLayer')(p)&&r.maxHydrating===0);};
      const fxw=get('fixedDaysOf')(p).filter(f=>f.session===s).map(f=>f.weekday);
      const allowedDays=planDays.filter(d=>!kitDay(d)&&!(tripOut(p)&&tripOf(d))&&(!fxw.length||get('fixedOn')(p,d,s))&&fits(planObj[d+':'+s]||[],d));
      // the allowed days can't all be used: a step keeps its own spacing, so
      // two allowed mornings two days apart give a twice-weekly step one
      const ivA=fxw.length?1:Math.max(1,Math.ceil((get('FREQ_DAYS')[p.frequency]||1)*0.85));let lastA=null;
      const allowed=allowedDays.filter(d=>{if(lastA&&get('daysBetween')(lastA,d)<ivA)return false;lastA=d;return true;}).length;
      // an optional layer that would double a treatment's active on every
      // session (2026-11-30: the Ginseng's 2% niacinamide on the niacinamide
      // 10% mornings) sits out on purpose: med, and it says why
      const doubles=got===0&&get('isOptionalLayer')(p)&&[...get('keyActivesOf')(p)].find(a=>scheduled.some(o=>o!==p&&(o.session===s||o.session==='both')&&get('classifyActiveGroups')(o).length&&get('keyActivesOf')(o).has(a)&&(o.frequency==='daily')));
      // an acid wash that every session of the plan rules out (a recovery
      // morning after an active night, vitamin C or a leave-on acid on it,
      // a retinoid night — 2026-12-05 recipes) sits out on purpose too
      const washOut=got===0&&(get('isAcidWash')(p)&&planDays.every(d=>{const l=planObj[d+':'+s]||[];return kitDay(d)||l.some(q=>q.recovery&&['cleanser'].includes(type(q)))||get('sessionRecipe')(l,s).noAcidWash;})||allowed<exp*0.6);
      if(doubles)add('info',`freq:${s}`,`"${nameOf(p)}" sits out every ${s.toUpperCase()}: it would double ${doubles}`);
      else if(washOut)add('info',`freq:${s}`,`"${nameOf(p)}" sits out every ${s.toUpperCase()}: the session recipes leave it ${allowed}`);
      else if(got===0&&exp<1)return; // less than one expected in this window
      else if(got===0)add('high',`freq:${s}`,`"${nameOf(p)}" never appears in ${s.toUpperCase()} (${p.frequency})`);
      else if(got<exp*0.6){
        // (allowed: see above) a hydrating layer shares its one-per-night slot with the others, so
        // a fair cut (≥ 30%) of the nights the recipes leave it is enough
        // a fixed acid wash sits out next to an AHA, a peel or a self-tan by design (2026-12-17); the night review counts it
        if(get('isAcidWash')(p)&&(p.fixedDays||[]).length)add('info',`freq:${s}`,`"${nameOf(p)}" ${got}× in ${days} ${s.toUpperCase()}s: sits out next to an AHA, a peel or a self-tan`);
        else if(allowed<exp*0.6||allowed<exp&&get('isOptionalLayer')(p)&&got>=allowed*0.3)add('info',`freq:${s}`,`"${nameOf(p)}" ${got}× in ${days} ${s.toUpperCase()}s (${p.frequency}): the session recipes leave it ${allowed}`);
        else add(p.frequency==='daily'?'info':'med',`freq:${s}`,`"${nameOf(p)}" ${got}× in ${days} ${s.toUpperCase()}s, expected ~${Math.round(exp)} (${p.frequency})`);}
      else if(got>exp*1.6+1)add('med',`freq:${s}`,`"${nameOf(p)}" ${got}× in ${days} ${s.toUpperCase()}s, expected ~${Math.round(exp)} (${p.frequency})`);
    });
    // (a packed trip's days follow what he packed, not the home sessions)
    const offKit=s=>Object.entries(planObj).filter(([k,l])=>k.endsWith(':'+s)&&!kitDay(k.split(':')[0])&&l.some(q=>q.id===p.id&&!q.recovery)).length;
    ['am','pm'].forEach(s=>{if(!sessions.includes(s)&&offKit(s)>0)add('high',`freq:${s}`,`"${nameOf(p)}" appears in ${s.toUpperCase()} but is scheduled ${p.session}`)});
  });
  // R11 no product runs one evening and again the next morning, except the
  // foundation steps (cleanser, moisturizer, sunscreen)
  const amKeys=Object.keys(planObj).filter(k=>k.endsWith(':am')).sort();
  amKeys.forEach(k=>{
    const d=k.split(':')[0];const prev=get('addDaysStr')(d,-1)+':pm';if(!planObj[prev])return;
    // a step skipped that evening never ran, so it may run the next morning
    const skippedPm=id=>(profile.logs||[]).some(l=>l&&l.date===prev.split(':')[0]&&l.session==='pm'&&l.productId===id&&l.skipped&&!l.done);
    planObj[k].filter(p=>!['cleanser','cleanser_oil','moisturizer','spf'].includes(get('detectType')(p))&&!(get('detectType')(p)==='toner'&&!get('classifyActiveGroups')(p).length)&&!skippedPm(p.id)).forEach(p=>{if(planObj[prev].some(q=>q.id===p.id))add('high',k,`"${nameOf(p)}" runs in the evening and again the next morning`)});
  });
  // R13 recovery morning: after an evening with a leave-on retinoid or an
  // exfoliant (acid, peel, Microfoliant — not a cleanser), the next morning
  // has no vitamin C, acid (acid cleanser included), retinoid or benzoyl,
  // unless he added it himself
  amKeys.forEach(k=>{
    const d=k.split(':')[0];const prev=get('addDaysStr')(d,-1)+':pm';if(!planObj[prev])return;
    if(kitDay(d))return; // a packed trip morning is what he packed (R14)
    const skippedPm=id=>(profile.logs||[]).some(l=>l&&l.date===prev.split(':')[0]&&l.session==='pm'&&l.productId===id&&l.skipped&&!l.done);
    const ran=planObj[prev].filter(p=>!skippedPm(p.id)&&!['cleanser','cleanser_oil'].includes(type(p)));
    const strong=ran.some(p=>get('classifyActiveGroups')(p).some(g=>g==='retinoid'||g==='acid-exfoliant'));
    if(!strong)return;
    // vitamin C after a tretinoin-only night is the standard pairing (2026-12-07)
    const acidNight=ran.some(p=>get('classifyActiveGroups')(p).includes('acid-exfoliant'));
    // a rinse-off acid wash on its own fixed morning is his call (2026-12-17:
    // "I want to finish them"); it still never follows a peel (night review)
    const fixedWash=p=>get('isAcidWash')(p)&&(p.fixedDays||[]).length>0;
    planObj[k].filter(p=>!p.pinned&&!fixedWash(p)&&get('conflictGroupsFor')(p).some(g=>['vitamin-c','acid-exfoliant','retinoid','benzoyl'].includes(g))&&!(type(p)==='vitc'&&!acidNight)).forEach(p=>add('high',k,`"${nameOf(p)}" the morning after a retinoid/exfoliant evening`));
  });
  // R12 a leave-on treatment active runs at most once a day
  amKeys.forEach(k=>{
    const d=k.split(':')[0];const pm=planObj[d+':pm'];if(!pm)return;
    planObj[k].filter(p=>!RINSE_OFF(p)&&get('classifyActiveGroups')(p).length>0).forEach(p=>{if(pm.some(q=>q.id===p.id))add('high',k,`"${nameOf(p)}" runs in the morning and again that evening`)});
  });
  // R10 leave-on active nights back to back (info)
  const keys=Object.keys(planObj).filter(k=>k.endsWith(':pm')).sort();
  let b2b=0;for(let i=1;i<keys.length;i++){const act=k=>planObj[k].some(p=>!RINSE_OFF(p)&&get('conflictGroupsFor')(p).some(g=>g==='retinoid'||g==='acid-exfoliant'));if(act(keys[i])&&act(keys[i-1]))b2b++;}
  return {issues,counts,b2b,info};
}
module.exports={audit,checkDay,RINSE_OFF};
