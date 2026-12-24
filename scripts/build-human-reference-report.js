// Independent development report; human times never enter the simulation.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {loadArcade} from '../tests/helpers/arcade.js';
const opt=(k,f)=>process.argv.find(a=>a.startsWith(k+'='))?.slice(k.length+1)??f;
const read=p=>JSON.parse(readFileSync(p)),technical=read(opt('--technical','/tmp/cgp-human-technical.json')),
 colbe=read(opt('--colbe','/tmp/cgp-human-colbe.json')),field=read(opt('--field','/tmp/cgp-human-campaign-field.json')),
 reference=read('docs/human-reference/bahrain-reference.json'),{api:A}=loadArcade({race:true}),
 commit='57844a7881e55d9dd04cf7c96b0786f48e1a5005',out='docs/human-reference',
 mean=a=>a.reduce((n,v)=>n+v,0)/a.length,median=a=>{a=[...a].sort((a,b)=>a-b);return(a[Math.floor((a.length-1)/2)]+a[Math.ceil((a.length-1)/2)])/2;},
 fmt=n=>n.toFixed(3).replace('.',',');
for(const data of[technical,colbe]){
 assert.equal(data.sourceCommit,commit);assert.equal(data.referenceId,reference.id);assert.deepEqual(data.hashes,technical.hashes);
 assert.equal(data.runs.length,data.controllerId==='technical'?2:6);
 for(const[path,hash]of Object.entries(data.hashes))assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),hash,path);
 for(const c of data.contexts)assert.deepEqual(c.profile,JSON.parse(JSON.stringify(A.VehiclePerformance.get('t13',{version:2,context:c.context}))));
 for(const r of data.runs)for(const[kind,n]of[['qualifying',1],['race',8]]){
  const v=r[kind];assert.equal(v.completed,n);assert.equal(v.laps.length,n);assert.equal(v.initial.speed,0);assert.equal(v.initial.s,kind==='qualifying'?-220:-22);
  assert.ok(v.laps.every(t=>Number.isFinite(t)&&t>0));assert.ok(Math.abs(v.firstCrossing.seconds+v.laps.reduce((n,t)=>n+t,0)-v.finishTime)<1e-8);
  assert.deepEqual(v.config.performance,{version:2,context:r.context});assert.equal(v.config.isolated,true);assert.equal(v.config.catchup,false);assert.equal(v.config.slipstream,false);assert.equal(v.config.difficulty,'expert');
  if(data.controllerId==='colbe-v5'){assert.equal(v.config.driving.version,5);assert.equal(v.config.driving.seed,r.seed);assert.equal(v.config.driving.lineup.t13,'d012');}else assert.ok(!v.config.driving);
 }
}
assert.equal(field.sourceCommit,commit);assert.equal(field.driverModel,5);assert.equal(field.version,2);assert.equal(field.difficulty,'expert');assert.equal(field.weekends.length,4);
assert.equal(new Set(field.weekends.map(r=>r.seed+':'+r.condition)).size,4);
for(const[file,hash]of Object.entries(field.hashes))assert.equal(technical.hashes['src/'+file+'.js'],hash);
for(const r of field.weekends){assert.equal(r.trackId,'bahrain');assert.equal(r.laps,8);assert.equal(r.playerDriver,'d012');assert.equal(r.lineup.t13,'d012');assert.equal(r.qualifying.length,13);assert.equal(r.order.length,13);
 assert.ok(r.qualifying.every(e=>e.bestLap>0&&e.driverId===r.lineup[e.id]));assert.ok(r.order.every(e=>e.finishTime>0&&e.completed===8&&e.driverId===r.lineup[e.id]));}
function differences(data){return data.runs.filter(r=>r.context==='historical').map(h=>{const c=data.runs.find(r=>r.context==='campaign'&&r.seed===h.seed);assert.ok(c);return{seed:h.seed,
 historicalQualifying:h.qualifying.laps[0],campaignQualifying:c.qualifying.laps[0],qualifyingDifference:c.qualifying.laps[0]-h.qualifying.laps[0],
 historicalRace:h.race.finishTime,campaignRace:c.race.finishTime,raceDifference:c.race.finishTime-h.race.finishTime,
 historicalCrossingKmh:h.qualifying.firstCrossing.kmh,campaignCrossingKmh:c.qualifying.firstCrossing.kmh};});}
