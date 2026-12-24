// Validate and summarise actual native measurements; never invent missing data.
// Historical PR59 report: its retired human references reproduce THAT report.
// Current calibration source: docs/human-reference/bahrain-reference.json.
import{readFileSync,writeFileSync,mkdirSync,existsSync}from'node:fs';
import{gzipSync,gunzipSync}from'node:zlib';
import{execFileSync}from'node:child_process';
import{createHash}from'node:crypto';
import assert from'node:assert/strict';
import{loadArcade}from'../tests/helpers/arcade.js';
const opt=(k,f)=>process.argv.find(a=>a.startsWith(k+'='))?.slice(k.length+1)??f,
 base='1760fc07d0ce5d4e480fbdbe662aaf92e3063d45',out='docs/racing-balance-v3',
 read=path=>JSON.parse(readFileSync(path)),readGz=path=>JSON.parse(gunzipSync(readFileSync(path))),
 sha=bytes=>createHash('sha256').update(bytes).digest('hex'),
 mean=rows=>rows.length?rows.reduce((a,b)=>a+b,0)/rows.length:null,
 median=rows=>{const a=rows.filter(Number.isFinite).sort((a,b)=>a-b);return a.length?(a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2:null;},
 fmt=n=>n===null?'—':n.toFixed(3),pct=n=>n===null?'—':(n*100).toFixed(1)+' %',sum=(a,k)=>a.reduce((n,r)=>n+r[k],0),
 key=r=>[r.trackId,r.seed,r.condition].join(':'),{api:A}=loadArcade({race:true});
function combine(prefix,version){
 const parts=['a','b','c','d'].map(id=>({id,data:read(prefix+'-'+id+'.json'),bytes:readFileSync(prefix+'-'+id+'.json')})),first=parts[0].data;
 for(const p of parts){assert.equal(p.data.driverModel,version);assert.equal(p.data.version,2);assert.equal(p.data.difficulty,'expert');assert.deepEqual(p.data.hashes,first.hashes);assert.deepEqual(p.data.teams,first.teams);assert.equal(p.data.weekends.length,8);}
 const result={...first,segments:parts.map(p=>({id:p.id,sha256:sha(p.bytes)})),weekends:parts.flatMap(p=>p.data.weekends)};
 assert.equal(new Set(result.weekends.map(key)).size,32);assert.equal(new Set(result.weekends.map(r=>r.trackId)).size,8);
 for(const[file,hash]of Object.entries(result.hashes))assert.equal(sha(execFileSync('git',['show',result.sourceCommit+':src/'+file+'.js'])),hash,'Source '+file);
 for(const r of result.weekends){assert.equal(r.laps,A.RaceFormats.get(r.trackId).laps);assert.equal(r.qualifying.length,13);assert.equal(r.order.length,13);assert.equal(new Set(r.order.map(e=>e.id)).size,13);
  for(const[i,e]of r.order.entries()){assert.equal(e.position,i+1);assert.equal(e.completed,r.laps);assert.ok(Number.isFinite(e.finishTime)&&e.finishTime>0);assert.equal(e.driverId,r.lineup[e.id]);assert.equal(r.drivers[e.id].laps.length,r.laps);if(i)assert.ok(e.finishTime>=r.order[i-1].finishTime);}
  assert.ok(r.qualifying.every(e=>Number.isFinite(e.bestLap)&&e.bestLap>0&&e.driverId===r.lineup[e.id]));
  for(const c of r.contacts){assert.equal(c.pair.length,2);assert.notEqual(c.pair[0],c.pair[1]);assert.ok(c.pair.every(id=>r.lineup[id]));assert.ok(c.closingKmh===null||Number.isFinite(c.closingKmh)&&c.closingKmh>=0);}
  for(const v of Object.values(r.support)){assert.ok(v.maxHelp<=.012000001);if(r.condition==='natural')assert.equal(v.maxHelp,0);}
 }
 return result;
}
const before=combine(opt('--before','/tmp/cgp-racing-v3-before'),3),after=combine(opt('--after','/tmp/cgp-racing-v3-final'),5);
assert.equal(before.sourceCommit,base);assert.deepEqual(before.teams,after.teams);assert.deepEqual(before.weekends.map(key).sort(),after.weekends.map(key).sort());
const published=readGz('docs/vehicle-balance-v2/races-v2.json.gz');let samePairs=true;
for(const r of before.weekends){const old=published.weekends.find(o=>key(o)===key(r));assert.ok(old);
 for(const prop of ['qualifying','order','drivers','passes','changes','samples','support','milestones'])assert.deepEqual(r[prop],old[prop],'Published baseline '+key(r)+' '+prop);
 assert.deepEqual(r.contacts.map(c=>c.time),old.contacts.map(c=>c.time));samePairs&&=JSON.stringify(r.contacts.map(c=>c.pair))===JSON.stringify(old.contacts.map(c=>c.pair));}
const technical=read(opt('--technical','/tmp/cgp-racing-v3-technical-final.json')),oldTechnical=readGz('docs/vehicle-balance-v2/solo-v2.json.gz');
assert.deepEqual(technical.solos,oldTechnical.solos);assert.deepEqual(technical.teams,oldTechnical.teams);assert.equal(technical.solos.length,104);
for(const[file,hash]of Object.entries(technical.hashes))assert.equal(sha(execFileSync('git',['show',after.sourceCommit+':src/'+file+'.js'])),hash);
function solo(path,version){const data=read(path);assert.equal(data.version,version);assert.equal(data.rows.length,117);assert.equal(new Set(data.rows.map(r=>r.id+':'+r.seed)).size,117);
 for(const r of data.rows){assert.deepEqual(r.attributes,JSON.parse(JSON.stringify(A.DriverPersonalities.get(r.id))));assert.equal(r.race.laps.length,8);assert.equal(r.qualifying.laps.length,1);assert.ok([...r.race.laps,...r.qualifying.laps].every(t=>Number.isFinite(t)&&t>0));}
 return data;}
const soloBefore=solo(opt('--solo-before','/tmp/cgp-racing-v3-solo-before.json'),3),soloAfter=solo(opt('--solo-after','/tmp/cgp-racing-v3-solo-final.json'),5);
for(const[data,commit]of [[soloBefore,base],[soloAfter,after.sourceCommit]])for(const[file,hash]of Object.entries(data.hashes))assert.equal(sha(execFileSync('git',['show',commit+':src/'+file+'.js'])),hash);
function crossing(r,lap){const leader=r.order[0],laps=r.drivers[leader.id].laps;return leader.finishTime-laps.reduce((a,b)=>a+b,0)+laps.slice(0,lap).reduce((a,b)=>a+b,0);}
function metrics(r){const ds=Object.values(r.drivers),live=r.samples.filter(s=>s.neighbors.length===12),lateStart=crossing(r,3),activity=Object.values(r.lateActivity),support=Object.values(r.support),rank=r.order.reduce((n,e)=>n+(e.grid-e.position)**2,0),
  closings=r.contacts.map(c=>c.closingKmh).filter(Number.isFinite);
 const ai=r.order.filter(e=>e.id!=='t13'),q=r.qualifying.filter(e=>e.id!=='t13').map(e=>e.bestLap),flying=ai.map(e=>r.drivers[e.id].laps.slice(1)),sd=a=>{const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)));};
 return{qFast:Math.min(...q),qMedian:median(q),qSlow:Math.max(...q),opponentLapMean:mean(flying.flat()),opponentLapSD:mean(flying.map(sd)),
  p1p5:r.order[4].finishTime-r.order[0].finishTime,p1p13:r.order[12].finishTime-r.order[0].finishTime,
  neighborMedian:median(r.order.slice(1).map((e,i)=>e.finishTime-r.order[i].finishTime)),
  liveNeighborMedian:median(live.flatMap(s=>s.neighbors.map(n=>n.seconds))),lateNeighborMedian:median(live.filter(s=>s.time>=lateStart).flatMap(s=>s.neighbors.map(n=>n.seconds))),
  alone:sum(ds,'aloneSeconds')/sum(ds,'seconds'),lateAlone:sum(ds,'lateAloneSeconds')/sum(ds,'lateSeconds'),
  playerLateAlone:r.drivers.t13.lateAloneFraction,passes:r.passes.length,passesAfterHalf:r.passes.filter(p=>p.time>r.order[0].finishTime/2).length,
  passesAfterLap4:r.laps>=4?r.passes.filter(p=>p.time>crossing(r,4)).length:null,changes:r.changes.length,contacts:r.contacts.length,
  activeContacts:r.contacts.filter(c=>c.pair.every(id=>c.time<r.order.find(e=>e.id===id).finishTime)).length,
  contactClosingMedian:median(closings),maxClosing:closings.length?Math.max(...closings):null,
  rankCorrelation:1-6*rank/(13*(13*13-1)),walls:sum(ds,'wallFrames'),offroad:sum(ds,'offroadFrames'),
  lateAttackFraction:sum(activity,'attackFrames')/sum(activity,'frames'),lateDefenseFraction:sum(activity,'defenseFrames')/sum(activity,'frames'),
  lateWithin10m:sum(activity,'within10mFrames')/sum(activity,'frames'),wakeFraction:sum(support,'wakeFrames')/sum(support,'frames'),helpAverage:sum(support,'helpSum')/sum(support,'frames')};}
