// 2026-12-29: an alternative he already has says so, from his products as they are.
const assert=require('assert');const fs=require('fs');const {load,seedProfile}=require('./sim');
const get=load([2026,11,29]);const own=get('ownedAlternative'),av=get('altAvailability'),rank=get('getProductRank');
const prof=process.argv[2]?get('applyMigrations')(JSON.parse(fs.readFileSync(process.argv[2],'utf8')).profile):seedProfile(get);const L=prof.products;
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const alts=new Map();L.forEach(p=>(rank(p).alternatives||[]).forEach(a=>alts.set(a.name,a)));
const HIS=/Ret-Avit|Paula's Choice Skin|COSRX Snail 96|Instant D|Some By Mi|AHA 30%|Cetaphil Gentle|Niacinamide 10%|St\. Tropez|Trader Joe/;
t('exactly the ones he has are marked',()=>alts.forEach((a,n)=>assert.strictEqual(!!own(a,L),HIS.test(n),n)));
t('the match is the right product, never the one being reviewed',()=>L.forEach(p=>(rank(p).alternatives||[]).forEach(a=>{const o=own(a,L);if(o)assert.notStrictEqual(o.id,p.id,a.name);})));
t('the Anua cleanser: its Cetaphil alternative is his',()=>{const a=rank(L.find(p=>/Gentle Gel Cleanser/.test(p.genericName))).alternatives[0];assert.ok(/Cetaphil/.test(a.name));assert.deepStrictEqual(av(a,L),{owned:true,rank:'best',text:'In your routine'});});
t('off the routine → on the shelf; gone → no claim, even where the review says "You own it"',()=>{const a=alts.get('Ret-Avit Tretinoin 0.05%');const me=own(a,L);
  assert.strictEqual(av(a,L.map(p=>p===me?{...p,scheduled:false}:p)).text,'On your shelf, not in the routine');assert.deepStrictEqual(av(a,L.filter(p=>p!==me)),{owned:false,text:''});});
t('one he buys and adds is recognised; a near namesake is not',()=>{const a={name:'CeraVe Foaming Facial Cleanser',price:'~$15',where:'iHerb'};
  assert.strictEqual(av(a,[{brandName:'CeraVe',genericName:'Foaming Facial Cleanser'}]).owned,true);
  assert.deepStrictEqual(av(a,[{brandName:'CeraVe',genericName:'Hydrating Foaming Oil Cleanser'}]),{owned:false,text:'~$15 · iHerb'});});
t('junk is survived',()=>{assert.strictEqual(own(null,L),null);assert.strictEqual(own({name:'X'},undefined),null);assert.strictEqual(own({name:'Kiehl\'s Mask'},[null,{}]),null);});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
