import {beforeAll,it,expect} from 'vitest';
import {loadArcade} from '../helpers/arcade.js';
import {runProgressFixture} from '../helpers/run-progress-fixture.js';
import {advanceFixture} from '../helpers/run-fixtures.js';
import {clone,futureTeamRun} from '../helpers/team-abilities.js';
let A,states;beforeAll(()=>{A=loadArcade({race:true}).api;states=runProgressFixture();},180000);
const storage=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
it('erzeugt neue Runs mit echter Version-1-Fähigkeit und schaltet ausschließlich Redwood frei',()=>{
 const r=A.RogueliteRun.create({id:'run-ability-initial-00001',seed:42,driverId:'d012'});expect(r.version).toBe(3);expect(r.teamAbility.id).toBe('workshop-miracle');expect(r.teamAbility.version).toBe(1);
 expect(r.campaign.unlocked.teamIds).toEqual(['t13']);expect(r.build.vehicleUpgrades).toEqual([]);expect(()=>A.RogueliteRun.chooseWorkshop(r,'grip')).toThrow();
});
it('vergibt nach tatsächlichem bestandenem Rennen eine gespeicherte Spielerwahl, ohne den abgeschlossenen GP zu verändern',()=>{
 const R=A.RogueliteRun,r=states.finished;expect(r.campaign.completed).toHaveLength(1);expect(A.TeamAbilityStrategy.pendingWorkshop(r)).toBe('bahrain');expect(R.reachable(r)).toEqual([]);expect(()=>R.enterEvent(r,'event-a')).toThrow();
 const q=R.chooseWorkshop(r,'acceleration');expect(q.teamAbility.state.workshop).toEqual([{trackId:'bahrain',stat:'acceleration'}]);expect(q.build.vehicleUpgrades[0].bonus).toBe(.0075);expect(q.campaign.weekend).toEqual(r.campaign.weekend);expect(q.campaign.completed).toEqual(r.campaign.completed);
 expect(()=>R.chooseWorkshop(q,'grip')).toThrow();expect(R.capture(q,q.campaign.weekend).teamAbility).toEqual(q.teamAbility);
 const s=storage();A.RunStore.load(s);expect(A.RunStore.save(r,{storage:s})).toBe(true);expect(A.RunStore.save(q,{storage:s})).toBe(true);const loaded=A.RunStore.load(s).game;expect(loaded.teamAbility).toEqual(q.teamAbility);expect(A.RunStore.save(r,{storage:s})).toBe(false);
});
it('wendet Werkstattwunder ab dem nächsten Wochenende nur auf das Spielerauto an',()=>{
 const R=A.RogueliteRun;let r=R.chooseWorkshop(states.finished,'acceleration');r=R.enterEvent(r,'event-a');r=R.completeEvent(r,r.eventContents['event-a'].offers[0].id);r=R.beginRace(r);
 const w=A.RunWeekend.create(r),config=w.exportState().config;expect(config.teamAbilities.playerUpgrades.acceleration).toBe(.0075);expect(config.progression).toEqual({version:1,level:2});
 const base=A.VehiclePerformance.get('t13',A.VehiclePerformance.current.campaign);expect(w.parameters.acceleration).toBeCloseTo(base.parameters.acceleration*(1.0075+config.teamAbilities.itemUpgrades.acceleration));
 const snap=w.snapshot();for(const e of snap.entries.filter(e=>!e.player)){const expected=A.VehiclePerformance.develop(A.VehiclePerformance.get(e.id,A.VehiclePerformance.current.campaign),A.RunProgression.get(config.progression).development);expect(e.performance).toEqual(expected);}
});
it('speichert drei explizite Entscheidungen vor dem Finale, ohne doppelte oder vierte Vergabe',()=>{
 const R=A.RogueliteRun;let r=R.chooseWorkshop(states.finished,'grip');
 for(const [event,track]of [['event-a','canada'],['event-d','england']]){r=R.enterEvent(r,event);r=R.completeEvent(r,r.eventContents[event].offers[0].id);r=advanceFixture(A,r,states.finished.campaign.weekend,1);}
 expect(r.teamAbility.state.workshop).toHaveLength(3);expect(r.build.vehicleUpgrades).toHaveLength(3);expect(()=>R.chooseWorkshop(r,'braking')).toThrow();
 r=R.enterEvent(r,'event-f');r=R.completeEvent(r,r.eventContents['event-f'].offers[0].id);r=R.beginRace(r);expect(A.RunWeekend.create(r).exportState().config.teamAbilities.playerUpgrades).toEqual({acceleration:.015,braking:0,grip:.0075});
});
it('erhält echte alte Run-Sicherungen ohne automatische Fähigkeitsmigration',()=>{
 const old=JSON.parse(requireFile('../fixtures/vehicle-performance-legacy-won-run.json')).save.active;
 const checked=A.RogueliteRun.validate(old);expect(checked).toEqual(old);expect(checked.version).toBe(1);expect(typeof checked.teamAbility).toBe('string');expect(A.RunWeekend.create(checked).exportState().config.teamAbilities).toBeUndefined();
});
import {readFileSync} from 'node:fs';function requireFile(path){return readFileSync(new URL(path,import.meta.url),'utf8');}
it('weist unbekannte Fähigkeitsversionen und gefälschte Verbesserungen ab, ohne einen gültigen Speicher zu ersetzen',()=>{
 const s=storage(),r=states.finished;A.RunStore.load(s);expect(A.RunStore.save(r,{storage:s})).toBe(true);const original=A.RunStore.raw(s),bad=clone(r);bad.teamAbility.version=2;expect(()=>A.RogueliteRun.validate(bad)).toThrow();expect(A.RunStore.save(bad,{storage:s})).toBe(false);expect(A.RunStore.raw(s)).toBe(original);
 const extra=clone(r);extra.build.vehicleUpgrades.push({source:'workshop-miracle',trackId:'bahrain',stat:'grip',bonus:1});expect(()=>A.RogueliteRun.validate(extra)).toThrow();
});
it('lässt Sektor-Poker nur vor dem Wochenende annehmen und übernimmt eine gespeicherte feste Zielvorgabe',()=>{
 const R=A.RogueliteRun;let r=futureTeamRun(A,'t03');r=R.chooseAbility(r,r.startOffers[0]);r=R.chooseChallenge(r);expect(r.teamAbility.state.challenges).toEqual([{trackId:'bahrain',sector:2,status:'pending'}]);
 expect(()=>R.chooseChallenge(r)).toThrow();r=R.beginRace(r);const w=A.RunWeekend.create(r);expect(w.exportState().config.teamAbilities.challenge).toEqual({trackId:'bahrain',sector:2});r=R.capture(r,w.exportState());expect(()=>R.chooseChallenge(r)).toThrow();
});
it('erfasst eine tatsächlich gefahrene saubere Sektor-Poker-Aufgabe und speichert genau einen zusätzlichen Eventplatz',()=>{
 const proof=JSON.parse((awaitChallenge()));expect(proof.challenge).toBe('passed');expect(proof.status).toBe('active');expect(proof.offerCount).toBe(proof.baseOfferCount+1);expect(proof.run.teamAbility.state.challenges).toEqual([{trackId:'bahrain',sector:2,status:'passed'}]);
 expect(A.RogueliteRun.validate(proof.run)).toEqual(proof.run);
 const s=storage();A.RunStore.load(s);expect(A.RunStore.save(proof.run,{storage:s})).toBe(true);expect(A.RunStore.load(s).game.eventContents).toEqual(proof.run.eventContents);
},180000);
import {execFileSync} from 'node:child_process';
function awaitChallenge(){return execFileSync(process.execPath,['tests/helpers/team-ability-challenge.js'],{encoding:'utf8',maxBuffer:8*1024*1024});}
it('weist fremde Sektoraufgaben, KI-Strategiezustände und überlange Cooldowns vor dem Laden zurück',()=>{
 const original=states.finished.campaign.weekend;
 const wrong=clone(original);wrong.config.teamAbilities.challenge={trackId:'bahrain',sector:2};wrong.session.config.teamAbilities.challenge={trackId:'bahrain',sector:2};expect(()=>A.POVCheckpoint.weekend(wrong)).toThrow();
 const ai=clone(original);ai.session.state.entries.find(e=>e.id==='t02').ability.activeSeconds=.01;expect(()=>A.POVCheckpoint.weekend(ai)).toThrow();
 const timer=clone(original);timer.session.state.entries.find(e=>e.id==='t07').ability.activeUntil=timer.session.state.elapsed+600;expect(()=>A.POVCheckpoint.weekend(timer)).toThrow();
});