const metricKeys=Object.keys(metrics(before.weekends[0])),average=rows=>Object.fromEntries(metricKeys.map(k=>[k,mean(rows.map(r=>r[k]).filter(Number.isFinite))])),
 pairs=before.weekends.map(b=>{const a=after.weekends.find(r=>key(r)===key(b));assert.deepEqual(a.lineup,b.lineup);return{trackId:b.trackId,seed:b.seed,condition:b.condition,before:metrics(b),after:metrics(a)};}),
 tracks=A.CampaignConfig.tracks.map(t=>({id:t.id,name:t.name||A.TrackCatalog.get(t.id).name,before:average(pairs.filter(p=>p.trackId===t.id).map(p=>p.before)),after:average(pairs.filter(p=>p.trackId===t.id).map(p=>p.after))})),
 conditions=['natural','campaign'].map(condition=>({condition,before:average(pairs.filter(p=>p.condition===condition).map(p=>p.before)),after:average(pairs.filter(p=>p.condition===condition).map(p=>p.after))}));
function reference(data){return data.weekends.filter(r=>r.trackId==='bahrain').map(r=>{const q=r.qualifying.filter(e=>e.id!=='t13').map(e=>e.bestLap).sort((a,b)=>a-b),race=r.order.filter(e=>e.id!=='t13').map(e=>e.finishTime).sort((a,b)=>a-b);return{seed:r.seed,condition:r.condition,qualifying:{human:32.635,fastest:q[0],median:median(q),slowest:q.at(-1),rank:1+q.filter(t=>t<32.635).length},race:{human:260.773,fastest:race[0],median:median(race),slowest:race.at(-1),rank:1+race.filter(t=>t<260.773).length}};});}
const refs={before:reference(before),after:reference(after)},driverRows=A.CampaignConfig.drivers.map(d=>{
 const rowsBefore=soloBefore.rows.filter(r=>r.id===d.id),rowsAfter=soloAfter.rows.filter(r=>r.id===d.id);
 return{id:d.id,name:d.name,attributes:A.DriverPersonalities.get(d.id),qualifyingBefore:mean(rowsBefore.map(r=>r.qualifying.mean)),qualifyingAfter:mean(rowsAfter.map(r=>r.qualifying.mean)),raceBefore:mean(rowsBefore.map(r=>r.race.mean)),raceAfter:mean(rowsAfter.map(r=>r.race.mean)),sdBefore:mean(rowsBefore.map(r=>r.race.sd)),sdAfter:mean(rowsAfter.map(r=>r.race.sd)),fastest:Math.min(...rowsAfter.flatMap(r=>r.race.laps)),slowest:Math.max(...rowsAfter.flatMap(r=>r.race.laps)),pathError:mean(rowsAfter.map(r=>r.race.meanPathError)),corrections:sum(rowsAfter.map(r=>r.race),'errorEpisodes'),executionLapses:sum(rowsAfter.map(r=>r.race),'executionLapses')};});
