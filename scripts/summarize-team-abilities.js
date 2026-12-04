import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const folder='docs/team-abilities/',read=n=>JSON.parse(readFileSync(folder+n+'.json')),before=read('before'),after=read('after');
for(const report of [before,after])for(const[file,hash]of Object.entries(report.hashes)){
 const source=report===before?execFileSync('git',['show',before.baseCommit+':src/'+file+'.js']):readFileSync('src/'+file+'.js');
 if(createHash('sha256').update(source).digest('hex')!==hash)throw Error('Measured source changed: '+file);
}
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length,median=xs=>{const s=[...xs].sort((a,b)=>a-b);return s.length%2?s[(s.length-1)/2]:(s[s.length/2-1]+s[s.length/2])/2;};
const ai=r=>r.order.filter(e=>e.id!=='t13'),stats=rows=>({count:rows.length,qMedian:mean(rows.map(r=>median(r.qualifying.filter(e=>e.id!=='t13').map(e=>e.bestLap)))),raceMean:mean(rows.map(r=>mean(ai(r).map(e=>e.finishTime)))),
 firstFive:mean(rows.map(r=>r.aiP1P5)),span:mean(rows.map(r=>r.aiSpan)),neighbor:mean(rows.map(r=>r.neighborMedianSeconds)),passes:mean(rows.map(r=>r.passes.length)),latePasses:mean(rows.map(r=>r.latePasses)),contacts:mean(rows.map(r=>r.contacts.length)),
 alone:mean(rows.map(r=>mean(Object.entries(r.drivers).filter(([id])=>id!=='t13').map(([,d])=>d.aloneFraction)))),
 redWallContacts:mean(rows.map(r=>r.contacts.filter(c=>c.ability==='red-wall').length))});
const result={sourceCommit:before.baseCommit,totalWeekends:before.weekends.length+after.weekends.length,tracks:[],teams:[]};
for(const trackId of ['bahrain','korea','england','italy']){
 const old=before.weekends.filter(r=>r.trackId===trackId),next=after.weekends.filter(r=>r.trackId===trackId);
 if(old.length!==2||next.length!==2)throw Error('Incomplete seed pair: '+trackId);
 result.tracks.push({trackId,level:next[0].level,before:stats(old),after:stats(next)});
}
for(let n=1;n<=13;n++){
 const id='t'+String(n).padStart(2,'0'),pair=after.weekends.map(r=>[before.weekends.find(b=>b.trackId===r.trackId&&b.seed===r.seed),r]);
 result.teams.push({id,qDelta:mean(pair.map(([a,b])=>b.qualifying.find(e=>e.id===id).bestLap-a.qualifying.find(e=>e.id===id).bestLap)),raceDelta:mean(pair.map(([a,b])=>b.order.find(e=>e.id===id).finishTime-a.order.find(e=>e.id===id).finishTime)),
 activations:mean(after.weekends.map(r=>r.abilityStates.find(e=>e.id===id).state.activations)),activeSeconds:mean(after.weekends.map(r=>r.abilityStates.find(e=>e.id===id).state.activeSeconds))});
}
writeFileSync(folder+'summary.json',JSON.stringify(result,null,2)+'\n');
const f=(x,n=3)=>x.toFixed(n);let md='| Strecke | Stufe | Q-Median ohne / mit (s) | KI-Rennmittel ohne / mit (s) | KI P1–P5 ohne / mit (s) | KI-Feldspanne ohne / mit (s) |\n| --- | ---: | ---: | ---: | ---: | ---: |\n';
for(const r of result.tracks){const a=r.before,b=r.after;md+=`| ${r.trackId} | ${r.level} | ${f(a.qMedian)} / ${f(b.qMedian)} | ${f(a.raceMean)} / ${f(b.raceMean)} | ${f(a.firstFive)} / ${f(b.firstFive)} | ${f(a.span)} / ${f(b.span)} |\n`;}
md+='\n| Strecke | Überholvorgänge ohne / mit | Späte Überholvorgänge ohne / mit | Kontakte ohne / mit | Alleinfahrt >30 m ohne / mit | Rote-Mauer-Kontakte mit Fähigkeit |\n| --- | ---: | ---: | ---: | ---: | ---: |\n';
for(const r of result.tracks){const a=r.before,b=r.after;md+=`| ${r.trackId} | ${f(a.passes,1)} / ${f(b.passes,1)} | ${f(a.latePasses,1)} / ${f(b.latePasses,1)} | ${f(a.contacts,1)} / ${f(b.contacts,1)} | ${f(a.alone*100,1)} / ${f(b.alone*100,1)} % | ${f(b.redWallContacts,1)} |\n`;}
md+='\n| Team-ID | Mittlere Q-Änderung (s) | Rennzeitänderung im Verkehr (s) | Aktivierungen im Rennen | Aktive Rennsekunden |\n| --- | ---: | ---: | ---: | ---: |\n';
for(const t of result.teams)md+=`| ${t.id} | ${f(t.qDelta,6)} | ${f(t.raceDelta)} | ${f(t.activations,1)} | ${f(t.activeSeconds,2)} |\n`;
writeFileSync(folder+'tables.md',md);console.log(md);
