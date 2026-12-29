import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";
const {api:A,data}=loadArcade({race:true});
function probe(id,version,s,lane,angle=0,depth=0){
  const game=A.RaceWeekend.create(data.tracks[id],{playerTeam:"t13",landscape:version});
  const surface=game.surface,save=game.exportState(),dto=save.session.state;
  const entry=dto.entries.find(e=>e.id==="t13");
  const {x,y,ang}=surface.at(s,lane),heading=ang+angle;
  dto.phase="racing";dto.countdown=0;
  Object.assign(entry.car,{x,y,s,heading,vx:90*Math.cos(heading),vy:90*Math.sin(heading),
    speed:90,longitudinalSpeed:90,elevation:depth||surface.bridge.heightAt(s),pitch:surface.bridge.pitchAt(s),
    offroad:Math.abs(lane)>surface.roadRadius});
  entry.previous={...entry.car};
  const restored=A.RaceWeekend.restore(save);
  expect(restored.exportState()).toEqual(save);
  restored.pause(false);
  return restored;
}
function drive(w,steps,steer=0){
  for(let i=0;i<steps;i++)w.advance({throttle:1,brake:0,steer},1/120);
  return w.snapshot().car;
}
it("Bahrain verliert am inneren Sandrand keinen Großteil des Tempos und löst den Randstatus",()=>{
  const a=probe("bahrain",1,1510,18,-.075),b=probe("bahrain",2,1510,18,-.075);
  expect(drive(b,36).speed-drive(a,36).speed).toBeGreaterThan(20);
  expect(drive(b,36).offroad).toBe(false);
  expect(b.exportState().session.state.entries.find(e=>e.id==="t13").contactRecovery).toBeUndefined();
},120000);
it("Auf Schnee bleibt die Korrektur gleich, das Heck bricht stärker aus, der Eisrand führt weniger",()=>{
  const old=probe("russia",1,1610,0),snow=probe("russia",2,1610,0);
  expect(drive(snow,12,.1)).toEqual(drive(old,12,.1));
  const slip=c=>Math.abs(Math.sin(c.heading)*c.vx-Math.cos(c.heading)*c.vy);
  expect(slip(drive(snow,40,.92))).toBeGreaterThan(1.3*slip(drive(old,40,.92)));
  const edge=snow.surface.roadRadius+5;
  const ice=probe("russia",2,1610,edge,-.015),before=probe("russia",1,1610,edge,-.015);
  expect(drive(before,60,-.85).offroad).toBe(false);
  expect(drive(ice,60,-.85).offroad).toBe(true);
},120000);
it("Japan trennt überlappende Ebenen, behält das Deck beim Laden und lässt den alten Kurs offen",()=>{
  const legacy=probe("japan",0,2280,4.5);
  expect(legacy.surface.fork).toBeUndefined();
  const a=probe("japan",2,2280,4.5),b=probe("japan",2,2280,4.5,0,-31);
  const upper=drive(a,3),lower=drive(b,3);
  expect(upper.elevation).toBe(0);
  expect(lower.elevation).toBe(-31);
  expect(A.VehicleContacts.overlap(upper,lower,b.parameters)).toBeNull();
  const f=b.surface.fork;
  expect(f.lower(lower)).toBe(true);
  for(const s of [f.from,f.to]){
    expect(f.height(s)).toBeCloseTo(0);
    expect(f.pitch(s)).toBeCloseTo(0,2);
  }
  expect(b.surface.checkpoints).toEqual(legacy.surface.checkpoints);
  const save=b.exportState();
  save.config.landscape=save.session.config.landscape=6;
  expect(()=>A.RaceWeekend.restore(save)).toThrow();
},120000);
it("Japan West verbindet die linke Schleife mit der Geraden und behält Tor und Ebene beim Laden",()=>{
  const w=A.RaceWeekend.create(data.tracks.japan,{playerTeam:"t13"});
  const road=w.surface,f=road.fork;
  expect(A.JapanWest.crossing(road)).toBeCloseTo(148.96,2);
  expect(f.at(f.from).x).toBeCloseTo(road.at(f.from,f.offset).x);
  expect(f.at(f.to).y).toBeCloseTo(road.at(f.to,f.offset).y);
  expect(f.at(1250).x).toBeLessThan(300);
  expect(road.bridge.heightAt(road.tunnel.center)).toBe(-33);
  for(const s of [f.from,f.to]){
    expect(f.height(s)).toBeCloseTo(0);
    expect(f.pitch(s)).toBeCloseTo(0,2);
  }
  const save=w.exportState(),dto=save.session.state,e=dto.entries.find(e=>e.id==="t13");
  const s=road.checkpoints[1].s-1,point=f.at(s);
  Object.assign(e.car,{x:point.x,y:point.y,s,heading:point.ang,
    vx:64*Math.cos(point.ang),vy:64*Math.sin(point.ang),speed:64,longitudinalSpeed:64,
    elevation:f.height(s),pitch:f.pitch(s)});
  e.previous={...e.car};e.lastSafe=s;
  Object.assign(e.timing,{started:true,nextGate:1,lapStart:0});
  dto.phase="racing";dto.countdown=0;
  const game=A.RaceWeekend.restore(save);
  game.pause(false);
  expect(drive(game,6).elevation).toBe(-31);
  expect(game.snapshot().timing.nextGate).toBe(2);
  expect(game.recover()).toBe(true);
  expect(f.lower(game.snapshot().car)).toBe(true);
  const loaded=A.RaceWeekend.restore(game.exportState());
  expect(loaded.snapshot().car).toEqual(game.snapshot().car);
  expect(loaded.snapshot().timing.nextGate).toBe(2);
},120000);
it("Japan West verbreitert nur neue Wochenenden",()=>{
  for(const [landscape,half] of [[3,10],[4,15]]){
    const game=A.RaceWeekend.create(data.tracks.japan,{landscape});
    expect(A.RaceWeekend.restore(game.exportState()).surface.fork.half).toBe(half);
  }
  const s=A.RaceWeekend.create(data.tracks.japan).surface;
  expect(s.fork.half).toBe(s.roadRadius);
},120000);
it("Russland speichert den Flug und baut beim Aufsetzen die Haftung wieder auf",()=>{
  const game=probe("russia",4,1070,-4),surface=game.surface;
  for(const [s,,length] of surface.snowDrive.banks){
    for(const b of surface.bridge.specs){
      expect(Math.abs(surface.gap(s,b.center))).toBeGreaterThan(length+3+b.ramp+b.plateau);
      expect(Math.abs(surface.gap(s,b.under))).toBeGreaterThan(length+3+surface.outerRadius);
    }
  }
  let car=drive(game,40);
  for(let i=0;i<50&&!car.snow.air;i++)car=drive(game,1);
  expect(car.snow.air).toBe(true);
  const save=game.exportState(),loaded=A.RaceWeekend.restore(save);
  loaded.pause(false);
  const next=drive(loaded,1,1);
  expect(next.vx).toBe(car.vx);
  expect(next.vy).toBe(car.vy);
  expect(next).toEqual(drive(game,1,1));
  for(let i=0;i<65&&car.snow.air;i++)car=drive(game,1);
  expect(car.snow.air).toBe(false);
  expect(car.snow.landing).toBeGreaterThan(0);
  expect(drive(game,36).snow.landing).toBe(0);
},120000);
