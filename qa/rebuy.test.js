// 2026-12-29: "good" next to "as good as" a "best" confused him; and a product
// not worth buying again says so.
const assert=require('assert');const {load,seedProfile}=require('./sim');const get=load([2026,11,29]);const L=seedProfile(get).products;
const rank=get('getProductRank'),own=get('ownedAlternative'),V=get('rebuyVerdict'),W={best:2,good:1,bad:0};
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const pairs=[];L.forEach(p=>(rank(p).alternatives||[]).forEach(a=>{const o=own(a,L);if(o)pairs.push([p,a,o]);}));
t('"as good" only between equal ranks; "better" never points down',()=>pairs.forEach(([p,a,o])=>{const x=W[rank(p).tag],y=W[rank(o).tag];
  if(a.relation==='as-good')assert.strictEqual(x,y,`${p.genericName} vs ${a.name}`);if(a.relation==='better')assert.ok(y>=x,`${p.genericName} vs ${a.name}`);}));
const G=L.find(p=>/Ginseng/.test(p.genericName))||{id:'g',genericName:'Ginseng Essence Water',brandName:'Beauty of Joseon'};
t('the Ginseng: the snail essence is better, and it isn\'t worth rebuying',()=>{assert.strictEqual(rank(G).alternatives[0].relation,'better');assert.strictEqual(V(G,L).label,"Don't rebuy");});
t('a "better" one he owns → a rebuy verdict on the weaker one',()=>pairs.filter(([,a])=>a.relation==='better').forEach(([p])=>assert.ok(V(p,L),p.genericName)));
t('every verdict names a real reviewed product, and has a reason',()=>Object.entries(get('REBUY')).forEach(([id,v])=>{const R=get('RANK_DATA');assert.ok(R.some(r=>r.id===+id),id);assert.ok(v.why.length>20);const o=v.by||v.one;if(o){const r=rank({brandName:o});assert.ok(r.id!=null&&r.id!==+id,o);if(v.by)assert.ok(!get('REBUY')[r.id]||get('REBUY')[r.id].one,`${o} is itself not worth rebuying`);}}));
t('the verdict falls when the product that replaces it is gone',()=>assert.strictEqual(V(G,L.filter(p=>!/Snail/.test(p.brandName||''))),null));
t('"one of two" is mutual',()=>Object.entries(get('REBUY')).filter(([,v])=>v.one).forEach(([id,v])=>{const o=get('REBUY')[rank({brandName:v.one}).id];assert.strictEqual(rank({brandName:o.one}).id,+id);}));
t('nothing for the ones worth replacing, or for junk',()=>{[/Ret-Avit/,/Paula/,/Snail/,/Red Bean Water Gel/,/Anua/].forEach(re=>assert.strictEqual(V(L.find(p=>re.test(p.brandName||'')),L),null));assert.strictEqual(V(null,L),null);assert.strictEqual(V({},[]),null);});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
