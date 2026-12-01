// The ten ideas he accepted on 2026-11-28/30, built 2026-11-30: night kind +
// week strip, check-up, weekly check-in, dark mode (sunset), backup; plus the
// Ginseng essence back to the evenings.
const assert=require('assert');const fs=require('fs');const {load,plan}=require('./sim');
let pass=0,fail=0;const t=(n,fn)=>{try{fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const at=async(n,fn)=>{try{await fn();pass++;console.log('  ok  ',n)}catch(e){fail++;console.log('  FAIL',n,'\n       ',e.message.split('\n')[0])}};
const get=load([2026,10,30]);
const P=(id,genericName,brandName,x={})=>({id,genericName,brandName,session:'pm',frequency:'weekly',scheduled:true,...x});
const NK=get('nightKind');
const tret=P(1,'Topical Retinoid Cream 0.05%','Tretinoin'),ret=P(2,'Retinol Serum','La Roche-Posay Retinol B3 Serum'),
  bha=P(3,'Skin Perfecting 2% BHA Liquid Exfoliant',"Paula's Choice"),bha2=P(4,'Blemish Control Salicylic Acid Serum','Caudalie Vinopure'),
  gly=P(5,'Glycolic Acid 7% Toning Solution','The Ordinary'),micro=P(6,'Daily Microfoliant','Dermalogica'),
  clay=P(7,'Masque Instant Détox','Caudalie'),hyd=P(8,'hydrating cream mask','Caudalie VinoHydra Masque-Crème Hydratant'),
  gel=P(9,'Purifying Gel Cleanser','Caudalie Vinopure Purifying Gel Cleanser'),sa=P(10,'Gentle Exfoliating SA Cleanser','Cetaphil'),
  moist=P(11,'Panthenol Barrier Cream (moisturizer)','Purito'),aze=P(12,'Azelaic Acid 20%','Azelaic');
console.log('night kind');
t('a retinoid decides it: tretinoin vs retinol',()=>{assert.strictEqual(NK([gel,tret,hyd,moist]).key,'tretinoin');assert.strictEqual(NK([gel,ret,moist]).key,'retinol');assert.strictEqual(NK([gel,ret,moist]).label,'Retinol night');});
t('leave-on salicylic only → BHA night; any other acid → Acid night',()=>{assert.strictEqual(NK([gel,bha,moist]).key,'bha');assert.strictEqual(NK([bha2,moist]).key,'bha');assert.strictEqual(NK([gel,gly,moist]).key,'acid');assert.strictEqual(NK([micro,moist]).key,'acid');});
t('clay mask → Mask night; a hydrating mask, an acid face wash, azelaic or nothing → Rest',()=>{assert.strictEqual(NK([gel,clay,moist]).key,'mask');[[gel,hyd,moist],[sa,moist],[aze,moist],[],null,[null,{}]].forEach(l=>assert.strictEqual(NK(l).key,'rest',JSON.stringify(l&&l.map(p=>p&&p.genericName))));});
t('every kind has a label and a short tag',()=>Object.values(get('NIGHT_KINDS')).forEach(k=>assert.ok(k.label&&k.short&&k.short.length<=7&&k.color)));
const repPath=['/home/claude/data6/report.txt','/home/claude/data5/report.txt'].find(f=>fs.existsSync(f));
if(repPath){const real=get('applyMigrations')(JSON.parse(fs.readFileSync(repPath,'utf8')).profile);const pl=plan(get,real,21);
  t('his week: Sun tret · Mon BHA · Tue tret · Wed rest · Thu retinol · Fri BHA · Sat mask',()=>{
    const want={'2026-11-30':'bha','2026-12-01':'tretinoin','2026-12-02':'rest','2026-12-03':'retinol','2026-12-04':'bha','2026-12-05':'mask','2026-12-06':'tretinoin'};
    Object.entries(want).forEach(([d,k])=>assert.strictEqual(NK(pl[d+':pm']||[]).key,k,d));});
  console.log('ginseng');
  t('the Ginseng essence is off the mornings, so no morning has it with the niacinamide 10%',()=>{
    const g=real.products.find(p=>/ginseng essence/i.test(p.genericName));assert.strictEqual(g.session,'pm');
    Object.keys(pl).filter(k=>k.endsWith(':am')).forEach(k=>assert.ok(!pl[k].some(p=>/ginseng/i.test(p.genericName)),k));});
  t('…and it still runs in the evenings, never on a retinoid night',()=>{
    const ev=Object.keys(pl).filter(k=>k.endsWith(':pm')&&pl[k].some(p=>/ginseng/i.test(p.genericName)));assert.ok(ev.length>=1,'some evening');
    ev.forEach(k=>assert.ok(!['tretinoin','retinol'].includes(NK(pl[k]).key),k));});}
t('Ginseng migration: only from the morning; idempotent',()=>{const M=get('MIGRATIONS').find(m=>m.id==='ginseng_to_evenings_v1');
  const g={id:27,genericName:'Ginseng Essence Water',brandName:'Beauty of Joseon',session:'am'};
  const a=M.apply({products:[g]});assert.strictEqual(a.products[0].session,'pm');assert.strictEqual(M.apply(a),a);
  const both={products:[{...g,session:'both'}]};assert.strictEqual(M.apply(both),both);assert.doesNotThrow(()=>M.apply({}));});
console.log('week strip');
t('Sunday to Saturday around the day',()=>{const W=get('weekOf');const w=W(new Date(2026,10,30));assert.strictEqual(w.length,7);
  assert.deepStrictEqual(w.map(d=>get('dateStr')(d)),['2026-11-29','2026-11-30','2026-12-01','2026-12-02','2026-12-03','2026-12-04','2026-12-05']);
  assert.strictEqual(get('dateStr')(W(new Date(2026,10,29))[0]),'2026-11-29');assert.strictEqual(get('dateStr')(W(new Date(2026,11,5))[6]),'2026-12-05');
  assert.strictEqual(get('dateStr')(W(new Date(2027,0,1))[0]),'2026-12-27','across the year');});
console.log('check-up and check-in');
t('check-up: next 30 days after the last; due from that day',()=>{const C=get('checkupStatus');
  assert.deepStrictEqual(C('2026-11-30','2026-11-30'),{last:'2026-11-30',next:'2026-12-30',due:false,daysLeft:30});
  assert.strictEqual(C('2026-12-29','2026-11-30').due,false);assert.strictEqual(C('2026-12-30','2026-11-30').due,true);assert.strictEqual(C('2027-02-01','2026-11-30').daysLeft,0);});
t('check-in: due with none, or 7+ days since the last; not when snoozed today',()=>{const D=get('checkinDue');
  assert.strictEqual(D({},'2026-11-30'),true);assert.strictEqual(D({skinCheckins:[{date:'2026-11-25',answer:'good'}]},'2026-11-30'),false);
  assert.strictEqual(D({skinCheckins:[{date:'2026-11-23',answer:'good'}]},'2026-11-30'),true);
  assert.strictEqual(D({checkinSnooze:'2026-11-30'},'2026-11-30'),false);assert.strictEqual(D({checkinSnooze:'2026-11-29'},'2026-11-30'),true);
  assert.strictEqual(D({skinCheckins:[null,{},{date:5},'x']},'2026-11-30'),true);assert.strictEqual(D(null,'2026-11-30'),true);});
t('recording one: replaces the same day, keeps the history, clears the snooze',()=>{const R=get('recordCheckin');
  const a=R({skinCheckins:[{date:'2026-11-23',answer:'dry'}],checkinSnooze:'2026-11-30'},'oily','2026-11-30');
  assert.deepStrictEqual(a.skinCheckins,[{date:'2026-11-23',answer:'dry'},{date:'2026-11-30',answer:'oily'}]);assert.strictEqual(a.checkinSnooze,null);
  assert.deepStrictEqual(R({skinCheckins:a.skinCheckins},'good','2026-11-30').skinCheckins.map(c=>c.answer),['dry','good']);
  const many={skinCheckins:Array.from({length:150},(_,i)=>({date:`2020-01-${i}`,answer:'good'}))};assert.strictEqual(R(many,'good','2026-11-30').skinCheckins.length,104);});
t('the built cards left the list; their decisions don\'t count as open',()=>{const ids=get('IDEAS').map(s=>s.id);
  ['ux-week-glance','ux-cleanup','ui-night-badge','ui-header','ui-dark','mech-monthly-ask','mech-auto','mech-backup','mech-rules','mech-checkin'].forEach(id=>assert.ok(!ids.includes(id),id));
  assert.strictEqual(new Set(ids).size,ids.length);
  const real=repPath?JSON.parse(fs.readFileSync(repPath,'utf8')).profile:{};assert.strictEqual(get('suggestionSummary')(real).open,0);
  assert.ok(get('CLAUDE_CHANGES').length>=1&&get('CLAUDE_CHANGES').every(c=>/^\d{4}-\d\d-\d\d$/.test(c.date)&&c.text));});
console.log('dark mode');
t('Tel Aviv, Nov 30: sunrise ~06:22, sunset ~16:36; June 21 sunset ~19:49',()=>{const S=get('sunTimes');const m=d=>d.getUTCHours()*60+d.getUTCMinutes();
  const n=S(new Date(2026,10,30),32.08,34.81);assert.ok(Math.abs(m(n.sunrise)-(4*60+22))<=6&&Math.abs(m(n.sunset)-(14*60+36))<=6,`${n.sunrise.toISOString()} ${n.sunset.toISOString()}`);
  const j=S(new Date(2026,5,21),32.08,34.81);assert.ok(Math.abs(m(j.sunset)-(16*60+49))<=8,j.sunset.toISOString());});
t('auto: dark with the phone dark or after sunset; pinned light/dark win',()=>{const W=get('wantsDark');const noon=new Date(2026,10,30,12,0);
  const night=new Date(get('sunTimes')(new Date(2026,10,30),32.08,get('lonFor')(noon)).sunset.getTime()+60000);
  assert.strictEqual(W('auto',noon,false),false);assert.strictEqual(W('auto',noon,true),true);assert.strictEqual(W('auto',night,false),true);
  assert.strictEqual(W('light',night,true),false);assert.strictEqual(W('dark',noon,false),true);});
t('switching the theme recolors everything, the rank and list colors too; and back',()=>{const T=get('T'),A=get('applyTheme'),RS=get('RANK_STYLE'),LS=get('LIST_STATUS_STYLE'),FS=get('FIT_TIER_STYLE');
  const light={bg:T.bg,card:T.card,green:RS.best.color,red:LS.missed.color,acc:FS.good.color};
  A(true);assert.notStrictEqual(T.bg,light.bg);assert.strictEqual(T.card,get('THEME_DARK').card);assert.strictEqual(RS.best.color,get('THEME_DARK').green);assert.strictEqual(LS.missed.color,get('THEME_DARK').red);assert.strictEqual(FS.good.color,get('THEME_DARK').accent);
  A(false);assert.deepStrictEqual({bg:T.bg,card:T.card,green:RS.best.color,red:LS.missed.color,acc:FS.good.color},light);
  Object.keys(get('THEME_LIGHT')).forEach(k=>assert.ok(k in get('THEME_DARK'),'dark has '+k));});
t('the theme choice: auto unless "light" or "dark" is stored',()=>{const ls=get('localStorage');const R=get('readThemePref');
  assert.strictEqual(R(),'auto');ls.setItem('skinritual_theme','dark');assert.strictEqual(R(),'dark');ls.setItem('skinritual_theme','purple');assert.strictEqual(R(),'auto');ls.removeItem('skinritual_theme');});
console.log('backup');
const ls=get('localStorage');
t('set up = a valid owner/repo and a token',()=>{const V=get('validBackupRepo'),C=get('backupConfigured');
  assert.ok(V('IsraelToledano/skin-ritual-backup')&&V(' a/b.c ')&&!V('nope')&&!V('a/b/c')&&!V('')&&!V(null)&&!V('../x'));
  assert.ok(C({repo:'a/b',token:'github_pat_'+'x'.repeat(30)})&&!C({repo:'a/b',token:'short'})&&!C({})&&!C(null));});
t('due: set up, changed since the last copy, and 30+ minutes on (or forced)',()=>{const D=get('backupDue');const cfg={repo:'a/b',token:'x'.repeat(30)};const now=Date.parse('2026-11-30T10:00:00Z');
  assert.strictEqual(D({},'s1',now),false);assert.strictEqual(D(cfg,'s1',now),true);
  assert.strictEqual(D({...cfg,lastStamp:'s1',lastAt:'2026-11-30T08:00:00Z'},'s1',now),false,'unchanged');
  assert.strictEqual(D({...cfg,lastStamp:'s0',lastAt:'2026-11-30T09:45:00Z'},'s1',now),false,'too soon');
  assert.strictEqual(D({...cfg,lastStamp:'s0',lastAt:'2026-11-30T09:29:00Z'},'s1',now),true);
  assert.strictEqual(D({...cfg,lastStamp:'s1',lastAt:'2026-11-30T09:59:00Z'},'s1',now,true),true,'forced');});
t('base64 keeps Hebrew and accents; the fingerprint changes with the data, not with photos',()=>{const B=get('toBase64Utf8');const str='Détox · מסכה ✓';
  assert.strictEqual(Buffer.from(B(str),'base64').toString('utf8'),str);const big='א'.repeat(100000);assert.strictEqual(Buffer.from(B(big),'base64').toString('utf8'),big);
  const S=get('profileStamp');const p={products:[{id:1}],logs:[]};assert.strictEqual(S(p),S({...p}));assert.notStrictEqual(S(p),S({...p,logs:[{id:1}]}));assert.strictEqual(S(p),S({...p,skinImgs:['x']}));assert.doesNotThrow(()=>S(null));});
const mkFetch=(getStatus,putStatus,calls)=>async(url,opt={})=>{calls.push({url,method:opt.method||'GET',body:opt.body,auth:opt.headers&&opt.headers.Authorization});
  const st=(opt.method==='PUT')?putStatus:getStatus;return {status:st,json:async()=>({sha:'abc123'})};};
const profile={id:1,name:'T',products:[{id:1,genericName:'Masque Instant Détox'}],logs:[{id:1,productId:1,date:'2026-11-30',done:true}],skinImgs:['big']};
(async()=>{
await at('first copy: no file yet → PUT without sha; the file is the report data, photos left out; status saved',async()=>{
  ls.setItem('skinritual_backup',JSON.stringify({repo:'IsraelToledano/skin-ritual-backup',token:'github_pat_'+'a'.repeat(40)}));
  const calls=[];const r=await get('runBackup')(profile,{fetchFn:mkFetch(404,201,calls)});assert.deepStrictEqual(r,{ok:true});
  assert.strictEqual(calls.length,2);assert.strictEqual(calls[0].url,'https://api.github.com/repos/IsraelToledano/skin-ritual-backup/contents/skin-ritual-data.json');
  assert.ok(/^Bearer github_pat_a+$/.test(calls[0].auth));const body=JSON.parse(calls[1].body);assert.strictEqual(body.sha,undefined);
  const data=JSON.parse(Buffer.from(body.content,'base64').toString('utf8'));assert.strictEqual(data.kind,'skinritual-report');assert.strictEqual(data.meta.purpose,'backup');
  assert.strictEqual(data.profile.products[0].genericName,'Masque Instant Détox');assert.strictEqual(data.profile.skinImgs,undefined);assert.strictEqual(data.skinImgCount,1);
  const cfg=JSON.parse(ls.getItem('skinritual_backup'));assert.ok(cfg.lastAt&&cfg.lastStamp&&cfg.lastError==='');});
await at('nothing changed → no call; a change inside 30 minutes → still none; forced → goes, with the sha',async()=>{
  const calls=[];assert.deepStrictEqual(await get('runBackup')(profile,{fetchFn:mkFetch(200,200,calls)}),{skipped:true});
  assert.deepStrictEqual(await get('runBackup')({...profile,logs:[]},{fetchFn:mkFetch(200,200,calls)}),{skipped:true});assert.strictEqual(calls.length,0);
  const r=await get('runBackup')({...profile,logs:[]},{force:true,fetchFn:mkFetch(200,200,calls)});assert.deepStrictEqual(r,{ok:true});assert.strictEqual(JSON.parse(calls[1].body).sha,'abc123');});
await at('a refused token says so, and is kept as the last error',async()=>{
  const r=await get('runBackup')(profile,{force:true,fetchFn:mkFetch(401,201,[])});assert.strictEqual(r.ok,false);assert.ok(/refused/.test(r.error));
  assert.ok(/refused/.test(JSON.parse(ls.getItem('skinritual_backup')).lastError));
  const r2=await get('runBackup')(profile,{force:true,fetchFn:mkFetch(404,404,[])});assert.ok(/wasn't found/.test(r2.error));
  const r3=await get('runBackup')(profile,{force:true,fetchFn:async()=>{throw new Error('offline')}});assert.ok(/offline/.test(r3.error));});
await at('not set up → never calls GitHub',async()=>{ls.removeItem('skinritual_backup');const calls=[];assert.deepStrictEqual(await get('runBackup')(profile,{force:true,fetchFn:mkFetch(200,200,calls)}),{skipped:true});assert.strictEqual(calls.length,0);
  ls.setItem('skinritual_backup','{broken');assert.deepStrictEqual(get('readBackupCfg')(),{});ls.removeItem('skinritual_backup');});
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);})();
