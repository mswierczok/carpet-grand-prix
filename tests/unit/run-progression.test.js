import {beforeAll,it,expect} from 'vitest';
import {execFileSync} from 'node:child_process';
import {loadArcade} from '../helpers/arcade.js';
import {runProgressFixture} from '../helpers/run-progress-fixture.js';
import {advanceFixture} from '../helpers/run-fixtures.js';
let A,samples,finished;
const clone=v=>JSON.parse(JSON.stringify(v));
beforeAll(()=>{A=loadArcade({race:true}).api;samples=JSON.parse(execFileSync(process.execPath,['tests/helpers/run-progression-samples.js'],{encoding:'utf8',maxBuffer:16*1024*1024}));finished=runProgressFixture().finished;},240000);
function campaignAt(trackId){
 const R=A.RogueliteRun;
 if(trackId==='bahrain'){
  const r=R.create({id:'run-progression-nodes-0001',seed:42,driverId:'d012'});
  return R.beginRace(R.chooseAbility(r,r.startOffers[0]));
 }
 const paths={canada:['event-a'],korea:['event-b'],
  france:['event-a','canada','event-c'],england:['event-a','canada','event-d'],russia:['event-b','korea','event-e'],
  italy:['event-a','canada','event-c','france','event-f'],japan:['event-b','korea','event-e','russia','event-g']};
 let r=clone(finished);if(A.TeamAbilityStrategy.pendingWorkshop(r))r=R.chooseWorkshop(r,'acceleration');
 for(const id of paths[trackId]){
  if(A.RunMap.get(id).kind==='event'){
   r=R.enterEvent(r,id);r=R.completeEvent(r,r.eventContents[id].offers[0].id);
  }else r=advanceFixture(A,r,finished.campaign.weekend,1);
 }
 return R.beginRace(r);
}
function strip(value){const v=clone(value);delete v.config.progression;if(v.qualifying)delete v.session.race.config.progression;else delete v.session.config.progression;return v;}
it('hält vier konfigurierbare Stufen und lässt Stufe 1 physikalisch und fahrerisch exakt unverändert',()=>{
 expect(A.RunProgression.levels.map(l=>l.level)).toEqual([1,2,3,4]);
 for(const type of ['qualifying','race'])expect(strip(samples.samples.find(s=>s.level===1&&s.type===type).state)).toEqual(samples.samples.find(s=>s.level===0&&s.type===type).state);
 const p=A.AIDifficulty.forDriving('expert','bahrain',5),d=A.DriverPersonalities.decision({id:'d035',seed:42,model:5,mode:'race'},2.4,'bahrain');
 expect(A.RunProgression.planner(p,{version:1,level:1})).toBe(p);expect(A.RunProgression.decision(d,{version:1,level:1},'race')).toBe(d);
});
it('setzt native Qualifying-, Verkehrs- und isolierte Checkpoints aller Stufen exakt fort',()=>{
 expect(samples.restores).toHaveLength(15);expect(samples.restores.every(r=>r.equal)).toBe(true);
 for(const s of samples.samples)A.POVCheckpoint.weekend(s.state,false);
});
it('verändert weder manuelle Fahrbefehle noch Fahrzeugleistung des Spielers',()=>{
 const base=samples.manual[0];for(const row of samples.manual){expect(row.car).toEqual(base.car);expect(row.timing).toEqual(base.timing);}
 for(const s of samples.samples){const q=s.state.qualifying?s.state.session.race:s.state.session;
  expect(q.config.playerTeam).toBe('t13');expect(q.config.performance).toEqual({version:2,context:'campaign'});
 }
 const p=A.VehiclePerformance.get('t13',A.VehiclePerformance.current.campaign);expect(p.strength).toBe(64);expect(A.VehiclePerformance.get('t12',A.VehiclePerformance.current.campaign).strength).toBe(72);
});
it('wendet dieselben technischen Parameterbausteine auf alle zwölf Gegner an und erhält Teamcharakter',()=>{
 for(const step of A.RunProgression.levels){for(const team of A.CampaignConfig.teams){const base=A.VehiclePerformance.get(team.id,A.VehiclePerformance.current.campaign),p=A.VehiclePerformance.develop(base,step.development);
  expect(p.strength).toBe(base.strength);expect(p.focus).toBe(base.focus);expect(p.parameters.acceleration).toBe(base.parameters.acceleration*step.development.acceleration);
  expect(p.parameters.maxSpeed).toBe(base.parameters.maxSpeed*step.development.topSpeed);expect(p.parameters.braking).toBe(base.parameters.braking*step.development.braking);
  expect(p).toBe(A.VehiclePerformance.develop(base,step.development));
 }}
});
it('leitet neue Wochenenden ausschließlich vom festen Rennknoten ab und ignoriert fremde Leveloptionen',()=>{
 for(const track of ['bahrain','canada','korea','france','england','russia','italy','japan']){
  const run=campaignAt(track),level=A.RunMap.get(track).level,w=A.RunWeekend.create(run,{progression:{version:1,level:4}});expect(w.exportState().config.progression).toEqual({version:1,level});
  const captured=A.RogueliteRun.capture(run,w.exportState());expect(()=>A.RogueliteRun.validate(captured)).not.toThrow();
  const bad=clone(captured);bad.campaign.weekend.config.progression.level=level===4?1:4;bad.campaign.weekend.session.config.progression.level=level===4?1:4;expect(()=>A.RogueliteRun.validate(bad)).toThrow(/Rennknoten/);
 }
});
it('behält alte höhere Wochenenden ohne Kennung auch beim Neustart ohne Progression',()=>{
 const run=campaignAt('canada'),legacy=A.CampaignWeekend.create(run.campaign,{teamAbilities:A.TeamAbilityStrategy.descriptor(run)}),saved=A.RogueliteRun.capture(run,legacy.exportState());
 const restored=A.RunWeekend.create(saved);expect(restored.exportState().config.progression).toBeUndefined();expect(restored.restart()).toBe(true);expect(restored.exportState().config.progression).toBeUndefined();
 const fresh=A.RunWeekend.create(run);expect(fresh.exportState().config.progression.level).toBe(2);fresh.restart();expect(fresh.exportState().config.progression.level).toBe(2);
 const upgraded=A.RogueliteRun.capture(run,fresh.exportState());
 expect(A.RogueliteRun.compatibleProgress(saved,upgraded)).toBe(false);
 expect(A.RogueliteRun.compatibleProgress(upgraded,saved)).toBe(false);
});
it('behält Fahreridentitäten und Konstanzunterschiede bei getrennten Qualifying-/Rennmodifikatoren',()=>{
 const P=A.DriverPersonalities,step={version:1,level:4};
 for(const id of Object.keys(A.DriverAttributes.profiles))for(const mode of['qualifying','race']){const d=P.decision({id,model:5,mode,seed:9011},3.217,'england'),next=A.RunProgression.decision(d,step,mode);
  expect(next.profile).toBe(d.profile);expect(next.executionWave).toBe(d.executionWave);expect(next.cornerScale).toBeGreaterThanOrEqual(.9);expect(next.cornerScale).toBeLessThanOrEqual(1.055);expect(next.lineOffset).toBeCloseTo(d.lineOffset*.82,12);
 }
 expect(A.RunProgression.get(step).qualifyingPace).not.toBe(A.RunProgression.get(step).racePace);
});
it('weist unbekannte Modelle, vermischte Checkpoints und Progression in historischen Fahrzeugkontexten zurück',()=>{
 for(const bad of [null,{version:2,level:1},{version:1,level:0},{version:1,level:5},{version:1,level:2,extra:true}])expect(()=>A.RunProgression.validate(bad)).toThrow();
 const state=clone(samples.samples.find(s=>s.level===4&&s.type==='qualifying').state);state.session.race.config.progression.level=3;expect(()=>A.POVCheckpoint.weekend(state)).toThrow();
 state.session.race.config.progression.level=4;state.config.performance.context='historical';expect(()=>A.POVCheckpoint.weekend(state)).toThrow();
 const {api:old}=loadArcade({race:true});const track=old.TrackCatalog.get('bahrain');expect(old.RaceWeekend.create(track).exportState().config.progression).toBeUndefined();
 expect(old.CampaignWeekend.create(old.Campaign.create({driverId:'d035'})).exportState().config.progression).toBeUndefined();
});
