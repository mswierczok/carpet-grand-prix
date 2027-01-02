import {beforeAll,it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {setupRun,driveNative,advanceFixture,clone} from '../helpers/run-fixtures.js';
let A,run,qualifying,racing,finishing,finished,originalWeekend,qualifyingStart,raceStart;
beforeAll(()=>{
 ({A,run}=setupRun());
 const native=originalWeekend=A.RaceWeekend;
 // Public one-lap option only in this test realm. Mandatory qualifying and
 // all 13 native physics/timing participants remain real.
 A.RaceWeekend={...native,create:(track,options={})=>native.create(track,{...options,laps:1})};
 run=A.RogueliteRun.beginRace(A.RogueliteRun.chooseAbility(run,run.startOffers[0]));
 const w=A.RunWeekend.create(run);w.startQualifying();qualifyingStart=w.exportState();driveNative(A,w,s=>s.race.elapsed>2);qualifying=w.exportState();
 driveNative(A,w,s=>!!s.qualifyingResult);raceStart=w.exportState();w.pause(false);driveNative(A,w,s=>s.race.elapsed>2);racing=w.exportState();
 driveNative(A,w,s=>s.entries.find(e=>e.player).finishTime!==null);finishing=w.exportState();
 driveNative(A,w,s=>s.race.phase==='finished');finished=w.exportState();
},240000);
function slot(active){const values=new Map([['carpet_gp_pov_game_v1','pov-unchanged'],['carpet_gp_campaign_v1','compat-unchanged']]);
 const storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
 A.RunStore.load(storage);expect(A.RunStore.save(active,{storage,now:1000})).toBe(true);return{values,storage};}

for(const[kind,getCheckpoint]of[['Qualifying',()=>qualifying],['gewertetes Rennen',()=>racing]])it('setzt nur das bestätigte unfertige '+kind+' im dedizierten Speicherpfad zurück',()=>{
 const checkpoint=getCheckpoint(),active=A.RogueliteRun.capture(run,checkpoint,1000),{values,storage}=slot(active),S=A.RunStore;
 const reset=A.CampaignNavigation.runReturn(active,checkpoint,2000);
 if(active.raceCommitted)expect(S.save(reset,{storage,now:2000})).toBe(false); // normal rollback/import stays forbidden
 const next=S.returnToMenu(checkpoint,{storage,now:2000});expect(next).not.toBeNull();
 expect(next.id).toBe(active.id);expect(next.seed).toBe(active.seed);expect(next.route).toEqual(active.route);expect(next.visited).toEqual(active.visited);
 expect(next.decisions).toEqual(active.decisions);expect(next.eventContents).toEqual(active.eventContents);expect(next.startAbility).toBe(active.startAbility);
 expect(next.campaign.completed).toEqual(active.campaign.completed);expect(next.campaign.driverId).toBe(active.campaign.driverId);expect(next.raceCommitted).toBe(false);
 const saved=next.campaign.weekend;expect(saved.qualifying).toBe(false);expect(saved.result).toBeNull();expect(saved.session.state.phase).toBe('grid');expect(saved.session.state.elapsed).toBe(0);
 expect(saved.config.gridOrder).toBeNull();expect(saved.config.driving).toEqual(checkpoint.config.driving);expect(saved.config.performance).toEqual(checkpoint.config.performance);
 expect(saved.session.state.entries.every(e=>e.car.speed===0&&e.timing.completed===0)).toBe(true);
 expect(A.RunWeekend.create(S.load(storage).game).snapshot().campaignPhase).toBe('qualifying-ready');
 expect(values.get('carpet_gp_pov_game_v1')).toBe('pov-unchanged');expect(values.get('carpet_gp_campaign_v1')).toBe('compat-unchanged');
});
it('erhält frühere Ergebnisse und das vollständige Run-Archiv beim Rückweg',()=>{
 const R=A.RogueliteRun,good=advanceFixture(A,run,finished,1),event=R.enterEvent(good,'event-a'),next=R.beginRace(R.completeEvent(event,event.eventContents['event-a'].offers[0].id)),w=A.RunWeekend.create(next);
 w.startQualifying();const active=R.capture(next,w.exportState(),1000),{storage}=slot(good),S=A.RunStore;
 const other=R.create({id:'run-another-navigation-0001',seed:321,driverId:'d035'});
 expect(S.replace(other,S.raw(storage),{storage,now:1100})).toBe(true);
 const otherActive={...active,id:'run-navigation-next-0002'};
 // Archives now originate from explicit backup imports, never a new campaign.
 const backup={version:1,kind:'roguelite-save',active:otherActive,archive:[good]};
 expect(S.replace(backup,S.raw(storage),{storage,now:1200})).toBe(true);
 expect(S.load(storage).archive.map(r=>r.id)).toEqual([other.id,good.id]);
 const archive=clone(S.load(storage).archive),reset=S.returnToMenu(w.exportState(),{storage,now:1300});
 expect(reset.campaign.completed).toEqual(active.campaign.completed);expect(reset.route).toEqual(active.route);expect(reset.decisions).toEqual(active.decisions);
 expect(S.load(storage).archive).toEqual(archive);
});
it('setzt nach dem Zieleinlauf weder das feststehende Spielergebnis noch eine Niederlage zurück',()=>{
 const active=A.RogueliteRun.capture(run,racing,1000),kept=A.CampaignNavigation.runReturn(active,finishing,2000);
 expect(kept.campaign.weekend).toEqual(finishing);expect(kept.raceCommitted).toBe(true);
 const failed=advanceFixture(A,run,finished,11),{storage}=slot(failed),S=A.RunStore;
 expect(S.returnToMenu(racing,{storage})).toBeNull();
 const next=S.returnToMenu(failed.campaign.weekend,{storage,now:2000});expect(next.status).toBe('failed');expect(next.outcome).toEqual(failed.outcome);
 expect(next.campaign.completed).toEqual(failed.campaign.completed);expect(next.phaseHistory).toEqual(failed.phaseHistory);
 expect(A.RogueliteRun.reachable(next)).toEqual([]);
});
it('lässt fremde Tabs, verweigerten Speicher und ungültige Daten unverändert',()=>{
 const active=A.RogueliteRun.capture(run,racing,1000),{storage,values}=slot(active),S=A.RunStore;
 const prior=S.raw(storage);values.set(S.key,prior+' ');expect(S.returnToMenu(racing,{storage})).toBeNull();expect(S.raw(storage)).toBe(prior+' ');
 S.load(storage);const denied={getItem:storage.getItem,setItem(){throw Error('denied');}};expect(S.returnToMenu(racing,{storage:denied})).toBeNull();expect(S.raw(storage)).toBe(prior+' ');
 for(const text of ['{bad','{"version":99}']){values.set(S.key,text);S.load(storage);expect(S.returnToMenu(racing,{storage})).toBeNull();expect(S.raw(storage)).toBe(text);}
});
it('behält beim Zurücksetzen auch alte Fahrzeug-/Fahrerversionen und Qualifying-Formate',()=>{
 const f=JSON.parse(readFileSync(new URL('../fixtures/driver-v3-checkpoints.json',import.meta.url))),old=f.cases.find(c=>c.qualifying).before,
  game=A.Campaign.create({driverId:old.config.driving.lineup.t13}),saved=A.Campaign.capture(game,old,1000);
 const temporary=A.RaceWeekend;let next;
 try{A.RaceWeekend=originalWeekend;next=A.CampaignNavigation.campaignReturn(saved,old,2000);}finally{A.RaceWeekend=temporary;}
 expect(next.weekend.config.performance).toEqual(old.config.performance);expect(next.weekend.config.driving).toEqual(old.config.driving);
 expect(next.weekend.config.qualifyingFormat).toBe(old.config.qualifyingFormat);expect(next.weekend.config.laps).toBe(old.config.laps);expect(next.weekend.session.state.elapsed).toBe(0);
 expect(A.CampaignWeekend.create(next).snapshot().campaignPhase).toBe('qualifying-ready');
});
for(const [kind,checkpoint] of [['Qualifying',()=>qualifying],['Rennen',()=>racing]]) {
 it('startet nur das laufende '+kind+' nach Reload aus dem unveränderten Run neu',()=>{
  const prior=checkpoint(),active=A.RogueliteRun.capture(run,prior,1000),{storage}=slot(active),S=A.RunStore;
  const live=A.RunWeekend.create(S.load(storage).game).exportState();
  const next=S.restartSession(active.id,live,{storage,now:2000});
  expect(next,S.lastError).toBeTruthy();
  const saved=S.load(storage).game;
  expect(saved).toEqual(next.run);
  for(const key of ['id','seed','route','visited','decisions','eventContents','startAbility','build','raceCommitted'])
   expect(saved[key]).toEqual(active[key]);
  const w=saved.campaign.weekend;
  expect(w).toEqual(prior.qualifying ? qualifyingStart : raceStart);
  expect(w.config).toEqual(prior.config);
  expect(w.result).toEqual(prior.result);
  expect(w.qualifying).toBe(prior.qualifying);
  const state=next.session.snapshot();
  expect(state.race.elapsed).toBe(0);
  expect(state.race.phase).toBe(prior.qualifying?'countdown':'grid');
  expect(next.session.exportState()).toEqual(w);
  expect(A.RunWeekend.create(saved).snapshot().campaignPhase).toBe(state.campaignPhase);
 });
}
it('schützt den Speicher bei Neustart nach Zieleinlauf, in fremden Tabs und bei Schreibfehlern',()=>{
 const active=A.RogueliteRun.capture(run,racing,1000),{storage,values}=slot(active),S=A.RunStore;
 const raw=S.raw(storage);
 expect(S.restartSession(active.id,finishing,{storage})).toBeNull();
 expect(S.restartSession(active.id,qualifying,{storage})).toBeNull();
 expect(S.restartSession(active.id,racing,{storage:{...storage,setItem(){throw Error('quota');}}})).toBeNull();
 expect(S.raw(storage)).toBe(raw);
 values.set(S.key,raw+' ');
 expect(S.restartSession(active.id,racing,{storage})).toBeNull();
 expect(S.raw(storage)).toBe(raw+' ');
});
