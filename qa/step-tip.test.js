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
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
