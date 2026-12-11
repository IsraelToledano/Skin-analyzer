// stepTip: what to do before the next step, shown when a step is ticked (2026-10-26).
const assert=require('assert');const {load,seedProfile,plan}=require('./sim');const {P}=require('./fixture');
const get=load([2026,9,26]);
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const tip=get('stepTip');const L=(a,b)=>{const r=tip(a,b);return r?r.lines.join(' '):'';};
const cl=P(1,'Gel Cleanser','pm','daily'),oil=P(8,'cleansing oil','pm','weekly',{brandName:'SKIN1004'}),ton=P(25,'Hydrating/Soothing Toner','both','daily');
const ha=P(18,'Hydrating Serum','pm','daily',{brandName:'The Ordinary Marine Hyaluronics'}),ret=P(4,'Topical Retinoid Cream 0.05%','pm','daily',{brandName:'Ret-Avit (Tretinoin 0.05% w/w)'});
const vc=P(5,'Vitamin C Serum','am','daily',{brandName:"Pura d'or 20%",waitInstruction:'Wait 1-2 minutes after the toner'}),mo=P(19,'water gel moisturizer','both','daily'),spf=P(21,'Sunscreen Serum SPF 50','am','daily');
const bha=P(35,'Skin Perfecting 2% BHA Liquid Exfoliant','pm','weekly'),clay=P(32,'Masque Instant Détox','pm','weekly',{brandName:'Caudalie'}),tan=P(41,'Illuminating Self-Tan Drops','pm','weekly',{brandName:'Tan-Luxe THE FACE'});
const lip=P(16,'overnight lip sleeping mask','pm','daily'),snail=P(17,'Snail 96 Mucin Power Essence','pm','daily');
t('hyaluronic acid after a toner: put it on damp skin, mist if dried',()=>assert.ok(/damp from the toner/.test(L(ton,ha))&&/mist/.test(L(ton,ha))));
t('hyaluronic acid after something dry: mist water first',()=>assert.ok(/Mist or pat a little water/.test(L(mo,ha))));
t('a cleanser named "hyaluronic" is not treated as hyaluronic serum',()=>assert.ok(!get('isHyaluronicLeaveOn')(P(2,'8 Hyaluronic Acid Moisturizing Gentle Gel Cleanser','pm','daily'))));
t('retinoid after washing: wait until completely dry',()=>assert.ok(/completely dry/.test(L(cl,ret))&&/10 minutes/.test(L(cl,ret))));
t('retinoid → moisturizer: let it absorb a minute',()=>assert.ok(/absorb for a minute/.test(L(ret,mo))));
t('vitamin C right after the wash says wait till not wet — not "after the toner"',()=>{const x=L(cl,vc);assert.ok(/isn't wet/.test(x)&&!/after the toner/.test(x),x);});
t('vitamin C → moisturizer: a minute to sink in',()=>assert.ok(/minute to sink in/.test(L(vc,mo))));
t('moisturizer → sunscreen: wait until not tacky',()=>assert.ok(/tacky/.test(L(mo,spf))));
t('oil cleanse → gel cleanser: rinse the oil off',()=>assert.ok(/Rinse the oil off/.test(L(oil,cl))));
t('clay mask → next: rinse the mask off',()=>assert.ok(/Rinse the mask off/.test(L(clay,snail))));
t('leave-on BHA → toner: wait 2–3 minutes',()=>assert.ok(/2–3 minutes/.test(L(bha,ton))));
t('self-tan: blend before, wash hands after',()=>{assert.ok(/blend into the hairline/.test(L(mo,tan)));assert.ok(/Wash your hands/.test(L(tan,lip)));});
t('leave-on cream mask → moisturizer: 10 minutes, wipe the excess, no rinse (or overnight)',()=>{const vino=P(10,'hydrating cream mask','pm','twice-weekly',{brandName:'Caudalie VinoHydra Masque-Crème Hydratant'});
  const x=L(vino,mo);assert.ok(/10 minutes/.test(x)&&/don't rinse/.test(x)&&/overnight/.test(x),x);assert.ok(!/Rinse the mask off/.test(x));});
t('the next product\'s own how-to is added last',()=>{const r=tip(cl,{...ret,howTo:'A pea-sized amount.'});assert.strictEqual(r.lines[r.lines.length-1],'A pea-sized amount.');assert.ok(/completely dry/.test(r.lines[0]));});
t('a how-to alone is enough for a tip (toner → niacinamide)',()=>{const r=tip(ton,P(9,'Niacinamide 10% + Zinc 1%','am','daily',{howTo:'A few drops.'}));assert.deepStrictEqual(r.lines,['A few drops.']);});
t('a blank how-to adds nothing',()=>assert.strictEqual(tip(ton,{...snail,howTo:'  '}),null));
t('nothing worth saying → null (toner → essence, essence → moisturizer, moisturizer → lip)',()=>{assert.strictEqual(tip(ton,snail),null);assert.strictEqual(tip(snail,mo),null);assert.strictEqual(tip(mo,lip),null);});
t('the title names the next step',()=>assert.strictEqual(tip(cl,ret).title,'Before Topical Retinoid Cream 0.05%'));
t('a product\'s own note is used for types with no built-in tip',()=>assert.ok(/pea-sized/.test(L(ton,P(50,'Eye Cream','pm','daily',{waitInstruction:'Use a pea-sized amount'})))));
t('no next step or missing input → null, never throws',()=>{assert.strictEqual(tip(mo,null),null);assert.strictEqual(tip(null,mo),null);tip({id:1},{id:2});});
t('his real week: every tip is short (≤ 3 lines, each under 240 chars)',()=>{const pl=plan(get,seedProfile(get),14);
  Object.values(pl).forEach(l=>{for(let i=0;i<l.length-1;i++){const r=tip(l[i],l[i+1]);if(r){assert.ok(r.lines.length<=3);r.lines.forEach(x=>assert.ok(x.length<240,x));}}});});
console.log('wait countdown (2026-11-26)');
const W=get('parseWaitSeconds');
t('reads how long a tip says to wait',()=>{
  [['Wait 1–2 minutes until your skin isn\'t wet',120],['Wait 1-2 minutes after the toner',120],['Let it absorb for 2–3 minutes before X.',180],
   ['Give it about a minute to sink in before X.',60],['Let it absorb for a minute before X.',60],
   ['Pat dry and wait until your skin is completely dry (about 10 minutes after washing)',600],
   ['Wait until the moisturizer isn\'t tacky (1–2 minutes) so the sunscreen spreads evenly.',120],
   ['Leave it on about 10 minutes, then wipe off what hasn\'t sunk in',600],['Wait 30 seconds',30],['Wait 1 to 2 minutes',120]
  ].forEach(([s,n])=>assert.strictEqual(W(s),n,s));
});
t('no countdown for lines that aren\'t a wait, or name no time',()=>{
  ['Rinse it off (10 minutes max) and pat dry — a little tingling is normal.','Make sure your skin is completely dry first.',
   'Rinse the mask off with lukewarm water and pat dry.','A pea-sized amount for the whole face.','5–10 minutes, then rinse',
   'Use enough: about two finger-lengths (¼ teaspoon) for face and neck.','SPF 50 sunscreen','Wash your hands now so your palms don\'t tan.'
  ].forEach(s=>assert.strictEqual(W(s),0,s));
});
t('malformed input → 0, never throws; huge numbers are capped at 30 minutes',()=>{
  [null,undefined,42,{},[],'','wait','wait 0 minutes','wait -5 minutes','wait NaN minutes'].forEach(x=>assert.strictEqual(W(x),0,String(x)));
  assert.strictEqual(W('wait 9999 minutes'),1800);assert.strictEqual(W('wait '+'1'.repeat(5000)+' minutes'),1800);
});
t('a tip that says to wait carries the wait; others don\'t',()=>{
  assert.strictEqual(tip(cl,ret).waitSec,600);assert.strictEqual(tip(cl,vc).waitSec,120);assert.strictEqual(tip(vc,mo).waitSec,60);
  assert.strictEqual(tip(mo,spf).waitSec,120);assert.strictEqual(tip(bha,ton).waitSec,180);assert.strictEqual(tip(ret,mo).waitSec,60);
  assert.strictEqual(tip(oil,cl).waitSec,undefined);assert.strictEqual(tip(clay,snail).waitSec,undefined);
});
t('the next product\'s own how-to never starts a countdown',()=>{
  const r=tip(ton,P(9,'Clay mask','pm','weekly',{howTo:'Even layer on clean, dry skin. 5–10 minutes, then rinse.'}));assert.ok(r&&r.waitSec===undefined,JSON.stringify(r));
});
t('the countdown reads m:ss',()=>{const f=get('fmtCountdown');assert.strictEqual(f(120),'2:00');assert.strictEqual(f(61),'1:01');assert.strictEqual(f(9),'0:09');assert.strictEqual(f(0),'0:00');assert.strictEqual(f(-3),'0:00');assert.strictEqual(f('x'),'0:00');});
t('his real two weeks: every wait is between 30 seconds and 10 minutes',()=>{const pl=plan(get,seedProfile(get),14);let n=0;
  Object.values(pl).forEach(l=>{for(let i=0;i<l.length-1;i++){const r=tip(l[i],l[i+1]);if(r&&r.waitSec){n++;assert.ok(r.waitSec>=30&&r.waitSec<=600,`${l[i].genericName} → ${l[i+1].genericName}: ${r.waitSec}`);}}});
  assert.ok(n>0,'some tips in his routine have a countdown');});
console.log('clay mask timer (2026-11-28)');
const NEWD="On clean, dry skin, a thin even layer — a bit more on the nose, forehead and chin, away from the eyes and lips. 10 minutes, don't let it dry and crack. Then rinse with lukewarm water, massaging gently, and pat dry.";
const pan=P(43,'Panthenol Barrier Cream (moisturizer)','pm','daily',{brandName:'Purito Seoul Mighty Bamboo Panthenol Cream'});
t('ticking the Détox mask on: leave it 10 minutes (counted down), then rinse — and a "rinse now" when it ends',()=>{
  const r=tip({...clay,howTo:NEWD},pan);assert.ok(r,'a tip');assert.strictEqual(r.waitSec,600);
  assert.ok(/^Leave it on 10 minutes, then rinse it off with lukewarm water and pat dry\.$/.test(r.lines[0]),r.lines[0]);
  assert.ok(/rinse the mask off now/.test(r.endText),r.endText);});
t('the mask time comes from its own how-to: "5–10 minutes" → 10, "10 minutes max" → 10, "15 min" → 15',()=>{
  const S=get('maskLeaveSeconds');
  assert.strictEqual(S({howTo:'Even layer on clean, dry skin. 5–10 minutes, then massage with warm water and rinse well.'}),600);
  assert.strictEqual(S({howTo:'Thin layer, away from eyes and mouth. 10 minutes max, then rinse with warm water.'}),600);
  assert.strictEqual(S({howTo:'Leave 15 min.'}),900);assert.strictEqual(S({howTo:'Leave 1 minute.'}),60);
  [null,{},{howTo:''},{howTo:'Roll the capsules until the colour changes, then rinse.'},{howTo:'0 minutes'},{howTo:42}].forEach(x=>assert.strictEqual(S(x),0,JSON.stringify(x)));
  assert.strictEqual(S({howTo:'999 minutes'}),1800);});
t('a mask with no time in its how-to keeps the plain rinse line and no countdown',()=>{
  const mel=P(33,'Dubai Peptide Clay Mask','pm','weekly',{brandName:'Dr.Melaxin',howTo:'Spread over dry skin. Roll the capsules until the colour changes, then rinse with warm water.'});
  const r=tip(mel,pan);assert.ok(/Rinse the mask off/.test(r.lines[0]));assert.strictEqual(r.waitSec,undefined);assert.strictEqual(r.endText,undefined);});
t('only wash-off masks get an end note — other timed tips close by themselves as before',()=>{
  assert.strictEqual(tip(cl,ret).endText,undefined);assert.strictEqual(tip(bha,ton).endText,undefined);
  const vino=P(10,'hydrating cream mask','pm','weekly',{brandName:'Caudalie VinoHydra Masque-Crème Hydratant',howTo:'A generous layer, 10 minutes, then wipe off.'});
  assert.strictEqual(tip(vino,mo).endText,undefined);});
t('the Détox how-to: old text replaced, his own words kept, an empty one filled, idempotent',()=>{
  const M=get('MIGRATIONS').find(m=>m.id==='detox_mask_howto_v2');assert.ok(M);
  const mk=h=>({products:[{...clay,howTo:h},{...pan}]});
  const a=M.apply(mk('A light layer on clean skin. 5–10 minutes, then rinse off.'));assert.strictEqual(a.products[0].howTo,NEWD);assert.strictEqual(a.products[1].howTo,undefined);
  assert.strictEqual(M.apply(a),a,'second run changes nothing');
  const own=mk('My own way.');assert.strictEqual(M.apply(own),own);
  assert.strictEqual(M.apply(mk('')).products[0].howTo,NEWD);
  assert.strictEqual(get('maskLeaveSeconds')(a.products[0]),600);
  assert.ok(NEWD.length<240&&/away from the eyes/.test(NEWD)&&/dry skin/.test(NEWD)&&/lukewarm/.test(NEWD));
  assert.doesNotThrow(()=>M.apply({}));});
console.log('the other gaps (2026-11-28)');
const G=get('MIGRATIONS').find(m=>m.id==='how_to_gaps_2026_11_28_v1');
const peel=P(22,'chemical exfoliant / peeling solution','pm','8-weekly',{brandName:'The Ordinary AHA 30% + BHA 2% Peeling Solution'});
t('the AHA 30% peel: whole-face use, dry skin, eyes; and a 10-minute countdown with "rinse now"',()=>{
  const out=G.apply({products:[{...peel,howTo:'Spot use: dab on the spot only, 10 minutes max, then rinse.'}]}).products[0];
  assert.ok(/Spot use/.test(out.howTo)&&/whole face/.test(out.howTo)&&/dry skin/.test(out.howTo)&&/away from the eyes/.test(out.howTo)&&/10 minutes max/.test(out.howTo),out.howTo);
  const r=tip(out,pan);assert.strictEqual(r.waitSec,600);assert.ok(/Leave it on 10 minutes at most/.test(r.lines[0])&&/rinse sooner if it burns/.test(r.lines[0]),r.lines[0]);assert.ok(/rinse it off now/.test(r.endText));
  const bare=tip(peel,pan);assert.ok(/10 minutes max/.test(bare.lines[0]));assert.strictEqual(bare.waitSec,undefined);});
t('Dr.Melaxin gets its 5 minutes (a timer); the Red Bean mask its eyes and lips and lukewarm water',()=>{
  const mel=P(33,'Dubai Peptide Clay Mask','pm','weekly',{brandName:'Dr.Melaxin',howTo:"Spread over dry skin, away from eyes and mouth. Roll the capsules until they're crushed and the colour changes, then rinse with warm water."});
  const red=P(24,'Clay/Pore Cleansing Mask','pm','weekly',{brandName:'Beauty of Joseon Red Bean Refreshing Pore Mask',howTo:'Even layer on clean, dry skin. 5–10 minutes, then massage with warm water and rinse well.'});
  const [m2,r2]=G.apply({products:[mel,red]}).products;
  assert.ok(/5 minutes/.test(m2.howTo)&&/lukewarm/.test(m2.howTo)&&/away from the eyes and lips/.test(m2.howTo),m2.howTo);
  assert.strictEqual(tip(m2,pan).waitSec,300);assert.ok(/Leave it on 5 minutes/.test(tip(m2,pan).lines[0]));
  assert.ok(/away from the eyes and lips/.test(r2.howTo)&&/lukewarm/.test(r2.howTo)&&/5–10 minutes/.test(r2.howTo),r2.howTo);assert.strictEqual(tip(r2,pan).waitSec,600);});
t('the two evening gel cleansers get the wash line; the toner, essences and his own words do not change',()=>{
  const anua=P('anua-hyaluronic-gel-cleanser-v1','8 Hyaluronic Acid Moisturizing Gentle Gel Cleanser','pm','daily',{brandName:'Anua'});
  const cau=P(29,'Purifying Gel Cleanser','pm','twice-weekly',{brandName:'Caudalie Vinopure Purifying Gel Cleanser (Paris)'});
  const ton2=P(25,'Hydrating/Soothing Toner','both','daily',{brandName:'Anua Heartleaf 77% Soothing Toner'});
  const mine=P(30,'Glycolic Acid 7% Toning Solution','pm','weekly',{brandName:'The Ordinary',howTo:'My own way.'});
  const out=G.apply({products:[anua,cau,ton2,snail,mine]}).products;
  assert.ok(/30 seconds/.test(out[0].howTo)&&/30 seconds/.test(out[1].howTo));assert.ok(!out[2].howTo&&!out[3].howTo);assert.strictEqual(out[4].howTo,'My own way.');
  const once=G.apply({products:[anua,cau]});assert.strictEqual(G.apply(once),once,'idempotent');assert.doesNotThrow(()=>G.apply({}));});
t('every new how-to fits a tip line (under 240 characters)',()=>{const pr=[P(22,'peeling solution','pm','weekly',{brandName:'AHA 30%'}),P(33,'Dubai Peptide Clay Mask','pm','weekly'),P(24,'x','pm','weekly',{brandName:'Red Bean Refreshing Pore Mask'}),P(30,'Glycolic Acid 7% Toning Solution','pm','weekly'),P(29,'Vinopure Purifying Gel Cleanser','pm','weekly')];
  G.apply({products:pr}).products.forEach(p=>assert.ok(p.howTo&&p.howTo.length<240,p.genericName+' '+(p.howTo||'').length));});
t('reading time: at least a minute, longer for longer text, capped at 5 minutes',()=>{const R=get('tipReadSeconds');
  assert.strictEqual(R({title:'Before X',lines:['Short.']}),60);
  const w=n=>Array(n).fill('word').join(' ');
  assert.strictEqual(R({title:'',lines:[w(40)]}),60,'40 words = 60 s');
  assert.strictEqual(R({title:'',lines:[w(80)]}),120,'80 words = 120 s');
  assert.ok(R({title:'Before X',lines:[w(60),w(30)]})>R({title:'Before X',lines:[w(60)]}),'more text, more time');
  assert.strictEqual(R({title:'',lines:[w(5000)]}),300,'capped at 5 minutes');
  [null,undefined,{},{lines:null},{title:5,lines:[null,7,'']},'x',{lines:'not an array'}].forEach(x=>assert.strictEqual(R(x),60,JSON.stringify(x)));});
t('every real tip gets at least a minute, and long how-tos get more',()=>{const R=get('tipReadSeconds');
  const pairs=[[cl,ret],[ret,mo],[cl,vc],[mo,spf],[oil,cl],[clay,snail],[bha,ton],[mo,tan],[ton,ha]];
  pairs.forEach(([a,b])=>{const r=tip(a,b);assert.ok(r,'tip for '+b.genericName);assert.ok(R(r)>=60);});
  const long=tip(cl,{...ret,howTo:Array(70).fill('word').join(' ')});assert.ok(R(long)>60,String(R(long)));});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
