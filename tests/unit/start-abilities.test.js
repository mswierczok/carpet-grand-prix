import {it,expect} from "vitest";
import {readFileSync} from "node:fs";
import {loadArcade} from "../helpers/arcade.js";

const {api:A}=loadArcade({race:true}), R=A.RogueliteRun;
const inspect=active=>A.RunStore.inspect(JSON.stringify({version:1,kind:"roguelite-save",active,archive:[]})).active;
const expected={
  "Ruhige Hand":{steerResponse:.015,steerReturnResponse:.015},
  "Improvisation":{braking:.015},
  "Teamgeist":{maxLateralAcceleration:.01},
  "Technikblick":{maxSpeed:.005,gripSpeedReference:.005},
  "Mut zum Start":{acceleration:.01},
  "Gute Vorbereitung":{braking:.0075,maxLateralAcceleration:.005},
};
const fields=new Set(Object.values(expected).flatMap(Object.keys));
for(const [name,modifiers] of Object.entries(expected))it(name+" wirkt genau einmal ab Bahrain und nur beim Spieler",()=>{
  const id=A.RunMap.abilities.find(a=>a.name===name).id;
  const seed=Array.from({length:64},(_,i)=>i).find(i=>A.RunMap.generate(i).startOffers.includes(id));
  const draft=R.create({id:"run-start-test-"+seed,seed,driverId:"d012"});
  const run=R.beginRace(inspect(R.chooseAbility(draft,id)));
  expect(()=>R.chooseAbility(run,id)).toThrow();
  const w=A.RunWeekend.create(run);
  function check(weekend){
    const entries=weekend.snapshot().entries;
    expect(entries).toHaveLength(13);
    for(const entry of entries){
      const base=A.VehiclePerformance.get(entry.id,A.VehiclePerformance.current.campaign);
      if(!entry.player)expect(entry.performance).toEqual(base);
      else for(const field of fields)expect(entry.performance.parameters[field]).toBeCloseTo(
        base.parameters[field]*(1+(modifiers[field]??0)),10);
    }
  }
  check(w);
  expect(w.startQualifying()).toBe(true);
  check(w);
  const saved=inspect(R.capture(run,w.exportState(),1000));
  check(A.RunWeekend.create(saved));
  expect(saved.campaign.weekend.config.teamAbilities.startAbility).toBe(id);
  saved.startAbility=draft.startOffers.find(other=>other!==id);
  expect(()=>inspect(saved)).toThrow();
});
it("setzt das Format-3-Qualifying von main ohne rückwirkende Boni fort",()=>{
  const text=readFileSync("tests/fixtures/format3-before-start.json","utf8");
  const save=A.RunStore.inspect(text);
  expect(JSON.stringify(save)).toBe(text);
  const w=A.RunWeekend.create(save.active);
  expect(w.exportState().config.teamAbilities.version).toBe(2);
  expect(w.parameters).toEqual(A.VehiclePerformance.get("t13",A.VehiclePerformance.current.campaign).parameters);
});
