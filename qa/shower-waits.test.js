// 2027-01-02, Israel's choice: 20 minutes after the shower before a retinoid,
// 5 before a salicylic leave-on. The timer and the how-to must say the same.
// node qa/shower-waits.test.js [report.txt]
const assert=require('assert');const fs=require('fs');const {load,seedProfile,plan}=require('./sim');const get=load([2027,0,3]);
let n=0;const t=(m,f)=>{f();n++;console.log('  ok   ',m)};
const tip=get('stepTip'),DT=get('detectType'),sal=get('isSalicylicLeaveOn'),M=get('MIGRATIONS').find(m=>m.id==='shower_waits_v1');
const wash=p=>['cleanser','cleanser_oil'].includes(DT(p));
const run=(label,prof)=>{console.log(label);const pl=plan(get,prof,140);
  t('140 evenings: after the wash, retinoid and AHA/peel 20 minutes, salicylic 5; the how-to names the same number',()=>{const seen=new Set();Object.keys(pl).filter(k=>k.endsWith('pm')).forEach(k=>{const l=pl[k];for(let i=0;i+1<l.length;i++){const a=l[i],b=l[i+1];if(!wash(a)&&!a.beforeRetinoid)continue;const want=DT(b)==='retinoid'?20:sal(b)?5:get('isPeelProduct')(b)||get('isLeaveOnAcid')(b)?20:0;if(!want)continue;
    const r=tip(a,b,'pm');assert.strictEqual(r.waitSec,want*60,`${k} ${b.brandName}`);assert(!r.endText);seen.add(`${b.brandName} ${want}`);
    const mins=(b.howTo.match(/(\d+)(?:–\d+)? minutes(?= after)|wait about (\d+) minutes/)||[]);assert.strictEqual(mins[0]&&+(mins[1]||mins[2]),want,`${b.brandName}: ${b.howTo}`);}});assert(seen.size>=6,[...seen].join());});
  t('no text still says 10 minutes after washing or 20–30',()=>prof.products.forEach(p=>assert(!/10 minutes after washing|20–30 minute/.test((p.howTo||'')+(p.waitInstruction||'')),p.brandName)));
  const ret=prof.products.find(p=>/ret-avit/i.test(p.brandName)),b3=prof.products.find(p=>/retinol b3/i.test(p.brandName));
  t('Ret-Avit lets in the Ginseng only; the Retinol B3 no essence',()=>{assert(/no essence except the Ginseng/.test(ret.waitInstruction));assert(/No toner or essence/.test(b3.waitInstruction))});
  t('again: nothing changes; his own texts stay',()=>{assert.strictEqual(M.apply(prof),prof);const own={...prof,products:[{...ret,howTo:'mine',waitInstruction:'my wait'}]};assert.strictEqual(M.apply(own),own)});
  const bha=prof.products.find(p=>/skin perfecting/i.test(p.genericName)),gel=prof.products.find(p=>/gentle gel cleanser/i.test(p.genericName));
  t('a BHA added in the morning (washed at the sink) keeps the short wait',()=>assert.strictEqual(tip(gel,bha,'am').waitSec,120));
};
run('the seed',seedProfile(get));
t('empty and malformed profiles are left alone',()=>[{},{products:[null,{}]},{products:[]}].forEach(e=>assert.strictEqual(M.apply(e),e)));
if(process.argv[2])run('his report',get('applyMigrations')(JSON.parse(fs.readFileSync(process.argv[2],'utf8')).profile));
console.log(`\n${n} passed`);