const controlPrefix=opt('--controls','/tmp/cgp-racing-v3-final-control'),controls=[100,90,65,42].map(c=>{
 const data=read(controlPrefix+'-c'+c+'.json');assert.equal(data.version,5);assert.equal(data.rows.length,3);assert.equal(data.controlConsistency,c);
 for(const r of data.rows){const actual=JSON.parse(JSON.stringify(r.attributes)),original=JSON.parse(JSON.stringify(A.DriverPersonalities.get('d035')));assert.equal(actual.consistency,c);delete actual.consistency;delete original.consistency;assert.deepEqual(actual,original);assert.equal(r.race.laps.length,8);}
 return{consistency:c,mean:mean(data.rows.map(r=>r.race.mean)),sd:mean(data.rows.map(r=>r.race.sd)),fastest:Math.min(...data.rows.flatMap(r=>r.race.laps)),slowest:Math.max(...data.rows.flatMap(r=>r.race.laps)),meanPathError:mean(data.rows.map(r=>r.race.meanPathError)),lapses:sum(data.rows.map(r=>r.race),'executionLapses'),data};}),
 errorsOff=read(controlPrefix+'-errors-off.json'),errorLosses=controls.find(c=>c.consistency===42).data.rows.map(r=>{const other=errorsOff.rows.find(o=>o.seed===r.seed);assert.ok(other);return{seed:r.seed,on:r.race.laps.reduce((a,b)=>a+b,0),off:other.race.laps.reduce((a,b)=>a+b,0),difference:r.race.laps.reduce((a,b)=>a+b,0)-other.race.laps.reduce((a,b)=>a+b,0)};});
