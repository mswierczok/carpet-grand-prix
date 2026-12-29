import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {loadArcade} from '../helpers/arcade.js';
const path=new URL('../../docs/human-reference/',import.meta.url),read=name=>JSON.parse(readFileSync(new URL(name,path))),
 unpack=name=>JSON.parse(gunzipSync(readFileSync(new URL(name+'.json.gz',path)))),plain=x=>JSON.parse(JSON.stringify(x));

it('bewahrt die neue menschliche Referenz samt tatsächlichem freien Kontext ohne erfundene Kampagnenzeit',()=>{
 const r=read('bahrain-reference.json');expect(r.qualifyingMilliseconds).toBe(31903);expect(r.raceMilliseconds).toBe(256261);expect(r.raceLaps).toBe(8);
 expect(r.mode).toBe('free-race');expect(r.teamId).toBe('t13');expect(r.driverId).toBe('d012');expect(r.freshWeekendAfterUpdate).toBe(true);
 expect(r.performance).toEqual({version:2,context:'historical'});expect(r.screenshotOpponentResultsUsableForCalibration).toBe(false);
 expect(r.campaignHumanTime).toBeNull();expect(r.difficulty).toBeNull();expect(r.catchup).toBeNull();expect(r.slipstream).toBeNull();
 expect(r.campaignTargets.nearPerfectPosition).toEqual([5,8]);expect(r.campaignTargets.goodWithSmallMistakesPosition).toEqual([8,10]);
 expect(read('summary.json').reference).toEqual(r);expect(read('summary.json').interpretation).toEqual({humanCampaignTimeMeasured:false,exactHumanTransferAvailable:false,freeRaceOpponentResultsUsed:false,humanCampaignPlacementInferred:false,gameplayChanged:false});
});

it('trennt die echten Startpfade, die Präsentationsidentität und beide physikalischen Redwood-Profile',()=>{
 const{api:A}=loadArcade({race:true}),track=A.TrackCatalog.get('bahrain'),free=A.RaceWeekend.create(track,{playerTeam:'t13'}),
  campaign=A.CampaignWeekend.create(A.Campaign.create({driverId:'d012'})),R=A.RogueliteRun,
  run=R.create({id:'run-context-reference-0001',seed:4171,driverId:'d012'}),entered=R.beginRace(R.chooseAbility(run,run.startOffers[0])),rogue=A.RunWeekend.create(entered);
 expect(free.exportState().config.performance).toEqual({version:2,context:'historical'});expect(free.exportState().config.driving).toBeUndefined();
 expect(A.RacePresentation.create({track:()=>free.surface}).update(free.snapshot()).own.driverName).toBe('S. Colbe');
 for(const w of[campaign,rogue]){expect(w.exportState().config.performance).toEqual({version:2,context:'campaign'});expect(w.exportState().config.driving.version).toBe(5);expect(w.exportState().config.driving.lineup.t13).toBe('d012');}
 const h=A.VehiclePerformance.get('t13',A.VehiclePerformance.current.historical),c=A.VehiclePerformance.get('t13',A.VehiclePerformance.current.campaign);
 expect(h.strength).toBe(72);expect(c.strength).toBe(64);expect(h.focus).toBe(c.focus);expect(h.developmentPotential).toBe(c.developmentPotential);
 for(const key of ['acceleration','maxSpeed','braking','steerResponse','maxLateralAcceleration'])expect(h.parameters[key]).toBeGreaterThan(c.parameters[key]);
});

it('bindet die vollständigen gepaarten echten Runden an unveränderte Laufzeitquellen und native Uhren',()=>{
 const{api:A}=loadArcade({race:true}),technical=unpack('technical'),colbe=unpack('colbe');
 expect(technical.runs).toHaveLength(2);expect(colbe.runs).toHaveLength(6);expect(colbe.hashes).toEqual(technical.hashes);
 // The old release used eight laps. Verify its complete source manifest,
 // and keep the shared physics, car data and road geometry pinned today.
 const shared=new Set(['src/racing/physics.js','src/racing/track-surface.js','src/racing/track-shape.js','src/data/driver-attributes.js','src/data/arcade-tracks.js','src/data/arcade-roster.js']);
 for(const[file,hash]of Object.entries(technical.hashes)){
  const current=file==="src/racing/track-surface.js"?Buffer.from(readFileSync(file,"utf8").replace("model.pov?.circuit===4 && model.id===\"korea\" ? globalThis.CGPArcadeData?.koreaBoundaryV4 : model.pov?.circuit===2 ? globalThis.CGPArcadeData?.[model.id+\"BoundaryV2\"] : model.pov?.franceVersion===2 ? globalThis.CGPArcadeData?.franceBoundaryV2 : ","")):readFileSync(file),original=execFileSync('git',['show',technical.sourceCommit+':'+file],{maxBuffer:4*1024*1024});
  expect(createHash('sha256').update(original).digest('hex')).toBe(hash);
  if(shared.has(file))expect(current.equals(original),file).toBe(true);
 }
 for(const data of[technical,colbe]){
  for(const c of data.contexts)expect(c.profile).toEqual(plain(A.VehiclePerformance.get('t13',{version:2,context:c.context})));
  for(const r of data.runs){for(const[kind,n]of[['qualifying',1],['race',8]]){const v=r[kind];
   expect(v.initial.speed).toBe(0);expect(v.completed).toBe(n);expect(v.laps).toHaveLength(n);expect(v.laps.every(t=>t>0)).toBe(true);
   expect(v.firstCrossing.seconds+v.laps.reduce((a,b)=>a+b,0)).toBeCloseTo(v.finishTime,8);
   expect(v.config.performance).toEqual({version:2,context:r.context});expect(v.config.catchup||v.config.slipstream).toBe(false);expect(v.config.isolated).toBe(true);
  }}
 }
 const s=read('summary.json');for(const[label,data]of[['technical',technical],['colbe',colbe]])for(const row of s[label]){
  const h=data.runs.find(r=>r.context==='historical'&&r.seed===row.seed),c=data.runs.find(r=>r.context==='campaign'&&r.seed===row.seed);
  expect(row.qualifyingDifference).toBe(c.qualifying.laps[0]-h.qualifying.laps[0]);expect(row.raceDifference).toBe(c.race.finishTime-h.race.finishTime);
 }
});

it('verwendet für die getrennte Kampagnen-Baseline nur echte vollständige Wochenenden mit 13 richtigen Identitäten',()=>{
 const f=unpack('campaign-field'),s=read('summary.json');expect(f.weekends).toHaveLength(4);expect(s.campaignField).toHaveLength(4);
 expect(f.driverModel).toBe(5);expect(f.version).toBe(2);expect(f.sourceCommit).toBe(unpack('technical').sourceCommit);
 for(const r of f.weekends){expect(r.laps).toBe(8);expect(r.qualifying).toHaveLength(13);expect(r.order).toHaveLength(13);expect(r.playerDriver).toBe('d012');
  expect(new Set(r.order.map(e=>e.id)).size).toBe(13);for(const e of r.order){expect(e.completed).toBe(8);expect(e.finishTime).toBeGreaterThan(0);expect(e.driverId).toBe(r.lineup[e.id]);}
  const summary=s.campaignField.find(v=>v.seed===r.seed&&v.help===(r.condition==='campaign'));
  expect(summary.p1p13).toBe(r.order[12].finishTime-r.order[0].finishTime);expect(summary.contacts).toBe(r.contacts.length);
  expect(summary.passes).toBe(r.passes.length);expect(summary.latePasses).toBe(r.passes.filter(p=>p.time>r.order[0].finishTime/2).length);
 }
});