const summary={schemaVersion:1,sourceCommit:commit,reference,technical:differences(technical),colbe:differences(colbe),parameters:technical.contexts,
 campaignField:field.weekends.map(r=>{const q=r.qualifying.filter(e=>e.id!=='t13').map(e=>e.bestLap).sort((a,b)=>a-b),race=r.order.filter(e=>e.id!=='t13').map(e=>e.finishTime).sort((a,b)=>a-b),drivers=Object.values(r.drivers);return{
 seed:r.seed,help:r.condition==='campaign',qualifying:{fastest:q[0],median:median(q),slowest:q.at(-1)},race:{fastest:race[0],median:median(race),slowest:race.at(-1)},
 p1p5:r.order[4].finishTime-r.order[0].finishTime,p1p13:r.order[12].finishTime-r.order[0].finishTime,passes:r.passes.length,
 latePasses:r.passes.filter(p=>p.time>r.order[0].finishTime/2).length,contacts:r.contacts.length,
 lateAlone:drivers.reduce((n,d)=>n+d.lateAloneSeconds,0)/drivers.reduce((n,d)=>n+d.lateSeconds,0),
 lateAttackFrames:Object.values(r.lateActivity).reduce((n,d)=>n+d.attackFrames,0),lateDefenseFrames:Object.values(r.lateActivity).reduce((n,d)=>n+d.defenseFrames,0)};}),
 interpretation:{humanCampaignTimeMeasured:false,exactHumanTransferAvailable:false,freeRaceOpponentResultsUsed:false,humanCampaignPlacementInferred:false,gameplayChanged:false}};
