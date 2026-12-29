import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";
const {api:A,data}=loadArcade({race:true});

it("Japan – beide Einfahrten und Ausfahrten tragen den ganzen Wagen auf Asphalt",()=>{
  const game=A.RaceWeekend.create(data.tracks.japan),s=game.surface,f=s.fork;
  expect(f.twin).toBe(true);
  expect(f.split).toBe(0);
  expect(A.RaceWeekend.restore(game.exportState()).surface.fork.twin).toBe(true);
  expect(f.halfAt(1400)).toBe(s.roadRadius);
  for(const mouth of [f.from,f.to]){
    expect(s.radiusAt(mouth)).toBeCloseTo(2*f.halfAt(mouth));
    for(const lane of [f.offset,-f.offset]){
      for(let d=0;d<=68;d+=4){
        const u=mouth+(mouth===f.from?-d:d);
        const car={...A.Physics.spawn(s,u),...s.at(u,lane)};
        expect(s.radiusAt(u)).toBeGreaterThan(Math.abs(lane)+game.parameters.halfWidth);
        expect(s.boundary.blocksFootprint(A.VehicleContacts.footprint(car,game.parameters),u)).toBe(false);
      }
    }
  }
  // Approach at constant heading with normal physics and no steering assist.
  for(const lane of [f.offset,-f.offset]){
    const p=s.at(f.from-10,lane);
    let c={...A.Physics.spawn(s,p.s),x:p.x,y:p.y,speed:90,longitudinalSpeed:90,
      vx:90*Math.cos(p.ang),vy:90*Math.sin(p.ang)};
    for(let i=0;i<30;i++){
      c=f.constrain(c,A.Physics.step(c,{steer:0,throttle:1,brake:0},s,game.parameters,1/120),game.parameters);
      expect(c.offroad||c.hitWall).toBe(false);
    }
    expect(c.s).toBeGreaterThan(f.from);
    expect(f.lower(c)).toBe(lane<0);
  }
  const old=A.RaceWeekend.create(data.tracks.japan,{landscape:4}).surface;
  expect(old.radiusAt(865)).toBeLessThan(-old.fork.offset);
  expect(s.radiusAt(865)).toBeGreaterThan(-old.fork.offset);
  expect(s.radiusAt(1500)).toBe(old.radiusAt(1500));
},120000);

it("Korea – getrennte Kreuzung, drei freie Linien und versioniertes Qualifying",()=>{
  const game=A.RaceWeekend.create(data.tracks.korea),s=game.surface;
  const [a,tip,b]=s.south;
  expect(s.radiusAt(tip)).toBeCloseTo(s.roadRadius+10);
  expect(s.radiusAt(a)).toBeCloseTo(s.roadRadius);
  expect(s.radiusAt(b)).toBeCloseTo(s.roadRadius);
  expect(new Set([0,1,2].map(i=>s.southLine(tip,i,0))).size).toBe(3);
  const [{center,under}]=s.bridge.specs;
  expect(s.bridge.heightAt(center)-s.bridge.heightAt(under)).toBe(24);
  expect(Math.hypot(s.at(center).x-s.at(under).x,s.at(center).y-s.at(under).y)).toBeLessThan(.001);
  for(const {car} of game.snapshot().entries)
    expect(s.boundary.blocksFootprint(A.VehicleContacts.footprint(car,game.parameters),car.s)).toBe(false);
  for(let u=tip-100;u<=tip+100;u+=5)for(const lane of [-14,0,14]){
    const car={...A.Physics.spawn(s,u),...s.at(u,lane)};
    expect(s.boundary.blocksFootprint(A.VehicleContacts.footprint(car,game.parameters),u)).toBe(false);
  }
  expect(game.startQualifying()).toBe(true);
  expect(A.RaceWeekend.restore(game.exportState()).surface.south).toEqual(s.south);
  const old=A.RaceWeekend.create(data.tracks.korea,{circuit:3});
  expect(A.RaceWeekend.restore(old.exportState()).surface.south).toBeUndefined();
},120000);
