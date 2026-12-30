import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";
const {api:A,data}=loadArcade({race:true,processRealm:true});
const track=data.tracks.france;

it("Frankreich V3 – südliches Starterfeld, Boxengasse und Sektorfolge",()=>{
  const game=A.RaceWeekend.create(track),s=game.surface;
  expect(game.exportState().config).toMatchObject({circuit:3,laps:3,landscape:1});
  expect(s.at(0)).toMatchObject({x:648,y:690,ang:0});
  expect(s.checkpoints.map(p=>p.s/s.g.len)).toEqual([0,.36,.68]);
  const entries=game.snapshot().entries;
  expect(entries).toHaveLength(13);
  function clear(car){
    expect(s.boundary.blocksFootprint(A.VehicleContacts.footprint(car,game.parameters),car.s)).toBe(false);
  }
  for(const {car} of entries){
    expect(car.x).toBeGreaterThan(408);
    expect(car.x).toBeLessThan(648);
    expect(car.heading).toBeCloseTo(0);
    expect(A.PitLane.contains(s,car)).toBe(false);
    clear(car);
  }
  const pit=s.g.pit;
  let timing=A.Timing.create();
  for(const [i,p] of pit.entries()){
    const a=pit[i-1]||p,b=pit[i+1]||p;
    const heading=Math.atan2(b.y-a.y,b.x-a.x);
    clear({...p,s:s.project(p).s,heading});
    if(i)timing=A.Timing.step(timing,a,{...p,longitudinalSpeed:30},s,.1);
  }
  expect(A.PitLane.contains(s,pit[Math.floor(pit.length/2)])).toBe(true);
  expect(timing).toMatchObject({started:true,nextGate:1,completed:0});
  expect(s.checkpoints[1].s).toBeGreaterThan(s.fork.to);
});

it("Frankreich V3 – gleicher Fortschritt auf beiden Straßen und freie Übergänge",()=>{
  const s=A.FranceRoad.create(A.Surface.create(data.franceV3),data.franceV3.pov),f=s.fork;
  expect(f.scale).toBeLessThan(1);
  expect(f.height(f.from)-f.height(f.to)).toBeGreaterThan(35);
  expect(f.at(f.enter).x).toBeGreaterThan(s.at(f.enter).x);
  for(let u=f.from+1;u<f.to;u+=2){
    expect(f.height(u)).toBeLessThanOrEqual(f.height(u-1));
    expect(f.project(f.at(u),u).s).toBeCloseTo(u);
    expect(f.lower(f.at(u))).toBe(true);
    expect(f.lower(s.at(u))).toBe(false);
  }
  for(const [u,exit] of [[f.from,false],[f.to,true]]){
    const p=f.at(u),q=s.at(u,f.offset);
    expect(Math.hypot(p.x-q.x,p.y-q.y)).toBeLessThan(.5);
    const start=exit?f.at(u-2):s.at(u-2,f.offset);
    const params=A.Physics.parameters;
    let car={...A.Physics.spawn(s,u-2),...start,heading:start.ang,speed:60,
      longitudinalSpeed:60,vx:60*Math.cos(start.ang),vy:60*Math.sin(start.ang)};
    for(let i=0;i<10;i++){
      const next=A.Physics.step(car,{throttle:0,brake:0,steer:0},s,params,1/120);
      car=f.constrain(car,next,params);
      expect(car.offroad||car.hitWall).toBe(false);
    }
    expect(f.lower(car)).toBe(!exit);
  }
});

it("Frankreich V3 – fliegende Runde, beide KI-Wege und identischer Neustand im Gewölbe",()=>{
  let game=A.RaceWeekend.create(track,{playerTeam:"t13",difficulty:"expert"});
  const s=game.surface,f=s.fork;
  expect(game.startQualifying()).toBe(true);
  const bot=A.Opponents.create(s,game.parameters,{difficulty:"expert"}),memory=bot.memory(1);
  const seen=new Set();
  let resumed=false;
  for(let i=0;i<30*90;i++){
    const snap=game.snapshot();
    if(snap.qualifyingResult)break;
    const player=snap.entries.find(e=>e.player).car;
    for(const {car,player:manual} of snap.entries){
      if(!manual&&car.s>f.enter&&car.s<f.leave)seen.add(f.lower(car));
    }
    if(!resumed&&player.s>f.enter+45){
      expect(f.lower(player)).toBe(true);
      game.pause(true);
      const saved=game.exportState();
      game=A.RaceWeekend.restore(JSON.parse(JSON.stringify(saved)));
      expect(game.exportState()).toEqual(saved);
      game.pause(false);
      resumed=true;
    }
    const field=bot.prepare([{...player,id:"t13"}]);
    const input=bot.input(field[0],field,memory);
    game.advance(f.follow(player,input,true,[],1),1/30);
  }
  expect(resumed).toBe(true);
  expect(seen).toEqual(new Set([true,false]));
  const q=game.snapshot().qualifyingResult;
  expect(q).toHaveLength(13);
  expect(q.every(e=>e.laps.length===1&&e.bestLap>0)).toBe(true);
  const dto=game.exportState();
  expect(dto.session.config.gridOrder).toEqual(q.map(e=>e.id));
  dto.config.circuit=dto.session.config.circuit=2;
  expect(()=>A.RaceWeekend.restore(dto)).toThrow();
},180000);