mkdirSync(out,{recursive:true});for(const[name,data]of[['technical',technical],['colbe',colbe],['campaign-field',field]])writeFileSync(out+'/'+name+'.json.gz',gzipSync(JSON.stringify(data)+'\n',{level:9}));
writeFileSync(out+'/summary.json',JSON.stringify(summary,null,2)+'\n');
let text='### Physikalische V2-Profile\n\n| Messwert | Freies Rennen / historisch | Kampagne |\n| --- | ---: | ---: |\n';
const[h,c]=summary.parameters;
for(const[label,a,b]of[
 ['Basisstärke',h.profile.strength,c.profile.strength],['Motorbeschleunigung (WU/s²)',h.profile.parameters.acceleration,c.profile.parameters.acceleration],
 ['Technisches Geschwindigkeitslimit (km/h)',h.bench.topKmh,c.bench.topKmh],['Bremsparameter (WU/s²)',h.profile.parameters.braking,c.profile.parameters.braking],
 ['Lenkreaktion',h.profile.parameters.steerResponse,c.profile.parameters.steerResponse],['Kurvengrip (WU/s²)',h.profile.parameters.maxLateralAcceleration,c.profile.parameters.maxLateralAcceleration],
 ['0–80 km/h (s)',h.bench.to80,c.bench.to80],['0–100 km/h (s)',h.bench.to100,c.bench.to100],
 ['Bremsweg ab etwa 100 km/h (m)',h.bench.brakeMeters,c.bench.brakeMeters],['Zweite technische Solorunde (s)',h.technicalSolo.measuredLap,c.technicalSolo.measuredLap]
])text+=`| ${label} | ${fmt(a)} | ${fmt(b)} |\n`;
text+='\nBeide: Power, Entwicklungspotenzial 93, zusätzlicher Aero-Grip 0. Eine Welteinheit (WU) entspricht 0,3 m. Das Entwicklungspotenzial ist kein Leistungsbonus. Der Prüfstand beschleunigt normal; bei der Bremsprüfung ist die Anfangsgeschwindigkeit der erste echte 120-Hz-Schritt über 100 km/h. Die geringfügig verschiedenen exakten Werte stehen in den Rohdaten.\n\n### Identische Testfahrer\n\n| Regler / Seed | Q historisch / Kampagne | Q-Differenz | 8 Runden historisch / Kampagne | Renndifferenz | Erste Q-Zielpassage historisch / Kampagne |\n| --- | ---: | ---: | ---: | ---: | ---: |\n';
for(const[label,rows]of[['Technisch',summary.technical],['Colbe V5',summary.colbe]])for(const r of rows)text+=`| ${label} / ${r.seed??'ohne Zufall'} | ${fmt(r.historicalQualifying)} / ${fmt(r.campaignQualifying)} s | +${fmt(r.qualifyingDifference)} s | ${fmt(r.historicalRace)} / ${fmt(r.campaignRace)} s | +${fmt(r.raceDifference)} s | ${fmt(r.historicalCrossingKmh)} / ${fmt(r.campaignCrossingKmh)} km/h |\n`;
text+='\nBeide Q-Anfahrten beginnen bei s = −220 aus dem Stand, beide isolierten Rennstarts bei s = −22 aus dem Stand. Q umfasst genau eine gültige schnelle Runde; die Rennzeit umfasst Anfahren ab Grün und acht vollständige Runden. Der Countdown zählt nicht. Zielpassagen werden lesend im echten 120-Hz-Timing beobachtet. Kein Verkehr, Windschatten oder Aufholhilfe. Die übrigen isolierten Teilnehmer liefern keine Kalibrierungsplatzierungen.\n\n';
text+=`Mittlere Colbe-Kontextdifferenz über drei Seeds: **+${fmt(mean(summary.colbe.map(r=>r.qualifyingDifference)))} s Q**, **+${fmt(mean(summary.colbe.map(r=>r.raceDifference)))} s Rennen**. Dies sind KI-Kontextdifferenzen, keine nachgespielten menschlichen Fahrten und keine universellen Umrechnungsfaktoren.\n\n`;
text+='### Aktuelle Kampagnen-Baseline, separat gemessen\n\nVier vollständige native Wochenenden mit Kampagnen-V2, KI-V5 und Colbe als KI-gefahrener Spielerreferenz. Experte ist eine feste Testeinstellung, keine Behauptung über die menschliche Fahrt. Die zwölf Gegner verwenden ihre tatsächlichen Kampagnenfahrer. Keine Screenshot-Ergebnisse werden eingelesen.\n\n| Seed / Hilfe | KI-Q schnellste / Median / langsamste | KI-Rennen schnellste / Median / langsamste | P1–P5 / P1–P13 | Überholen / nach Halbzeit | Kontakte | Allein ab Runde 4 |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: |\n';
for(const r of summary.campaignField)text+=`| ${r.seed} / ${r.help?'an':'aus'} | ${fmt(r.qualifying.fastest)} / ${fmt(r.qualifying.median)} / ${fmt(r.qualifying.slowest)} s | ${fmt(r.race.fastest)} / ${fmt(r.race.median)} / ${fmt(r.race.slowest)} s | ${fmt(r.p1p5)} / ${fmt(r.p1p13)} s | ${r.passes} / ${r.latePasses} | ${r.contacts} | ${fmt(r.lateAlone*100)} % |\n`;
text+='\nZeittabellen: zwölf Gegner; Feldabstände: alle 13 Fahrzeuge. Überholungen, Kontakte und Nähe verwenden unverändert das PR-59-Messverfahren. Angriffs-/Verteidigungsabsichten werden zusätzlich gespeichert, aber nicht als erfolgreiche Manöver ausgegeben. Die Baseline ersetzt keinen menschlichen Kampagnentest.\n';
const path='docs/HUMAN_PERFORMANCE_REFERENCE.md',doc=readFileSync(path,'utf8'),start='<!-- BEGIN MEASUREMENTS -->',end='<!-- END MEASUREMENTS -->';
assert.ok(doc.includes(start)&&doc.includes(end));writeFileSync(path,doc.slice(0,doc.indexOf(start)+start.length)+'\n'+text+'\n'+doc.slice(doc.indexOf(end)));
console.log(JSON.stringify({technical:summary.technical,colbe:summary.colbe,campaignField:summary.campaignField},null,2));