const neighborPrefix=opt('--neighbors','/tmp/cgp-racing-v3-difficulty'),neighbors=[],neighborSources=[];
for(const data of [...controls.map(c=>c.data),errorsOff]){
 assert.equal(data.version,5);assert.equal(data.rows.length,3);assert.ok(data.rows.every(r=>r.id==='d035'&&r.race.laps.length===8&&r.qualifying.laps.length===1));
 for(const[file,hash]of Object.entries(data.hashes)){
  let bytes=execFileSync('git',['show',after.sourceCommit+':src/'+file+'.js']);
  if(file==='data/driver-attributes'&&data.controlConsistency!==null)bytes=Buffer.from(bytes.toString().replace(/("d035":\s*\{[^}]*?"consistency":\s*)\d+/,(_,prefix)=>prefix+data.controlConsistency));
  if(file==='racing/driver-personalities'&&data.executionErrors==='off')bytes=Buffer.from(bytes.toString().replace('mistake=!qualifying&&draw<chance?','mistake=false&&draw<chance?'));
  assert.equal(sha(bytes),hash,'Controlled source '+file);
 }
}
for(const difficulty of['beginner','normal','hard']){const b=read(neighborPrefix+'-before-'+difficulty+'.json'),a=read(neighborPrefix+'-after-'+difficulty+'.json');
 neighborSources.push({before:b,after:a});assert.equal(b.driverModel,3);assert.equal(a.driverModel,5);assert.equal(b.difficulty,difficulty);assert.equal(a.difficulty,difficulty);assert.equal(b.weekends.length,a.weekends.length);assert.ok(b.weekends.length>=1);
 for(const br of b.weekends){const ar=a.weekends.find(r=>key(r)===key(br));assert.ok(ar);assert.equal(br.qualifying.length,13);assert.equal(ar.qualifying.length,13);assert.ok([...br.order,...ar.order].every(e=>e.finishTime>0));
  assert.equal(br.trackId,'bahrain');assert.ok([...br.qualifying,...ar.qualifying].every(e=>Number.isFinite(e.bestLap)&&e.bestLap>0));
  const times=r=>({qMedian:median(r.qualifying.filter(e=>e.id!=='t13').map(e=>e.bestLap)),raceMedian:median(r.order.filter(e=>e.id!=='t13').map(e=>e.finishTime)),spread:r.order.at(-1).finishTime-r.order[0].finishTime,contacts:r.contacts.length});
  neighbors.push({difficulty,seed:br.seed,condition:br.condition,before:times(br),after:times(ar)});}
}
const summary={schemaVersion:1,baseCommit:base,sourceCommit:after.sourceCommit,driverModel:5,vehicleModel:2,
 protocol:after.protocol,baselineMatchesPublished:true,publishedContactPairIdsMatch:samePairs,
 technical:{identicalSolos:104,identicalProfiles:13,bahrainSpread:Math.max(...technical.solos.filter(r=>r.trackId==='bahrain').map(r=>r.measuredLap))-Math.min(...technical.solos.filter(r=>r.trackId==='bahrain').map(r=>r.measuredLap))},
 aggregate:{before:average(pairs.map(p=>p.before)),after:average(pairs.map(p=>p.after)),totals:{before:{passes:sum(pairs.map(p=>p.before),'passes'),late:sum(pairs.map(p=>p.before),'passesAfterHalf'),contacts:sum(pairs.map(p=>p.before),'contacts')},after:{passes:sum(pairs.map(p=>p.after),'passes'),late:sum(pairs.map(p=>p.after),'passesAfterHalf'),contacts:sum(pairs.map(p=>p.after),'contacts')}}},tracks,conditions,pairs,references:refs,drivers:driverRows,
 controls:controls.map(({data,...rest})=>rest),errorLosses,neighbors};
