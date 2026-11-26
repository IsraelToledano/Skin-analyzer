// Guards the product reviews (RANK_DATA) against reasoning that says
// nothing about the products themselves. Born from a "better option" whose
// only argument was that the alternative was "already scheduled".
const assert=require('assert');const {load,seedProfile}=require('./sim');
const get=load();const R=get('RANK_DATA');
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n').slice(0,6).join('\n        '))}};
const texts=r=>[...(r.pros||[]).map(x=>['pro',x]),...(r.cons||[]).map(x=>['con',x]),['general',r.general||''],
  ...(r.alternatives||[]).flatMap(a=>[['alt name',a.name],['alt note',a.note||''],...((a.compare||{}).this||[]).map(x=>['this',x]),...((a.compare||{}).other||[]).map(x=>['other',x])])];
const CIRCULAR=/already (in your|scheduled|active|in (the|your) rotation|covers)|in your (weekly )?rotation\b|if (ever )?reactivated|unscheduled list|keeps the morning|which is why it keeps/i;
const APP_TALK=/\bslot\b|\bthe app\b|schedul|\balternat(es|ing)\b/i;
t('no review argues from what is or isn\'t already in the routine',()=>{
  const hits=[];R.forEach(r=>texts(r).forEach(([k,x])=>{if(CIRCULAR.test(x))hits.push(`#${r.id} ${k}: ${x.slice(0,90)}`)}));
  assert.deepStrictEqual(hits,[]);
});
t('pros and cons judge the formula, not the app\'s scheduling',()=>{
  const hits=[];R.forEach(r=>[...(r.pros||[]),...(r.cons||[])].forEach(x=>{if(APP_TALK.test(x))hits.push(`#${r.id}: ${x.slice(0,90)}`)}));
  assert.deepStrictEqual(hits,[]);
});
t('every "better" alternative has a head-to-head and a reason',()=>{
  const bad=[];R.forEach(r=>(r.alternatives||[]).filter(a=>a.relation==='better').forEach(a=>{
    const c=a.compare||{};if(!(c.this&&c.this.length)||!(c.other&&c.other.length)||!(a.note&&a.note.length>40))bad.push(`#${r.id} → ${a.name}`)}));
  assert.deepStrictEqual(bad,[]);
});
t('comparison lines are short enough to read on a phone',()=>{
  const long=[];R.forEach(r=>(r.alternatives||[]).forEach(a=>[...((a.compare||{}).this||[]),...((a.compare||{}).other||[])].forEach(x=>{if(x.length>140)long.push(`#${r.id}: ${x.slice(0,60)}…`)})));
  assert.deepStrictEqual(long,[]);
});
t('no alternative points to a product that was deleted or finished',()=>{
  const gone=/bio-?oil|yeouth niacinamide|mars safranal|effaclar mat/i;const hits=[];
  R.forEach(r=>(r.alternatives||[]).forEach(a=>{if(gone.test(a.name)||gone.test(a.note||''))hits.push(`#${r.id} → ${a.name}`)}));
  assert.deepStrictEqual(hits,[]);
});
t('an alternative is never the product itself',()=>{
  const hits=[];R.filter(r=>r.id!==28/* Avène vs La Roche-Posay thermal water: same generic match words, different brands */).forEach(r=>(r.alternatives||[]).forEach(a=>{const hay=a.name.toLowerCase();if(r.match.every(k=>hay.includes(k)))hits.push(`#${r.id} → ${a.name}`)}));
  assert.deepStrictEqual(hits,[]);
});
t('each of his scheduled products resolves to a review that has content',()=>{
  const prof=seedProfile(get);const missing=[];
  prof.products.filter(p=>p.scheduled).forEach(p=>{const r=get('getProductRank')(p);if(!r||!r.id||!(r.general||'').length)missing.push(p.genericName)});
  assert.deepStrictEqual(missing,[]);
});
console.log('market-relative ranks (2026-10-10)');
const inLibrary=()=>{const prof=seedProfile(get);return prof.products.map(p=>get('getProductRank')(p)).filter(r=>r&&r.id);};
const nums=x=>(String(x).match(/\$(\d+(?:\.\d+)?)/g)||[]).map(v=>+v.slice(1));
t('every "better" pick for a product in his library says what it costs and where to buy it',()=>{
  const bad=[];inLibrary().forEach(r=>(r.alternatives||[]).filter(a=>a.relation==='better').forEach(a=>{if(!a.price||!a.where)bad.push(`#${r.id} → ${a.name}`)}));
  assert.deepStrictEqual(bad,[]);
});
t('no "better" pick costs more than 2x the product it replaces',()=>{
  const bad=[];R.forEach(r=>(r.alternatives||[]).filter(a=>a.relation==='better'&&a.price&&!/own it/i.test(a.price)).forEach(a=>{
    const [alt]=nums(a.price.split('(')[0]);const yours=nums((a.price.split('(')[1]||''));
    if(!alt||!yours.length)bad.push(`#${r.id} → ${a.name}: unreadable price "${a.price}"`);
    else if(alt>2*Math.max(...yours))bad.push(`#${r.id} → ${a.name}: $${alt} vs yours $${Math.max(...yours)}`)}));
  assert.deepStrictEqual(bad,[]);
});
t('a "best" product never has a "better" alternative (best means best on the market)',()=>{
  const bad=R.filter(r=>r.tag==='best'&&(r.alternatives||[]).some(a=>a.relation==='better')).map(r=>`#${r.id}`);
  assert.deepStrictEqual(bad,[]);
});
t('the clinic-price vitamin C pick is gone; the replacement keeps L-ascorbic acid + ferulic',()=>{
  const r=R.find(x=>x.id===5);assert.ok(!/silymarin/i.test(JSON.stringify(r)));
  const a=r.alternatives.find(x=>x.relation==='better');assert.ok(/ferulic/i.test(JSON.stringify(a))&&/L-ascorbic/.test(JSON.stringify(a)));
});
t('re-ranked products: retinol, purifying toner and sun serum have a market upgrade; the 2% BHA is best',()=>{
  [2,7,21].forEach(id=>{const r=R.find(x=>x.id===id);assert.strictEqual(r.tag,'good',`#${id}`);assert.ok(r.alternatives.some(a=>a.relation==='better'),`#${id}`)});
  assert.strictEqual(R.find(x=>x.id===34).tag,'best');
});
t('when he owns something that does the job, that is the pick (retinol → his tretinoin, vitamin C → his Trader Joe\'s, toner → his Anua)',()=>{
  [[2,/Ret-Avit/],[5,/Trader Joe's Vitamin C/],[7,/Anua Heartleaf/]].forEach(([id,re])=>{const a=R.find(x=>x.id===id).alternatives.find(x=>x.relation==='better');assert.ok(re.test(a.name),`#${id} → ${a.name}`);assert.ok(/own it/i.test(a.price),`#${id} price`)});
});
t('his Trader Joe\'s vitamin C gets its own review, separate from the Trader Joe\'s Dewy serum',()=>{
  const rank=(g,b)=>get('getProductRank')({id:'x',genericName:g,brandName:b});
  assert.strictEqual(rank('Vitamin C Serum',"Trader Joe's").id,40);assert.strictEqual(rank('Dewy Skin Serum',"Trader Joe's").id,38);
  assert.strictEqual(rank('Vitamin C Serum',"Trader Joe's").tag,'best');assert.ok(/15%/.test(JSON.stringify(R.find(x=>x.id===40))));
});
t('the Red Bean pore mask review reflects its checked INCI (fragrance-free, kaolin)',()=>{
  const r=R.find(x=>x.id===24);assert.strictEqual(r.tag,'best');assert.ok(/fragrance/i.test(r.pros.join(' '))&&/kaolin/i.test(r.general));
  assert.ok(!(r.alternatives||[]).some(a=>a.relation==='better'));
  assert.strictEqual(get('getProductRank')({id:'x',genericName:'Clay/Pore Cleansing Mask',brandName:'Beauty of Joseon Red Bean Refreshing Pore Mask'}).id,24);
});
console.log('ingredient-based reviews (2026-11-26)');
const libRanks=()=>{const prof=seedProfile(get);const seen=new Set();return prof.products.map(p=>[p,get('getProductRank')(p)]).filter(([p,r])=>r&&r.id&&!seen.has(r.id)&&seen.add(r.id));};
const status=get('inciStatusOf');
t('every product in his library says how well its ingredient list was checked',()=>{
  const bad=[];libRanks().forEach(([p,r])=>{const st=r.inci&&r.inci.status;
    if(!['full','active','none'].includes(st))bad.push(`#${r.id} ${p.genericName}: no status`);
    else if(st!=='none'&&!(r.inci.source||'').trim())bad.push(`#${r.id}: checked but no source`);
    else if(st==='none'&&!(r.inci.ask||'').trim())bad.push(`#${r.id}: unchecked but doesn't say what a photo would settle`);});
  assert.deepStrictEqual(bad,[]);
});
t('every checked review names the key ingredients',()=>{
  const bad=libRanks().filter(([p,r])=>status(r)!=='none'&&!((r.actives||[]).filter(a=>typeof a==='string'&&a.trim()).length)).map(([p,r])=>`#${r.id} ${p.genericName}`);
  assert.deepStrictEqual(bad,[]);
});
t('no "good" point is a marketing claim or a brand\'s reputation',()=>{
  const SELL=/marketing|marketed|\bclaims?\b|\bbrand\b|legitimate|knockoff/i;const hits=[];
  R.forEach(r=>(r.pros||[]).forEach(x=>{if(SELL.test(x))hits.push(`#${r.id}: ${x.slice(0,80)}`)}));
  assert.deepStrictEqual(hits,[]);
});
t('the products whose list still needs a photo are exactly the known five',()=>{
  const prof=seedProfile(get);const need=new Set();prof.products.forEach(p=>{const r=get('getProductRank')(p);if(status(r)==='none')need.add(r.id)});
  assert.deepStrictEqual([...need].sort((a,b)=>a-b),[10,11,16,21,39]);
});
t('reviews corrected by their ingredient lists',()=>{
  const g=id=>JSON.stringify(R.find(x=>x.id===id));
  assert.ok(/no hyaluronic acid/i.test(g(18)),'Marine Hyaluronics has no hyaluronic acid');
  assert.ok(/2% niacinamide/i.test(g(27))&&/adenosine/i.test(g(27)),'Ginseng Essence Water: 2% niacinamide + adenosine');
  assert.ok(!/marketing claims/i.test(g(27)),'Ginseng no longer sells claims as a pro');
  assert.ok(/tea tree leaf oil/i.test(R.find(x=>x.id===6).cons.join(' ')),'Microfoliant: tea tree and grapefruit oils');
  assert.ok(!/glycolic/i.test(R.find(x=>x.id===9).general)&&/peppermint/i.test(R.find(x=>x.id===9).cons.join(' ')),'Some By Mi: no glycolic acid, has peppermint oil');
  assert.ok(/alcohol denat/i.test(R.find(x=>x.id===2).cons.join(' '))&&/fragrance/i.test(R.find(x=>x.id===2).cons.join(' ')),'LRP Retinol B3: alcohol and fragrance');
  assert.ok(/salicylic/i.test(g(29))&&/essential oils/i.test(g(29)),'Caudalie gel cleanser: salicylic acid and essential oils');
});
t('the Purito cream and the PanOxyl wash get their own reviews',()=>{
  const rank=(g,b)=>get('getProductRank')({id:'x',genericName:g,brandName:b});
  const pu=rank('Panthenol Barrier Cream (moisturizer)','Purito Seoul Mighty Bamboo Panthenol Cream');assert.strictEqual(pu.id,44);assert.ok(/10% panthenol/i.test(pu.pros.join(' ')));
  const px=rank('Acne Foaming Wash (10% benzoyl peroxide)','PanOxyl Acne Foaming Wash');assert.strictEqual(px.id,45);assert.ok(/benzoyl peroxide 10%/i.test(px.actives.join(' ')));
});
t('an unreviewed product asks for a photo of its ingredient list',()=>{
  const r=get('getProductRank')({id:'z',genericName:'Mystery Serum',brandName:'Nobody'});
  assert.strictEqual(status(r),'none');assert.ok(/photo/i.test(r.inci.ask));
});
t('the check status survives malformed data',()=>{
  [null,undefined,{},{inci:null},{inci:'full'},{inci:{status:'FULL'}},{inci:{status:7}},{inci:[]}].forEach(x=>assert.strictEqual(status(x),'none',JSON.stringify(x)));
  assert.strictEqual(status({inci:{status:'full'}}),'full');assert.strictEqual(status({inci:{status:'active'}}),'active');
});
t('ingredient lines are short enough to read on a phone',()=>{
  const long=[];R.forEach(r=>(r.actives||[]).forEach(a=>{if(a.length>140)long.push(`#${r.id}: ${a.slice(0,60)}…`)}));
  assert.deepStrictEqual(long,[]);
});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
