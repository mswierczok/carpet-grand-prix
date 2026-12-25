import {gunzipSync} from "node:zlib";
import {readFileSync} from "node:fs";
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
    expect(A.AIDifficulty.forDriving(id,"bahrain",5,3)).toBe(A.AIDifficulty.forDriving(id,"bahrain",5));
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
  expect(driving.racecraft).toBe(3);
  expect(()=>A.DriverPersonalities.validate({...driving,racecraft:4})).toThrow();
});
it("setzt alle drei Rennplaner deterministisch fort und erhält die Fahrzeugprofile",()=>{
  const config=A.RunWeekend.create(start("expert")).exportState().config;
  const track=A.TrackCatalog.get("bahrain"),old={...config.driving};
  delete old.racecraft;
  const races=[old,{...old,racecraft:2},config.driving].map(driving=>A.RaceSession.create(track,{...config,driving}));
  const profiles=r=>r.snapshot().entries.map(e=>e.performance);
  expect(profiles(races[0])).toEqual(profiles(races[1]));
  expect(profiles(races[1])).toEqual(profiles(races[2]));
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
  const v3=races[2].exportState(),legacy=races[1].exportState();
  const active=v3.state.entries.find(e=>e.driver.duel);
  expect(active).toBeDefined();
  legacy.state.entries[0].driver.duel=active.driver.duel;
  expect(()=>A.RaceSession.restore(legacy)).toThrow();
  active.driver.duel.remaining=4;
  expect(()=>A.RaceSession.restore(v3)).toThrow();
  const poses=r=>r.snapshot().entries.filter(e=>!e.player).map(e=>e.car.s);
  expect(poses(races[1])).not.toEqual(poses(races[2]));
  expect(poses(races[0])).not.toEqual(poses(races[1]));
});
it("verwendet im Qualifying denselben Plan und eigene Renncaches",()=>{
  const config=A.RunWeekend.create(start("expert")).exportState().config;
  const profile=v=>A.AIDifficulty.forDriving("expert","bahrain",5,v);
  expect(profile(2).cacheKey).not.toEqual(profile(3).cacheKey);
  const simulate=racecraft=>{
    const race=A.QualifyingSession.create(A.TrackCatalog.get("bahrain"),{...config,
      driving:{...config.driving,racecraft}});
    race.pause(false);
    for(let i=0;i<200;i++)race.advance({steer:0,throttle:1,brake:0},1/30);
    expect(race.snapshot().race.elapsed).toBeGreaterThan(0);
    return race.exportState().race.state;
  };
  expect(simulate(3)).toEqual(simulate(2));
});

// Isolate decisions on real Bahrain geometry. No change to a running session.
it("erkennt rechtzeitig Angreifer und kontert erst nach einem vollständigen Wechsel",()=>{
  const surface=A.Surface.create(A.TrackCatalog.get("bahrain"));
  const ctrl=A.Opponents.create(surface,A.Physics.parameters,{
    difficulty:"expert",drivingVersion:5,racecraft:3,diagnostics:true});
  function state(id){
    return {...ctrl.memory(0,0),personality:{id,mode:"race",model:5,seed:42}};
  }
  function step(m,d,gap,speed,offset=0){
    function car(id,s,lane,v){
      const road=surface.at(s,lane);
      return {...A.Physics.spawn(surface,s),id,x:road.x,y:road.y,heading:road.ang,
        s,lane,speed:v,longitudinalSpeed:v,inRace:true};
    }
    const me=car("t01",d,0,85),other=car("t13",d+gap,offset,speed);
    ctrl.input(me,[me,other],m);
  }
  const quick=state("d023"),late=state("d014"),alongside=state("d023");
  step(quick,0,-32,88);
  step(late,0,-32,88);
  expect(quick.defending).toBe("t13");
  expect(quick.lane).toBeGreaterThan(0);
  expect(late.defending).toBeFalsy();
  step(alongside,0,-3,91,7);
  expect(alongside.defending).toBeFalsy();
  expect(alongside.lane).toBe(0);
  expect(alongside.duel.target).toBeNull();
  const locked=quick.lane;
  step(quick,0,-5,89,7);
  expect(quick.lane).toBe(locked);
  expect(quick.duel.lock).toBeGreaterThan(0);
  for(const id of ["d035","d037"]){
    const m=state(id);
    step(m,140,-15,85);
    step(m,140,-3,85,7);
    expect(m.duel.target).toBeNull();
    step(m,140,18,84.1);
    if(id==="d035"){
      expect(m.attacking).toBe("t13");
      expect(m.duel.target).toBeNull();
    }else{
      expect(m.duel.target).toBe("t13");
      step(m,140,85,90);
      expect(m.duel.target).toBeNull();
    }
  }
});
it("fährt einen unveränderten PR-77-Spielstand über die erste Kurve exakt weiter",()=>{
  const ref=JSON.parse(gunzipSync(readFileSync("tests/fixtures/expert-v2.json.gz")));
  expect(ref.source).toBe("a3860ab24bf4a434f5e90327ef49185f26ced1e4");
  expect(ref.before.config.driving.racecraft).toBe(2);
  const race=A.RaceSession.restore(ref.before);
  expect(race.exportState()).toEqual(ref.before);
  race.pause(false);
  for(let i=0;i<90;i++)race.advance({throttle:1,brake:0,steer:0},1/30);
  race.pause(true);
  expect(race.exportState()).toEqual(ref.after);
});
