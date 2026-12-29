import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";
const {api:A,data}=loadArcade({race:true});

it("Kanada erhält die Linie und Holzbrücke und versenkt nur den parallelen Rückweg",()=>{
  const track=data.tracks.canada,game=A.RaceWeekend.create(track),s=game.surface;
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
