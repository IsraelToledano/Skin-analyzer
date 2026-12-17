// Serves the Google Fonts the app asks for from local @fontsource files
// (/tmp/fonts), so screenshots in this sandbox show the real type.
const fs=require('fs'),path=require('path');
const FAM={'Libre Bodoni':'libre-bodoni','Bodoni Moda':'bodoni-moda','Assistant':'assistant','Frank Ruhl Libre':'frank-ruhl-libre','Cormorant Garamond':'cormorant-garamond','Hanken Grotesk':'hanken-grotesk'};
const base='/tmp/fonts/node_modules/@fontsource';
function css(){let out='';for(const [fam,dir] of Object.entries(FAM)){const d=path.join(base,dir,'files');if(!fs.existsSync(d))continue;
  for(const f of fs.readdirSync(d).filter(f=>f.endsWith('.woff2')&&/-latin-\d+-(normal|italic)\.woff2$/.test(f)||f.endsWith('.woff2')&&/-hebrew-\d+-normal\.woff2$/.test(f))){
    const m=f.match(/-(\d+)-(normal|italic)\.woff2$/);out+=`@font-face{font-family:'${fam}';font-style:${m[2]};font-weight:${m[1]};font-display:block;src:url(https://fonts.local/${dir}/${f}) format('woff2');}\n`;}}
  // Jost as the variable font (any weight, 450 included), like Google serves it
  const vj=path.join(base+'-variable','jost','files');
  for(const st of ['normal','italic'])if(fs.existsSync(path.join(vj,`jost-latin-wght-${st}.woff2`)))out+=`@font-face{font-family:'Jost';font-style:${st};font-weight:100 900;font-display:block;src:url(https://fonts.local/v-jost/jost-latin-wght-${st}.woff2) format('woff2');}\n`;
  return out;}
module.exports=async page=>{const c=css();
  await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:c}));
  await page.route('https://fonts.local/**',r=>{const p=new URL(r.request().url()).pathname.split('/').filter(Boolean);r.fulfill({path:p[0]==='v-jost'?path.join(base+'-variable','jost','files',p[1]):path.join(base,p[0],'files',p[1]),contentType:'font/woff2'});});};
