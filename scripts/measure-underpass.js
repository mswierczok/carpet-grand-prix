// Fixed 30 Hz inputs, ordinary 120 Hz physics and live traffic, no pose edits.
import {loadArcade} from "../tests/helpers/arcade.js";
import {writeFileSync} from "node:fs";
const {api:A,data}=loadArcade({race:true,processRealm:true});
// Same player car and inputs apart from lane tracking. Isolate geometry
// from driver recovery decisions, traffic and team differences.
const w=A.RaceWeekend.create(data.tracks.japan,{difficulty:"expert",playerTeam:"t13"});
const road=w.surface,fork=road.fork,solo=[];
for(const speed of [65,85,100])for(const alt of [false,true]){
 let c=A.Physics.spawn(road,1930),hits=0;
 Object.assign(c,{speed,longitudinalSpeed:speed,vx:speed*Math.cos(c.heading),vy:speed*Math.sin(c.heading)});
 for(let tick=1;tick<=1500;tick++){
   const a=road.at(c.s+48);
   const target=fork.follow(c,{throttle:1,brake:0,steer:Math.sin(Math.atan2(a.y-c.y,a.x-c.x)-c.heading)*1.1},alt,[]);
   const next=A.Physics.step(c,{steer:target.steer,throttle:1,brake:0},road,w.parameters,1/120);
   c=fork.constrain(c,next,w.parameters);
   if(c.hitWall)hits++;
   if(c.s>2600){solo.push({speed,alt,hits,seconds:tick/120});break;}
 }
}
if(solo.length!==6)throw Error("Incomplete solo comparison");
console.table(solo);
const trials=[];
for(const alternate of [true,false]){
 const w=A.RaceWeekend.create(data.tracks.japan,{difficulty:"expert",playerTeam:"t13"});
 const s=w.surface,f=s.fork,bot=A.Opponents.create(s,w.parameters,{difficulty:"expert"});
 const memory=bot.memory(12,-6),runs=new Map();
 w.pause(false);
 for(let i=0;i<7500;i++){
   const snap=w.snapshot(),list=bot.prepare(snap.entries.map(e=>({...e.car,id:e.id,slipstream:e.slipstream})));
   const own=snap.entries.find(e=>e.player).car;
   for(const e of snap.entries){
     const u=f.station(e.car.s),key=e.id+"-"+e.timing.completed;
     if(e.timing.completed>=3||u<1930||u>2600)continue;
     if(!runs.has(key))runs.set(key,{id:e.id,player:e.player,lap:e.timing.completed+1,start:snap.race.elapsed,min:0,wall:0,traffic:0});
     const row=runs.get(key);
     row.min=Math.min(row.min,e.car.elevation);
     if(e.car.hitWall)row.wall++;
     if(e.car.hitCar)row.traffic++;
     row.seconds=+(snap.race.elapsed-row.start).toFixed(3);
   }
   if(snap.entries.every(e=>e.timing.completed>=3)){
     trials.push({alternate,elapsed:snap.race.elapsed,runs:[...runs.values()]});
     console.log(alternate,snap.race.elapsed,runs.size,[...runs.values()].filter(r=>r.player||r.min<-25).map(r=>[r.id,r.lap,r.seconds,r.wall,r.traffic]));
     break;
   }
   const input=bot.input(list.find(e=>e.id==="t13"),list,memory);
   w.advance(f.follow(own,input,alternate,list),1/30);
   if(i===7499)throw Error(JSON.stringify(snap.entries.map(e=>[e.id,e.timing.completed,e.car.s])));
 }
}
writeFileSync("docs/world-v4/underpass-v44.json",JSON.stringify({solo,trials},null,2)+"\n");
