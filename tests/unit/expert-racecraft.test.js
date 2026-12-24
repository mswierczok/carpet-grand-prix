import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";
const {api:A}=loadArcade({race:true}),R=A.RogueliteRun;
function start(difficulty){
  const draft=R.create({id:"run-fast-example-1",seed:42,difficulty,driverId:"d012"});
  return R.beginRace(R.chooseAbility(draft,draft.startOffers[0]));
}
it("reserviert den neuen Plan für neue Expertenrennen",()=>{
  for(const id of ["beginner","normal","hard"]){
    expect(A.RunWeekend.create(start(id)).exportState().config.driving.racecraft).toBeUndefined();
    expect(A.AIDifficulty.forDriving(id,"bahrain",5,2)).toBe(A.AIDifficulty.forDriving(id,"bahrain",5));
  }
  const old=A.AIDifficulty.forDriving("expert","bahrain",5);
  expect(A.AIDifficulty.forDriving("expert","bahrain",5,2).cacheKey).not.toBe(old.cacheKey);
  expect(old.racecraft).toBeUndefined();
  const run=start("expert"),w=A.RunWeekend.create(run);
  w.startQualifying();
  const saved=R.capture(run,w.exportState(),1000);
  const copy=A.RunStore.inspect(JSON.stringify({version:1,kind:"roguelite-save",active:saved,archive:[]}));
  const driving=A.RunWeekend.create(copy.active).exportState().config.driving;
  expect(driving.racecraft).toBe(2);
  expect(()=>A.DriverPersonalities.validate({...driving,racecraft:3})).toThrow();
});
it("setzt beide Rennplaner deterministisch fort und erhält die Fahrzeugprofile",()=>{
  const config=A.RunWeekend.create(start("expert")).exportState().config;
  const track=A.TrackCatalog.get("bahrain"),old={...config.driving};
  delete old.racecraft;
  const races=[old,config.driving].map(driving=>A.RaceSession.create(track,{...config,driving}));
  const profiles=r=>r.snapshot().entries.map(e=>e.performance);
  expect(profiles(races[0])).toEqual(profiles(races[1]));
  function drive(r){
    r.pause(false);
    for(let i=0;i<165;i++)r.advance({throttle:1,brake:0,steer:0},1/30);
  }
  for(const r of races){
    drive(r);
    const copy=A.RaceSession.restore(JSON.parse(JSON.stringify(r.exportState())));
    drive(r);drive(copy);
    expect(copy.exportState()).toEqual(r.exportState());
  }
  const poses=r=>r.snapshot().entries.filter(e=>!e.player).map(e=>e.car.s);
  expect(poses(races[0])).not.toEqual(poses(races[1]));
});
