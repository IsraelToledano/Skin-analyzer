// Serves the Google Fonts the app asks for from local @fontsource files
// (/tmp/fonts), so screenshots in this sandbox show the real type.
const fs=require('fs'),path=require('path');
const FAM={'Bodoni Moda':'bodoni-moda','Jost':'jost','Assistant':'assistant','Frank Ruhl Libre':'frank-ruhl-libre','Cormorant Garamond':'cormorant-garamond','Hanken Grotesk':'hanken-grotesk'};
const base='/tmp/fonts/node_modules/@fontsource';
function css(){let out='';for(const [fam,dir] of Object.entries(FAM)){const d=path.join(base,dir,'files');if(!fs.existsSync(d))continue;
  for(const f of fs.readdirSync(d).filter(f=>f.endsWith('.woff2')&&/-latin-\d+-(normal|italic)\.woff2$/.test(f)||f.endsWith('.woff2')&&/-hebrew-\d+-normal\.woff2$/.test(f))){
    const m=f.match(/-(\d+)-(normal|italic)\.woff2$/);out+=`@font-face{font-family:'${fam}';font-style:${m[2]};font-weight:${m[1]};font-display:block;src:url(https://fonts.local/${dir}/${f}) format('woff2');}\n`;}}
  return out;}
module.exports=async page=>{const c=css();
  await page.route('https://fonts.googleapis.com/**',r=>r.fulfill({contentType:'text/css',body:c}));
  await page.route('https://fonts.local/**',r=>{const p=new URL(r.request().url()).pathname.split('/').filter(Boolean);r.fulfill({path:path.join(base,p[0],'files',p[1]),contentType:'font/woff2'});});};
