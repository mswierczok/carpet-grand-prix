import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";
const {api:A,data}=loadArcade({race:true});

it("Kanada erhält die Linie und Holzbrücke und versenkt nur den parallelen Rückweg",()=>{
  const track=data.tracks.canada,game=A.RaceWeekend.create(track,{circuit:1,landscape:2}),s=game.surface;
  const legacy=A.RaceWeekend.create(track,{landscape:1});
  const old=A.RaceWeekend.restore(legacy.exportState()).surface;
  expect(old.ford).toBeUndefined();
  expect(s.g.pts).toEqual(old.g.pts);
  expect(s.checkpoints).toEqual(old.checkpoints);
  const {center,half,depth}=s.ford;
  const span=s.at(2700),cross=s.at(center);
  expect(Math.cos(span.ang-cross.ang)).toBeLessThan(-.99);
  expect(cross.x-span.x).toBeGreaterThan(140);
  expect(s.bridge.heightAt(2700)).toBe(14);
  expect(depth(2700)).toBe(0);
  for(let u=0;u<s.g.len;u+=2){
    if(u<1540||u>1724){
      expect(s.bridge.heightAt(u)).toBe(old.bridge.heightAt(u));
      expect(s.bridge.pitchAt(u)).toBe(old.bridge.pitchAt(u));
    }
  }
  expect(depth(center+s.g.len)).toBe(1);
  expect(s.bridge.heightAt(center)).toBeLessThan(s.ford.level);
  for(const sign of [-1,1])expect(s.bridge.heightAt(center+sign*40)).toBeGreaterThan(s.ford.level);
  function traverse(surface,speed){
    const c=A.Physics.spawn(surface,center-half);
    let car={...c,speed,longitudinalSpeed:speed,vx:speed*Math.cos(c.heading),vy:speed*Math.sin(c.heading)};
    for(let i=0;i<480&&car.s<center+half;i++){
      car=A.Physics.step(car,{throttle:speed?0:1,brake:0,steer:0},surface,game.parameters,1/120);
      expect(car.hitWall||car.offroad).toBe(false);
      expect(car.elevation).toBe(surface.bridge.heightAt(car.s));
    }
    expect(car.s).toBeGreaterThanOrEqual(center+half);
    return car;
  }
  for(const speed of [75,100,130]){
    const wet=traverse(s,speed),dry=traverse(old,speed);
    const difference=(dry.speed-wet.speed)*game.parameters.metersPerUnit*3.6;
    expect(difference).toBeGreaterThan(9);
    expect(difference).toBeLessThan(11);
    expect(depth(wet.s)).toBe(0);
  }
  expect(traverse(s,0).speed).toBeGreaterThan(0);
  const restart=A.Physics.spawn(s,1730),command={steer:0,throttle:1,brake:0};
  expect(A.Physics.step(restart,command,s,game.parameters,1/120))
    .toEqual(A.Physics.step(restart,command,old,game.parameters,1/120));
},120000);

it("Kanadas Karussell überhöht den Außenrand und erhält Brücke, Furt und alte Spielstände",()=>{
  const track=data.tracks.canada,game=A.RaceWeekend.create(track),s=game.surface;
  const legacy=A.RaceWeekend.create(track,{circuit:1,landscape:2});
  const old=A.RaceWeekend.restore(legacy.exportState()).surface;
  expect(old.bank).toBeUndefined();
  expect(s.g.pts.slice(0,622)).toEqual(old.g.pts.slice(0,622));
  expect(s.g.pts.slice(-223)).toEqual(old.g.pts.slice(-223));
  expect(s.ford.center).toBe(old.ford.center);
  expect(s.ford.depth(1632)).toBe(1);
  const {timber,carousel:[a,b,c,d]}=s.bank;
  for(const delta of [-100,0,100]){
    expect(s.at(timber+delta).x).toBeCloseTo(old.at(2700+delta).x,6);
    expect(s.at(timber+delta).y).toBeCloseTo(old.at(2700+delta).y,6);
    expect(s.bridge.heightAt(timber+delta)).toBeCloseTo(old.bridge.heightAt(2700+delta));
  }
  expect(s.bank.slope(a-1)).toBe(0);
  expect(s.bank.slope(d+1)).toBe(0);
  for(let u=a;u<timber;u+=4){
    const cars=[-12,0,12].map(lane=>{
      const car=s.bank.place({...A.Physics.spawn(s,u),...s.at(u,lane)});
      expect(s.boundary.blocksFootprint(A.VehicleContacts.footprint(car,game.parameters),u)).toBe(false);
      expect(Math.abs(car.pitch)).toBeLessThan(.25);
      return car;
    });
    if(u>b&&u<c){
      expect(cars[2].elevation-cars[0].elevation).toBeCloseTo(24*Math.tan(17*Math.PI/180),4);
      expect(s.bank.roll(cars[1])*180/Math.PI).toBeCloseTo(-17);
    }
  }
  expect(game.startQualifying()).toBe(true);
  game.pause(true);
  const save=game.exportState();
  expect(save.config.circuit).toBe(2);
  expect(A.RaceWeekend.restore(save).exportState()).toEqual(save);
},120000);
