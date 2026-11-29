// The swap sheet knows what it's replacing and when a clay mask was last on
// (2026-11-29: the SKIN1004 oil came up as a "Great fit" for the Anua gel
// cleanser the evening after he'd used it).
const assert=require('assert');const fs=require('fs');const {load,plan}=require('./sim');
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const get=load([2026,10,29]);const A=get('swapFitAdjust'),S=get('scoreCandidate'),tier=get('fitTier');
const P=(id,genericName,brandName,frequency='weekly',x={})=>({id,genericName,brandName,session:'pm',frequency,scheduled:true,nextDate:'2026-11-01',...x});
const oil=P(8,'cleansing oil','SKIN1004 Madagascar Centella Light Cleansing Oil');
const anua=P('anua','8 Hyaluronic Acid Moisturizing Gentle Gel Cleanser','Anua','daily');
const cau=P(29,'Purifying Gel Cleanser','Caudalie Vinopure Purifying Gel Cleanser (Paris)','twice-weekly');
const detox=P(32,'Masque Instant Détox','Caudalie'),red=P(24,'Clay/Pore Cleansing Mask','Beauty of Joseon Red Bean Refreshing Pore Mask'),vino=P(10,'hydrating cream mask','Caudalie VinoHydra Masque-Crème Hydratant','three-weekly');
const log=(productId,date)=>({id:Math.random(),productId,date,session:'pm',done:true});
const prof={concerns:['Oiliness','Blackheads / Whiteheads','Enlarged pores'],products:[oil,anua,cau,detox,red,vino],logs:[log(8,'2026-11-28'),log(32,'2026-11-28'),log(29,'2026-11-28'),log(10,'2026-11-28')]};
const ctx=(x)=>({mode:'swap',profile:prof,ds:'2026-11-29',otherActiveProducts:[],...x});
t('an oil cleanse offered for the only wash: marked down, with the reason',()=>{const r=A(oil,ctx({excludeProduct:anua}));assert.strictEqual(r.delta,-50);assert.ok(/first step.*doesn't replace the wash/.test(r.note),r.note);});
t('a gel wash for the gel wash is untouched (even used yesterday — washing daily is fine)',()=>{const r=A(cau,ctx({excludeProduct:anua}));assert.deepStrictEqual(r,{delta:0,note:''});});
t('a gel wash in place of the oil, with a gel wash already on: two washes in a row',()=>{const r=A(cau,ctx({excludeProduct:oil,otherActiveProducts:[anua]}));assert.strictEqual(r.delta,-50);assert.ok(/two washes/.test(r.note));
  assert.strictEqual(A(cau,ctx({excludeProduct:oil,otherActiveProducts:[]})).delta,0,'no other wash: it IS the wash');});
t('"Add a step" doesn\'t judge the swap role (an oil before the wash is a double cleanse)',()=>assert.strictEqual(A(oil,ctx({mode:'add',excludeProduct:null,otherActiveProducts:[anua]})).delta,0));
t('a clay mask the day after a clay mask: marked down — the same one or another one',()=>{
  const d=A(detox,ctx({excludeProduct:vino}));assert.strictEqual(d.delta,-40);assert.ok(/^Used yesterday — a clay mask is meant once a week/.test(d.note),d.note);
  const r=A(red,ctx({excludeProduct:vino}));assert.strictEqual(r.delta,-40);assert.ok(/You had a clay mask \(Masque Instant Détox\) yesterday/.test(r.note),r.note);});
t('a week later the clay masks are fine again; a hydrating mask is never held back',()=>{assert.strictEqual(A(red,ctx({ds:'2026-12-05',excludeProduct:vino})).delta,0);assert.strictEqual(A(detox,ctx({ds:'2026-12-05'})).delta,0);
  assert.strictEqual(A(vino,ctx({excludeProduct:detox})).delta,0);});
t('safe on missing bits',()=>{assert.deepStrictEqual(A(oil,{mode:'swap'}),{delta:0,note:''});assert.deepStrictEqual(A(detox,{mode:'add',profile:{},ds:'2026-11-29'}),{delta:0,note:''});
  assert.doesNotThrow(()=>A(red,ctx({profile:{products:[],logs:[log('gone','2026-11-28'),null]}})));});
// his real Sunday
const rep=['/home/claude/data4/report.txt','/home/claude/data3/report.txt'].find(f=>fs.existsSync(f));
if(rep){const real=get('applyMigrations')(JSON.parse(fs.readFileSync(rep,'utf8')).profile);
  const day=plan(get,real,2)['2026-11-29:pm'];const ex=day.find(p=>get('detectType')(p)==='cleanser');const others=day.filter(p=>p!==ex);
  t('his Sunday (report): the oil is not offered as a fit for the gel wash; a gel wash leads',()=>{assert.ok(ex,'a wash tonight');
    const ids=new Set(day.map(p=>p.id));
    const c=real.products.filter(p=>!ids.has(p.id)).map(p=>{const a=A(p,{mode:'swap',excludeProduct:ex,otherActiveProducts:others,profile:real,ds:'2026-11-29'});const sc=S(p,{session:'pm',ds:'2026-11-29',profile:real,otherActiveProducts:others})+a.delta;return {p,score:a.note?Math.min(sc,14):sc,note:a.note};})
      .filter(x=>!get('addStepIrritationRisks')(real,x.p,'2026-11-29','pm').length).sort((a,b)=>b.score-a.score);
    const sec=get('buildPickerSections')(c,ex);const o=c.find(x=>get('detectType')(x.p)==='cleanser_oil');
    assert.ok(o&&tier(o.score)==='weak'&&o.note,'oil '+(o&&o.score));
    assert.strictEqual(get('detectType')(sec.sections[0].items[0].p),'cleanser',sec.sections[0].items[0].p.genericName);});}
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
