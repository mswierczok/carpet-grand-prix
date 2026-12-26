import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";
import {expertGrid} from "../../scripts/lib/expert-grid.js";
const {api:A,data}=loadArcade({race:true});

it("Japan V3 fährt links herum mit neuer Startlinie, freien Startplätzen und eigener Zeitnahme",()=>{
  const track=data.tracks.japan,w=A.RaceWeekend.create(track),s=w.surface;
  const old=A.RaceWeekend.create(track,{circuit:2}).surface;
  expect(w.exportState().config.circuit).toBe(3);
  expect(s.g.len).toBeCloseTo(old.g.len,5);
  expect(s.at(300).x).toBeLessThan(s.at(0).x-290);
  expect(s.checkpoints.map(c=>c.s/s.g.len)).toEqual([0,...data.japanV3.pov.sectorU]);
  for(const entry of w.snapshot().entries){
    expect(s.boundary.blocksFootprint(A.VehicleContacts.footprint(entry.car,w.parameters),entry.car.s)).toBe(false);
  }
  expect(w.startQualifying()).toBe(true);
  const dto=w.exportState();
  expect(A.RaceWeekend.restore(dto).surface.tunnel).toEqual(s.tunnel);
  dto.config.circuit=dto.session.race.config.circuit=2;
  expect(()=>A.RaceWeekend.restore(dto)).toThrow();
},60000);

it("verengt den Asphalt und verändert das Ausrollen an beiden Rampen",()=>{
  const w=A.RaceWeekend.create(data.tracks.japan),s=w.surface;
  const {center,depth,half,ramp,throats}=s.tunnel;
  function coast(d,lane=0){
    const c=A.Physics.spawn(s,d),at=s.at(d,lane);
    Object.assign(c,{x:at.x,y:at.y,vx:50*Math.cos(c.heading),vy:50*Math.sin(c.heading),speed:50,longitudinalSpeed:50});
    return A.Physics.step(c,{steer:0,throttle:0,brake:0},s,w.parameters,1/120);
  }
  const span=half+ramp/2;
  expect(coast(center).elevation).toBe(-depth);
  expect(coast(center-span).speed).toBeGreaterThan(coast(center).speed);
  expect(coast(center+span).speed).toBeLessThan(coast(center).speed);
  expect(Math.abs(s.at(center-half).ang-s.at(center+half).ang)).toBeGreaterThan(.8);
  expect(coast(0,s.roadRadius-1).offroad).toBe(false);
  for(const [d,,inset] of throats){
    expect(s.radiusAt(d)).toBeCloseTo(s.roadRadius-inset);
    expect(coast(d,s.roadRadius-1).offroad).toBe(true);
  }
});

it("speichert Plan 4 separat und hält die England-Qualifikation stabil",()=>{
  const {options}=expertGrid(A,"japan",42,"grid","pressure");
  const w=A.RaceWeekend.create(data.tracks.japan,options);
  w.pause(false);
  for(let i=0;i<110;i++)w.advance({throttle:1,brake:0,steer:0},1/30);
  expect(w.recover()).toBe(true);
  const restored=A.RaceWeekend.restore(w.exportState());
  expect(restored.exportState().config.linePlan).toBe(4);
  expect(restored.snapshot().car).toEqual(w.snapshot().car);
  const profile=(id,plan)=>A.AIDifficulty.forDriving(id,"england",5,undefined,plan);
  expect(profile("expert",4)).toMatchObject({...profile("expert"),cacheKey:expect.any(String)});
  for(const id of ["normal","beginner","hard"])expect(profile(id,4)).toBe(profile(id));
},60000);

it("zieht früher heraus und bleibt bei seitlicher Überlappung auf derselben Seite",()=>{
  const s=A.Surface.create(data.tracks.bahrain);
  function car(id,d,lane,v){
    const road=s.at(d,lane);
    return {...A.Physics.spawn(s,d),id,x:road.x,y:road.y,heading:road.ang,s:d,
      lane,speed:v,longitudinalSpeed:v,inRace:true};
  }
  for(const linePlan of [3,4]){
    const ctrl=A.Opponents.create(s,A.Physics.parameters,{
      difficulty:"expert",drivingVersion:5,racecraft:3,linePlan});
    const m={...ctrl.memory(0,0),personality:{id:"d023",mode:"race",model:5,seed:42}};
    const me=car("t01",0,0,85);
    ctrl.input(me,[me,car("t13",49,0,83)],m);
    if(linePlan===3){
      expect(m.attacking).toBeFalsy();
      continue;
    }
    expect(m.attacking).toBe("t13");
    const chosen=m.lane;
    expect(chosen).not.toBe(0);
    const outside=car("t01",50,Math.sign(chosen)*6.5,85);
    outside.hitCar=true;
    m.hold=0;
    ctrl.input(outside,[outside,car("t13",51,0,83)],m);
    expect(m.lane).toBe(chosen);
    expect(m.hold).toBeGreaterThan(0);
  }
},60000);