summary.quality={};
for(const[label,data]of[['before',before],['after',after]]){
 const drivers=data.weekends.flatMap(r=>Object.values(r.drivers)),seconds=sum(drivers,'seconds'),offroad=sum(drivers,'offroadFrames');
 summary.quality[label]={vehicleSeconds:seconds,offroadSamples:offroad,offroadSnapshotFraction:offroad/(seconds*30),wallSamples:sum(drivers,'wallFrames'),
  weightedAlone:sum(drivers,'aloneSeconds')/seconds,weightedLateAlone:sum(drivers,'lateAloneSeconds')/sum(drivers,'lateSeconds')};
}
const milestones=[];
for(const b of before.weekends.filter(r=>r.trackId==='bahrain')){
 const a=after.weekends.find(r=>key(r)===key(b));
 for(const label of['lap1','lap3','lastThird']){
  const state=r=>{const m=r.milestones[label],sample=[...r.samples].filter(s=>s.neighbors.length===12).sort((x,y)=>Math.abs(x.time-m.time)-Math.abs(y.time-m.time))[0];
   return{time:m.time,spanMeters:(m.order[0].progress-m.order.at(-1).progress)*A.Physics.parameters.metersPerUnit,
    top5:m.order.slice(0,5).map(e=>({team:e.id,driver:e.driverId})),sampleTime:sample?.time??null,neighborMedian:sample?median(sample.neighbors.map(n=>n.seconds)):null};};
  milestones.push({seed:b.seed,condition:b.condition,phase:label,before:state(b),after:state(a)});
 }
}
summary.bahrainMilestones=milestones;
mkdirSync(out,{recursive:true});const pack=(name,data)=>writeFileSync(out+'/'+name+'.json.gz',gzipSync(JSON.stringify(data)+'\n',{level:9}));
pack('neighbors',neighborSources);pack('before',before);pack('after',after);pack('solo-before',soloBefore);pack('solo-after',soloAfter);pack('technical',technical);pack('controls',{controls:controls.map(c=>c.data),errorsOff});
writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2)+'\n');
let text='## Gemessene Wirkung\n\n32 gepaarte Standardwochenenden je Version: acht Strecken × zwei Seeds × Windschatten ohne/mit bestehender Aufholhilfe. Alle 13 Teilnehmer beenden jedes Qualifying und Rennen. Die Baseline reproduziert die veröffentlichten PR-58-Bewegungs-/Timingdaten exakt. 104 technische Solofahrten und sämtliche 13 Fahrzeugprofile bleiben identisch; Bahrain-Streuung '+fmt(summary.technical.bahrainSpread)+' s.\n\n';
text+='| Strecke | Schnellste KI-Q vorher / nachher | KI-Q-Median vorher / nachher | Fliegende KI-Rennrunde vorher / nachher | KI-Runden-SD im Verkehr vorher / nachher |\n| --- | ---: | ---: | ---: | ---: |\n';
for(const t of tracks)text+=`| ${t.name} | ${fmt(t.before.qFast)} / ${fmt(t.after.qFast)} s | ${fmt(t.before.qMedian)} / ${fmt(t.after.qMedian)} s | ${fmt(t.before.opponentLapMean)} / ${fmt(t.after.opponentLapMean)} s | ${fmt(t.before.opponentLapSD)} / ${fmt(t.after.opponentLapSD)} s |\n`;
text+='\nDiese Tabelle verwendet die zwölf tatsächlichen Gegner. Die erste Rennrunde ist für den reinen Rundenpace-/SD-Vergleich ausgeschlossen; vollständige gültige Runden bleiben in den Rohdaten erhalten. Im Verkehr enthält die Streuung auch Zweikämpfe und Kontakte.\n\n';
text+='| Strecke | P1–P5 vorher / nachher | P1–P13 vorher / nachher | Allein ab Runde 4 vorher / nachher | Überholen vorher / nachher | Kontakte vorher / nachher |\n| --- | ---: | ---: | ---: | ---: | ---: |\n';
for(const t of tracks)text+=`| ${t.name} | ${fmt(t.before.p1p5)} / ${fmt(t.after.p1p5)} s | ${fmt(t.before.p1p13)} / ${fmt(t.after.p1p13)} s | ${pct(t.before.lateAlone)} / ${pct(t.after.lateAlone)} | ${fmt(t.before.passes)} / ${fmt(t.after.passes)} | ${fmt(t.before.contacts)} / ${fmt(t.after.contacts)} |\n`;
text+='\nWerte je Strecke sind Mittel der vier unveränderten Bedingungen; Überholen/Kontakte daher mittlere Anzahlen, keine gerundeten erfundenen Rennen.\n\n![Feldabstände](racing-balance-v3/field-gaps.svg)\n\n';
text+='### Rennen im Detail: Zweikämpfe, Rangfolge und Qualität\n\n| Kennzahl | Vorher | Nachher |\n| --- | ---: | ---: |\n';
for(const[label,k,format]of[['Mittlerer P1–P13-Zielabstand','p1p13',fmt],['Mittlerer finaler Nachbarabstand','neighborMedian',fmt],['Live-Nachbarmedian bei vollständigem Feld','liveNeighborMedian',fmt],['Später Live-Nachbarmedian','lateNeighborMedian',fmt],['Alleinanteil je Lauf','alone',pct],['Alleinanteil ab Runde 4','lateAlone',pct],['Spätes Nahfahren innerhalb 10 m','lateWithin10m',pct],['Späte Angriffsabsicht','lateAttackFraction',pct],['Späte Verteidigungsabsicht','lateDefenseFraction',pct],['Qualifying-/Renn-Rangkorrelation','rankCorrelation',fmt],['Tatsächlich genutzter Windschatten','wakeFraction',pct],['Mittlere vorhandene Hilfe','helpAverage',pct]])text+=`| ${label} | ${format(summary.aggregate.before[k])} | ${format(summary.aggregate.after[k])} |\n`;
text+=`\nGesamtzahlen: Überholen **${summary.aggregate.totals.before.passes} → ${summary.aggregate.totals.after.passes}**, davon nach zeitlicher Rennhälfte **${summary.aggregate.totals.before.late} → ${summary.aggregate.totals.after.late}**; Kontaktanfänge **${summary.aggregate.totals.before.contacts} → ${summary.aggregate.totals.after.contacts}**. Mehr späte Kämpfe bedeutet hier keine höhere Gesamtzahl erfolgreicher Überholungen. Angriffs-/Verteidigungsabsichten sind keine automatisch erfolgreichen Manöver.\n\n`;
text+='Alle Gesamtmittel gewichten die 32 Rennen gleich. Innerhalb eines Rennens werden Zeitanteile über aktive Fahrzeugsekunden gewichtet. Frühere PR-58-Gesamtraten waren teilweise über alle Fahrzeugsekunden gewichtet; die Rohdaten sind nachweislich unverändert. Fehlende Passagezeiten bleiben fehlend. „Allein“ zählt wie zuvor keinen aktiven Gegner innerhalb 30 m auf derselben Ebene; nahe Überrundete zählen zur räumlichen Nähe, aber nicht zu erfolgreichen Paarüberholungen.\n\n';
text+='| Qualitätsgrenze | Vorher | Nachher |\n| --- | ---: | ---: |\n';
text+=`| Offroad-Samples bei 30 Hz | ${summary.quality.before.offroadSamples} | ${summary.quality.after.offroadSamples} |\n| Anteil an aktiven Fahrzeug-Snapshots | ${pct(summary.quality.before.offroadSnapshotFraction)} | ${pct(summary.quality.after.offroadSnapshotFraction)} |\n| Seil-/Wand-Samples bei 30 Hz | ${summary.quality.before.wallSamples} | ${summary.quality.after.wallSamples} |\n`;
text+='\n**Offroad nimmt zu.** Das ist ein offener Präzisionsbefund der weiteren Außen-/Spurwechselwege, kein bewusst erzeugter Unfall. 30-Hz-Samples sind keine vollständige 120-Hz-Ereigniszählung. Native Fahrzeugkontakte werden dagegen bei 120 Hz beobachtet; ihre Anzahl ist keine Aussage über Unfallschwere. Kontakt-Schließgeschwindigkeiten in den Rohdaten sind Messungen vor dem Impuls, keine garantierte Schadens-/Schwereklassifikation.\n\n';
text+='### Bahrain nach Runde 1/3 und im letzten Drittel\n\n| Seed / Hilfe / Phase | Feldspanne vorher / nachher | Live-Nachbarmedian vorher / nachher |\n| --- | ---: | ---: |\n';
for(const m of milestones)text+=`| ${m.seed} / ${m.condition==='campaign'?'an':'aus'} / ${m.phase} | ${fmt(m.before.spanMeters)} / ${fmt(m.after.spanMeters)} m | ${fmt(m.before.neighborMedian)} / ${fmt(m.after.neighborMedian)} s |\n`;
text+='\nDie Feldspanne ist tatsächlicher ununterbrochener Streckenfortschritt in Metern, kein erfundener Zeitabstand. Der Nachbarmedian stammt aus der nächstliegenden echten 2-Sekunden-Passagesample; deren Zeitpunkt und die tatsächlich führenden fünf Fahrer bleiben in `bahrainMilestones` gespeichert. Die letzte Phase beginnt bei zwei Dritteln der Renndistanz.\n\n';
text+='### Menschliche Referenzen, ausschließlich nachträglicher Vergleich\n\n| Seed / Hilfe | Qualifying: schnellste / Median / langsamste KI | 32,635 s → Platz vorher / nachher | Rennen: schnellste / Median / langsamste KI | 260,773 s → Platz vorher / nachher |\n| --- | --- | ---: | --- | ---: |\n';
for(const r of refs.after){const b=refs.before.find(x=>x.seed===r.seed&&x.condition===r.condition);text+=`| ${r.seed} / ${r.condition==='campaign'?'an':'aus'} | ${fmt(r.qualifying.fastest)} / ${fmt(r.qualifying.median)} / ${fmt(r.qualifying.slowest)} s | P${b.qualifying.rank} / P${r.qualifying.rank} | ${fmt(r.race.fastest)} / ${fmt(r.race.median)} / ${fmt(r.race.slowest)} s | P${b.race.rank} / P${r.race.rank} |\n`;}
text+='\nDie zwölf KI-Zeiten ersetzen die KI-gefahrene Spielerreferenz durch die externe menschliche Zeit. Unterschiedlicher Startplatz und Verkehr verhindern eine Prognose der echten nächsten Fahrt. Die entsprechenden vollständigen Vorherwerte stehen in `summary.json`; keine Zeit wird in der Rennengine angepasst.\n\n![Bahrain-Referenzen](racing-balance-v3/bahrain-reference.svg)\n\n';
text+='### Konstanz im identischen Fahrzeug\n\nAlle 39 Identitäten fahren dasselbe Redwood-V2-Fahrzeug ohne Verkehr/Hilfen, je drei Seeds, ein Qualifying-Versuch und acht komplette Rennrunden. SD ist die mittlere innerhalb eines Rennens gemessene Streuung, nicht die Streuung unterschiedlicher Fahrzeuge.\n\n| Fahrer | Q vorher / nachher | Rennmittel vorher / nachher | Renn-SD vorher / nachher | Schnellste / langsamste neue Runde |\n| --- | ---: | ---: | ---: | ---: |\n';
for(const d of driverRows)text+=`| ${d.name} · ${d.id} | ${fmt(d.qualifyingBefore)} / ${fmt(d.qualifyingAfter)} s | ${fmt(d.raceBefore)} / ${fmt(d.raceAfter)} s | ${fmt(d.sdBefore)} / ${fmt(d.sdAfter)} s | ${fmt(d.fastest)} / ${fmt(d.slowest)} s |\n`;
text+='\n### Isolierte Konstanz und Fehlerpuls-Ablation\n\nNur Kluszics Konstanz wird in temporären Datenkopien geändert; alle übrigen Attribute und die Fahrzeugphysik bleiben identisch. Produktivwerte werden nicht überschrieben.\n\n| Konstanz | Rennmittel | SD | Schnellste / langsamste Runde | Mittlerer Linienabstand | Angewendete Fehlerpulse über 24 Runden |\n| ---: | ---: | ---: | ---: | ---: | ---: |\n';
for(const c of controls)text+=`| ${c.consistency} | ${fmt(c.mean)} s | ${fmt(c.sd)} s | ${fmt(c.fastest)} / ${fmt(c.slowest)} s | ${fmt(c.meanPathError)} WU | ${c.lapses} |\n`;
text+='\nFehlerpuls-Abschaltung, gleiche übrige Entscheidungen/Seeds, tatsächliche Differenz über acht Runden:\n\n';
for(const r of errorLosses)text+=`- Seed ${r.seed}: ${fmt(r.difference)} s (aktiv ${fmt(r.on)} s, ohne Pulse ${fmt(r.off)} s).\n`;
text+='\nDiese Differenzen entstehen aus geänderten Fahrbefehlen und Folgetrajektorien; sie werden nie als Strafe auf die Uhr addiert. **Negative Werte bedeuten eine tatsächlich schnellere Fahrt mit Puls.** Das Teilmodell verursacht derzeit nur kleine gemischte Effekte und ist noch kein zuverlässig kalibriertes Fehlerverlustmodell. Die spürbare Rundenstreuung stammt überwiegend aus der symmetrischen Brems-/Kurvenausführung. Die geometrische Korrekturepisoden-Zählung ist nur ein Linienindikator: normale enge Kurven können ebenfalls über den Schwellen liegen. Sie ist keine Unfall- oder Fehlerzählung. Vollständige Werte und Kurvengeschwindigkeiten liegen in den Rohdaten.\n\n![Konstanz](racing-balance-v3/consistency.svg)\n\n';
text+='### Benachbarte Schwierigkeiten\n\n| Schwierigkeit / Seed | KI-Q-Median vorher / nachher | KI-Rennmedian vorher / nachher | P1–P13 vorher / nachher | Kontakte vorher / nachher |\n| --- | ---: | ---: | ---: | ---: |\n';
for(const r of neighbors)text+=`| ${r.difficulty} / ${r.seed} | ${fmt(r.before.qMedian)} / ${fmt(r.after.qMedian)} s | ${fmt(r.before.raceMedian)} / ${fmt(r.after.raceMedian)} s | ${fmt(r.before.spread)} / ${fmt(r.after.spread)} s | ${r.before.contacts} / ${r.after.contacts} |\n`;
text+='\nVollständige native Startlisten, Ergebnisse, Rundenzeiten, Positionswechsel, Überholereignisse, Kontakte, Abstände nach Führungsrunde 1/3, spätes Nahfahren, Windschatten- und Hilfenutzung: [summary.json](racing-balance-v3/summary.json), [Baseline](racing-balance-v3/before.json.gz), [V5](racing-balance-v3/after.json.gz), [isoliert vorher](racing-balance-v3/solo-before.json.gz), [isoliert nachher](racing-balance-v3/solo-after.json.gz), [Kontrollfahrten](racing-balance-v3/controls.json.gz), [Nachbarstufen](racing-balance-v3/neighbors.json.gz), [unveränderte Technik](racing-balance-v3/technical.json.gz). Gzip enthält verlustfreies JSON.\n';
const path='docs/RACING_BALANCE_V3.md',doc=readFileSync(path,'utf8'),start='<!-- BEGIN MEASUREMENTS -->',end='<!-- END MEASUREMENTS -->';
assert.ok(doc.includes(start)&&doc.includes(end));writeFileSync(path,doc.slice(0,doc.indexOf(start)+start.length)+'\n'+text+'\n'+doc.slice(doc.indexOf(end)));
console.log(JSON.stringify({sourceCommit:after.sourceCommit,weekends:before.weekends.length+after.weekends.length,technicalSolos:104,driverSolos:soloBefore.rows.length+soloAfter.rows.length,aggregate:summary.aggregate,references:summary.references},null,2));
