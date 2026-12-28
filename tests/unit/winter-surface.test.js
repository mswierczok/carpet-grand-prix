import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";

const {api:A,data}=loadArcade({race:true});
const track=data.tracks.russia;
it("pins snow handling through qualifying and preserves unmarked weekends",()=>{
  for(const landscape of [0,1,2]){
    const w=A.RaceWeekend.create(track,{landscape});
    expect(w.surface.snow).toBe(landscape||undefined);
    for(const qualifying of [false,true]){
      if(qualifying)expect(w.startQualifying()).toBe(true);
      w.pause(true);
      const state=w.exportState(),loaded=A.RaceWeekend.restore(state);
      expect(state.config.landscape).toBe(landscape||undefined);
      expect(loaded.surface.snow).toBe(landscape||undefined);
      expect(loaded.exportState()).toEqual(state);
      if(landscape){
        state.config.landscape=landscape===1?2:1;
        expect(()=>A.RaceWeekend.restore(state)).toThrow();
      }
    }
  }
},120000);

it("preserves corrections and produces bounded, reversible sideslip only at speed",()=>{
  const game=A.RaceWeekend.create(track,{landscape:1}),old=A.RaceWeekend.create(track,{landscape:0});
  function turn(w,steer,speed){
    const c=A.Physics.spawn(w.surface,1610);
    let car={...c,speed,longitudinalSpeed:speed,vx:speed*Math.cos(c.heading),vy:speed*Math.sin(c.heading)};
    for(let i=0;i<42;i++){
      const next=A.Physics.step(car,{steer,throttle:.3,brake:0},w.surface,w.parameters,1/120);
      car=w.surface.snowResponse?.(car,next,w.parameters) ?? next;
      expect(car.hitWall).toBe(false);
    }
    const slip=Math.atan2(car.vy*Math.cos(car.heading)-car.vx*Math.sin(car.heading),car.longitudinalSpeed);
    return {car,slip};
  }
  expect(turn(game,.12,95)).toEqual(turn(old,.12,95));
  expect(turn(game,.95,20)).toEqual(turn(old,.95,20));
  const strong=turn(game,.95,95);
  expect(strong.slip).toBeLessThan(-.06);
  expect(strong.slip).toBeGreaterThan(-.125);
  expect(turn(game,-.95,95).slip).toBeCloseTo(-strong.slip,5);
  expect(Math.abs(turn(game,.55,95).slip)).toBeLessThan(.035);
  expect(turn(old,.95,95).slip).toBeCloseTo(0,8);
  expect(strong.car.speed).toBeLessThanOrEqual(turn(old,.95,95).car.speed);
},120000);

it("V2 trennt Kurs und Gierwinkel, lenkt beidseitig gegen und hält die Gerade",()=>{
  const game=A.RaceWeekend.create(track);
  expect(game.surface.snow).toBe(4);
  function turn(steer,ice=false){
    const surface={...game.surface,roadRadius:ice?-1:1000};
    let car=A.Physics.spawn(surface,1610);
    Object.assign(car,{speed:95,longitudinalSpeed:95,vx:95*Math.cos(car.heading),vy:95*Math.sin(car.heading)});
    for(let i=0;i<42;i++)car=A.Physics.step(car,{steer,throttle:.3,brake:0},surface,game.parameters);
    const side=car.vx*Math.sin(car.heading)-car.vy*Math.cos(car.heading);
    return {side,angle:Math.atan2(side,car.longitudinalSpeed),wheel:car.snow.wheel};
  }
  expect(Math.abs(turn(.12).side)).toBeLessThan(.2);
  for(const sign of [-1,1]){
    const snow=turn(sign*.95);
    expect(sign*snow.side).toBeGreaterThan(12);
    expect(sign*snow.wheel).toBeLessThan(-.06);
    expect(sign*turn(sign*.95,true).angle).toBeGreaterThan(sign*snow.angle);
  }
},120000);
