import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";
import {expertGrid} from "../../scripts/lib/expert-grid.js";
const {api:A,data}=loadArcade({race:true});

it.each(["japan","korea"])("%s trennt alte und neue Zeitlinien, Startplätze, Rücksetzung und Checkpoints",id=>{
  const track=data.tracks[id];
  const w=A.RaceWeekend.create(track,{circuit:2}),s=w.surface,old=A.RaceWeekend.create(track,{circuit:1});
  expect(s.g.len).not.toBe(old.surface.g.len);
  expect(s.checkpoints.map(g=>g.s/s.g.len)).toEqual([0,...data.circuits[id].pov.sectorU]);
  for(const g of s.checkpoints){
    expect(g.maxLane).toBeGreaterThan(s.roadRadius);
    expect(g.minLane).toBeLessThan(-s.roadRadius);
  }
  expect(w.snapshot().entries).toHaveLength(13);
  for(const e of w.snapshot().entries)
    expect(s.boundary.blocksFootprint(A.VehicleContacts.footprint(e.car,w.parameters),e.car.s)).toBe(false);
  if(id==="japan"){
    expect(s.at(680).x-s.at(0).x).toBeGreaterThan(675);
    expect(Math.abs(s.at(680).y-s.at(0).y)).toBeLessThan(20);
  }else{
    const [{center,under}]=s.bridge.specs;
    const a=s.at(center),b=s.at(under);
    expect(Math.hypot(a.x-b.x,a.y-b.y)).toBeLessThan(.001);
    expect(s.bridge.heightAt(center)-s.bridge.heightAt(under)).toBe(24);
  }
  w.pause(false);
  for(let i=0;i<110;i++)w.advance({throttle:1,brake:0,steer:0},1/30);
  expect(w.recover()).toBe(true);
  const c=w.snapshot().car;
  expect(s.project(c,c.s).distance).toBeLessThan(s.roadRadius);
  for(const race of [old,A.RaceWeekend.create(track,{circuit:2})]){
    expect(race.startQualifying()).toBe(true);
    const dto=race.exportState();
    expect(A.RaceWeekend.restore(dto).surface.g.len).toBe(race.surface.g.len);
    dto.config.circuit=dto.session.race.config.circuit=race===old?2:undefined;
    expect(()=>A.RaceWeekend.restore(dto)).toThrow();
  }
},120000);

it("pinnt den Rennplan beim Speichern und trennt Qualifying und andere Stufen",()=>{
  for(const id of ["bahrain","canada","korea"]){
    const profile=(plan,race,difficulty="expert")=>A.AIDifficulty.forDriving(difficulty,id,5,race,plan);
    expect(profile(3,undefined)).toBe(profile(2,undefined));
    expect(profile(3,3).cacheKey).not.toBe(profile(2,3).cacheKey);
    for(const d of ["beginner","normal","hard"])expect(profile(3,3,d)).toBe(profile(2,3,d));
  }
  for(const version of ["line2","line3"]){
    const {options}=expertGrid(A,"bahrain",42,"grid",version);
    const w=A.RaceWeekend.create(data.tracks.bahrain,options),dto=w.exportState();
    expect(A.RaceWeekend.restore(dto).exportState().config.linePlan).toBe(options.linePlan);
    dto.config.linePlan=dto.session.config.linePlan=6;
    expect(()=>A.RaceWeekend.restore(dto)).toThrow();
  }
},60000);

it("reduziert Fehler bei denselben Fahrerentscheidungen, ohne die Pace des Autos zu ändern",()=>{
  const opening=A.AIDifficulty.forDriving("expert","canada",5,3,3).openingRace;
  let before=0,after=0;
  const memory={model:5,id:"d012",seed:42,mode:"race"};
  for(let i=0;i<2000;i++){
    const u=(i+.5)/11;
    const a=A.DriverPersonalities.decision(memory,u,"canada");
    const b=A.DriverPersonalities.decision(memory,u,"canada",opening);
    expect(b.paceScale).toBe(a.paceScale);
    if(a.executionError>0)before++;
    if(b.executionError>0)after++;
  }
  expect(after).toBeLessThan(before);
  expect(after).toBeGreaterThan(0);
});
