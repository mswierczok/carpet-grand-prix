import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";

const {api:A,data}=loadArcade({race:true});
it.each([["bahrain",3],["korea",3]])("%s – Profil, Startfeld, Qualifikation und alte Wochenenden", (id,version)=>{
  const track=data.tracks[id], current=A.RaceWeekend.create(track,{circuit:version});
  const old=A.RaceWeekend.create(track,{circuit:version-1});
  const s=current.surface;
  expect(current.exportState().config.circuit).toBe(version);
  expect(s.g.len).toBeCloseTo(old.surface.g.len,6);
  expect(A.RaceWeekend.restore(old.exportState()).surface.terrain?.rows).toEqual(old.surface.terrain?.rows);
  if(id==="bahrain")expect(old.surface.bridge.heightAt(1450)).toBe(3.8);
  expect(current.snapshot().entries).toHaveLength(13);
  for(const {car} of current.snapshot().entries){
    expect(s.boundary.blocksFootprint(A.VehicleContacts.footprint(car,current.parameters),car.s)).toBe(false);
    expect(car.elevation).toBe(0);
  }
  function coast(at){
    const c=A.Physics.spawn(s,at);
    Object.assign(c,{speed:50,longitudinalSpeed:50,vx:50*Math.cos(c.heading),vy:50*Math.sin(c.heading)});
    return A.Physics.step(c,{steer:0,brake:0,throttle:0},s,current.parameters,1/120).speed;
  }
  for(const [a,b,c,d,h] of s.terrain.rows){
    expect(s.bridge.heightAt(b)).toBe(h);
    expect(s.bridge.heightAt(d)).toBe(0);
    expect(coast((a+b)/2)).toBeLessThan(coast(0));
    expect(coast((c+d)/2)).toBeGreaterThan(coast(0));
  }
  if(id==="korea"){
    expect(s.at(0).x).toBeCloseTo(162,0);
    expect(s.at(90).y).toBeLessThan(s.at(0).y);
    const [{center,under}]=s.bridge.specs;
    expect(s.bridge.heightAt(center)-s.bridge.heightAt(under)).toBe(24);
    expect(s.checkpoints.map(g=>g.s/s.g.len)).toEqual([0,.34,.62]);
    expect(Math.hypot(s.at(center).x-s.at(under).x,s.at(center).y-s.at(under).y)).toBeLessThan(.001);
  }
  expect(current.startQualifying()).toBe(true);
  const saved=current.exportState();
  expect(A.RaceWeekend.restore(saved).surface.terrain.rows).toEqual(s.terrain.rows);
},120000);

it.each(["canada","england","france","italy"])("%s – V4 relief follows the saved course and keeps old boards flat", id => {
  const track=data.tracks[id],game=A.RaceWeekend.create(track,id==="canada"?{circuit:1,landscape:2}:id==="france"?{circuit:2}:id==="italy"?{landscape:1}:{}),s=game.surface;
  const legacy=A.RaceWeekend.create(track,{landscape:0,...(id==="france"?{circuit:2}:{})}).exportState();
  expect(legacy.config.landscape).toBeUndefined();
  const old=A.RaceWeekend.restore(legacy);
  expect(old.surface.landscape).toBeUndefined();
  expect(old.exportState()).toEqual(legacy);
  expect(s.g.len).toBe(old.surface.g.len);
  expect(s.checkpoints).toEqual(old.surface.checkpoints);
  expect(game.exportState().config.landscape).toBe(id==="canada"?2:1);
  if(id==="france")expect(game.exportState().config.circuit).toBe(2);
  for(const [a,b,c,d,h] of s.terrain.rows){
    expect(s.bridge.heightAt(a)).toBeCloseTo(0);
    expect(s.bridge.heightAt(b)).toBeCloseTo(h);
    expect(s.bridge.heightAt(c)).toBeCloseTo(h);
    expect(s.bridge.heightAt(d)).toBeCloseTo(0);
    for(let i=a;i<d;i+=4){
      const car=A.Physics.spawn(s,i);
      expect(car.elevation).toBe(s.bridge.heightAt(i));
      expect(Math.abs(car.pitch)).toBeLessThan(.15);
      expect(s.boundary.blocksFootprint(A.VehicleContacts.footprint(car,game.parameters),i)).toBe(false);
    }
  }
  expect(game.startQualifying()).toBe(true);
  game.pause(true);
  const state=game.exportState();
  expect(A.RaceWeekend.restore(state).exportState()).toEqual(state);
  state.config.landscape=id==="canada"||id==="italy"?3:2;
  expect(()=>A.RaceWeekend.restore(state)).toThrow();
},120000);
