// Product photos (2026-12-17): every product in his library has one, bar
// the two nobody publishes a photo of; patterns don't cross-match; a
// product's own imageUrl wins; junk never becomes an <img>.
const assert=require('assert');const {load,seedProfile}=require('./sim');
const get=load([2026,11,17]);const prof=seedProfile(get);const img=get('productImageOf');const TABLE=get('PRODUCT_IMAGES');
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const nm=p=>`${p.brandName||''} ${p.genericName||''}`.trim();
const NONE=[/azelaic acid 20%/i];
t('every product in the library has a photo, except the azelaic pack',()=>prof.products.forEach(p=>{
  const none=NONE.some(re=>re.test(nm(p)));assert.ok(none?!img(p):!!img(p),`${nm(p)}: ${img(p)}`);}));
t('every photo is https, and every pattern compiles',()=>TABLE.forEach(([re,us])=>{new RegExp(re,'i');[].concat(us).forEach(u=>assert.ok(/^https:\/\//.test(u),u));}));
t('no two products share a photo (a pattern caught the wrong one)',()=>{const seen={};prof.products.forEach(p=>{const u=img(p);if(!u)return;assert.ok(!seen[u],`${nm(p)} and ${seen[u]}`);seen[u]=nm(p);});});
t('the photo matches the product (brand word in the URL or a known retailer)',()=>prof.products.forEach(p=>{const u=img(p);if(!u)return;
  const words=nm(p).toLowerCase().replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>3);assert.ok(words.some(w=>u.toLowerCase().includes(w))||/pharma-gdd|dodoskin/.test(u),`${nm(p)} → ${u}`);}));
t("a product's own imageUrl wins; a non-https one is ignored; nothing → null",()=>{
  assert.strictEqual(img({brandName:'X',genericName:'Y',imageUrl:'https://e.com/a.jpg'}),'https://e.com/a.jpg');
  assert.strictEqual(img({brandName:'Paula\'s Choice',genericName:'Skin Perfecting 2% BHA Liquid Exfoliant',imageUrl:'javascript:alert(1)'}),img({brandName:'Paula\'s Choice',genericName:'Skin Perfecting 2% BHA Liquid Exfoliant'}));
  assert.strictEqual(img({brandName:'Nobody',genericName:'Unknown Cream'}),null);assert.strictEqual(img(null),null);assert.strictEqual(img({}),null);});
t('a report names the products with no photo, and nothing else',()=>{const r=JSON.parse(get('buildReportData')(prof));
  assert.deepStrictEqual(r.missingPhotos.map(x=>[x.id,x.why]),[['azelaic-acid-20-v1','none found yet']]);
  assert.deepStrictEqual(JSON.parse(get('buildReportData')({products:[null,{id:9,genericName:'Solution',brandName:'The ordinary'}]})).missingPhotos,[{id:9,name:'The ordinary Solution',why:'none found yet'}]);
  assert.deepStrictEqual(JSON.parse(get('buildReportData')({})).missingPhotos,[]);});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
