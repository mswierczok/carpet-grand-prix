import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {loadArcade} from '../tests/helpers/arcade.js';
const folder='docs/roguelite-progression/',read=name=>JSON.parse(readFileSync(folder+name+'.json'));
const baseline=read('baseline'),parts=[read('levels-a'),read('levels-b')],rows=parts.flatMap(p=>p.weekends),{api:A}=loadArcade({race:true});
// Verify the actual measured source, not a replaced or fabricated baseline.
for(const [file,hash]of Object.entries(baseline.hashes)){
 const source=execFileSync('git',['show',baseline.baseCommit+':src/'+file+'.js']);
 if(createHash('sha256').update(source).digest('hex')!==hash)throw Error('Changed baseline source: '+file);
}
for(const report of parts)for(const[file,hash]of Object.entries(report.hashes))
 if(createHash('sha256').update(execFileSync('git',['show','949b4f4a976972682e30ce37400305185bc3137d:src/'+file+'.js'])).digest('hex')!==hash)throw Error('Changed measured source: '+file);
const mean=xs=>xs.length?xs.reduce((a,b)=>a+b,0)/xs.length:null;
const median=xs=>{const x=[...xs].sort((a,b)=>a-b);return x.length?x.length%2?x[(x.length-1)/2]:(x[x.length/2-1]+x[x.length/2])/2:null;};
function stats(list){
 const ai=r=>r.order.filter(e=>e.id!=='t13'),q=r=>r.qualifying.filter(e=>e.id!=='t13').map(e=>e.bestLap),ds=r=>Object.entries(r.drivers).filter(([id])=>id!=='t13').map(([,d])=>d);
 return{count:list.length,qBest:mean(list.map(r=>Math.min(...q(r)))),qMedian:mean(list.map(r=>median(q(r)))),qMean:mean(list.map(r=>mean(q(r)))),qLast:mean(list.map(r=>Math.max(...q(r)))),
  raceWinner:mean(list.map(r=>ai(r)[0].finishTime)),raceMean:mean(list.map(r=>mean(ai(r).map(e=>e.finishTime)))),lapMean:mean(list.map(r=>mean(ds(r).map(d=>d.lapMean)))),lapSD:mean(list.map(r=>mean(ds(r).map(d=>d.lapSD)))),
  qCutTime:mean(list.map(r=>q(r)[Math.min(11,A.RunMap.get(r.trackId).cutoff-1)])),
  cutTime:mean(list.map(r=>ai(r)[Math.min(11,A.RunMap.get(r.trackId).cutoff-1)].finishTime)),
  p1p5:mean(list.map(r=>r.gapP1P5)),p1p13:mean(list.map(r=>r.gapP1P13)),aiP1P5:mean(list.map(r=>r.aiP1P5)),aiSpan:mean(list.map(r=>r.aiSpan)),neighbor:mean(list.map(r=>r.neighborMedianSeconds)),
  passes:mean(list.map(r=>r.passes.length)),latePasses:mean(list.map(r=>r.latePasses)),contacts:mean(list.map(r=>r.contacts.length)),
  passesAgainstReference:mean(list.map(r=>r.passes.filter(p=>p.passed==='t13'&&p.passer!=='t13').length)),
  alone:mean(list.map(r=>mean(ds(r).map(d=>d.aloneFraction)))),lateAlone:mean(list.map(r=>mean(ds(r).map(d=>d.lateAloneFraction).filter(Number.isFinite)))),
  attacks:mean(list.map(r=>ds(r).reduce((s,d)=>s+d.attackSeconds,0))),defenses:mean(list.map(r=>ds(r).reduce((s,d)=>s+d.defenseSeconds,0))),
  wallFrames:mean(list.map(r=>ds(r).reduce((s,d)=>s+d.wallFrames,0))),offroadFrames:mean(list.map(r=>ds(r).reduce((s,d)=>s+d.offroadFrames,0))),
  helpMean:mean(list.map(r=>r.support.help/r.support.frames)),helpMax:Math.max(...list.map(r=>r.support.maxHelp)),
  playerProxyPosition:mean(list.map(r=>r.order.find(e=>e.id==='t13').position)),
 };
}
const totalWeekends=baseline.weekends.length+rows.length+['skill-control','technical-control','korea-technical-control','natural-control','normal-control','hard-control'].reduce((n,name)=>n+read(name).weekends.length,0);
const summary={schemaVersion:1,totalWeekends,baselineCommit:baseline.baseCommit,tracks:[],components:{},controls:{}};
for(const track of A.CampaignConfig.tracks){
 const old=baseline.weekends.filter(r=>r.trackId===track.id),byLevel={};
 for(let level=1;level<=4;level++){
  const selected=rows.filter(r=>r.trackId===track.id&&r.level===level);if(selected.length!==2)throw Error('Incomplete matrix: '+track.id+':'+level);
  if(selected.some(r=>r.order.length!==13||r.qualifying.length!==13||r.order.some(e=>!Number.isFinite(e.finishTime))))throw Error('Unfinished native weekend');
  byLevel[level]=stats(selected);
  if(level===1)for(const r of selected){const original=old.find(o=>o.seed===r.seed&&o.condition===r.condition);const a={...r},b={...original};delete a.level;delete b.level;a.contacts=a.contacts.map(c=>({time:c.time}));b.contacts=b.contacts.map(c=>({time:c.time}));if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Level 1 changed: '+track.id);}
 }
 summary.tracks.push({id:track.id,level:A.RunMap.get(track.id).level,baseline:stats(old),levels:byLevel});
}
for(const name of ['skill-control','technical-control','korea-technical-control']){
 const report=read(name);summary.components[name]=report.weekends.map(r=>({trackId:r.trackId,level:r.level,...stats([r])}));
}
for(const name of ['natural-control','normal-control','hard-control']){
 const report=read(name);summary.controls[name]=report.weekends.map(r=>({trackId:r.trackId,level:r.level,...stats([r])}));
}
const player=parts[0].profiles[1].find(p=>p.teamId==='t13').parameters,final=parts[0].profiles[4].filter(p=>p.teamId!=='t13');
summary.technicalParity=Object.fromEntries(['acceleration','maxSpeed','braking','steerResponse','maxLateralAcceleration'].map(key=>[key,Math.max(...final.map(p=>p.parameters[key]))/player[key]-1]));
summary.technicalParity.highSpeedGrip=Math.max(...final.map(p=>p.parameters.highSpeedGrip));
summary.technicalProfiles=parts[0].profiles[4].map(p=>({teamId:p.teamId,name:A.CampaignConfig.getTeam(p.teamId).name,strength:p.strength,focus:p.focus,base:parts[0].profiles[1].find(b=>b.teamId===p.teamId),final:p}));
writeFileSync(folder+'summary.json',JSON.stringify(summary,null,2)+'\n');
const f=(x,n=3)=>Number.isFinite(x)?x.toFixed(n):'—';
let md='';
md+='| Strecke | Stufe | Q-Median alt / neu (s) | Mittlere KI-Rennzeit alt / neu (s) | KI P1–P5 alt / neu (s) | KI-Feldspanne alt / neu (s) |\n| --- | ---: | ---: | ---: | ---: | ---: |\n';
for(const t of summary.tracks){const b=t.baseline,n=t.levels[t.level];md+=`| ${A.TrackCatalog.get(t.id).name} | ${t.level} | ${f(b.qMedian)} / ${f(n.qMedian)} | ${f(b.raceMean)} / ${f(n.raceMean)} | ${f(b.aiP1P5)} / ${f(n.aiP1P5)} | ${f(b.aiSpan)} / ${f(n.aiSpan)} |\n`;}
md+='\n| Strecke | Überholvorgänge alt / neu | Nach Rennhälfte alt / neu | Kontakte alt / neu | KI-Alleinfahrt >30 m alt / neu | Verteidigungssekunden alt / neu |\n| --- | ---: | ---: | ---: | ---: | ---: |\n';
for(const t of summary.tracks){const b=t.baseline,n=t.levels[t.level];md+=`| ${A.TrackCatalog.get(t.id).name} | ${f(b.passes,1)} / ${f(n.passes,1)} | ${f(b.latePasses,1)} / ${f(n.latePasses,1)} | ${f(b.contacts,1)} / ${f(n.contacts,1)} | ${f(b.alone*100,1)} / ${f(n.alone*100,1)} % | ${f(b.defenses,1)} / ${f(n.defenses,1)} |\n`;}
md+='\n| Strecke | Q-Median L1 | L2 | L3 | L4 | Rennmittel L1 | L2 | L3 | L4 |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |\n';
for(const t of summary.tracks)md+=`| ${A.TrackCatalog.get(t.id).name} | ${[1,2,3,4].map(l=>f(t.levels[l].qMedian)).join(' | ')} | ${[1,2,3,4].map(l=>f(t.levels[l].raceMean)).join(' | ')} |\n`;
md+='\n| Strecke | Pflichtziel | KI-Q-Grenze alt / neu (s) | KI-Renngrenze alt / neu (s) |\n| --- | ---: | ---: | ---: |\n';
for(const t of summary.tracks){const b=t.baseline,n=t.levels[t.level];md+=`| ${A.TrackCatalog.get(t.id).name} | P${A.RunMap.get(t.id).cutoff} | ${f(b.qCutTime)} / ${f(n.qCutTime)} | ${f(b.cutTime)} / ${f(n.cutTime)} |\n`;}
md+='\n| Team | Stärke | Fokus | Tempo nach 15 s alt / Finale (km/h) | 0–100 alt / Finale (s) | Bremsweg ab 100 alt / Finale (m) |\n| --- | ---: | --- | ---: | ---: | ---: |\n';
for(const p of summary.technicalProfiles){const b=p.base.bench,n=p.final.bench;md+=`| ${p.name}${p.teamId==='t13'?' (Spieler)':''} | ${p.strength} | ${p.focus} | ${f(b.topKmh,1)} / ${f(n.topKmh,1)} | ${f(b.to100)} / ${f(n.to100)} | ${f(b.brakeMeters)} / ${f(n.brakeMeters)} |\n`;}
writeFileSync(folder+'tables.md',md);console.log(md);console.log('Technical parity',summary.technicalParity);
