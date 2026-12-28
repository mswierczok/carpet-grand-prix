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
  save.config.landscape=save.session.config.landscape=3;
  expect(()=>A.RaceWeekend.restore(save)).toThrow();
},120000);
