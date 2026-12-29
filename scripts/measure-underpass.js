// Fixed 30 Hz inputs, ordinary 120 Hz physics and live traffic, no pose edits.
import {loadArcade} from "../tests/helpers/arcade.js";
import {writeFileSync} from "node:fs";
const {api:A,data}=loadArcade({race:true,processRealm:true});
const west=process.argv.includes("--west");
const options={difficulty:"expert",playerTeam:"t13",landscape:process.argv.includes("--twin")?5:west?(process.argv.includes("--wide")?4:3):2};
const start=west?864:1930,end=west?2305:2600;
// Same player car and inputs apart from lane tracking. Isolate geometry
// from driver recovery decisions, traffic and team differences.
const w=A.RaceWeekend.create(data.tracks.japan,options);
const road=w.surface,fork=road.fork,solo=[];
for(const speed of [65,85,100])for(const alt of [false,true]){
 let slow=0,c=A.Physics.spawn(road,start),hits=0,min=0;
 const bot=west&&A.Opponents.create(road,w.parameters,{difficulty:"expert"});
 const memory=bot&&bot.memory(12,0);
 Object.assign(c,{speed,longitudinalSpeed:speed,vx:speed*Math.cos(c.heading),vy:speed*Math.sin(c.heading)});
 for(let tick=1;tick<=3600;tick++){
   const a=road.at(c.s+48);
   const list=bot&&bot.prepare([{...c,id:"t13"}]);
   const target=fork.follow(c,bot?bot.input(list[0],list,memory):{throttle:1,brake:0,steer:Math.sin(Math.atan2(a.y-c.y,a.x-c.x)-c.heading)*1.1},alt,[]);
   const next=A.Physics.step(c,west?target:{steer:target.steer,throttle:1,brake:0},road,w.parameters,1/120);
   c=fork.constrain(c,next,w.parameters);
   if(west)min=Math.min(min,c.elevation);
   if(c.offroad&&(c.s<=965||c.s>=2235))slow++;
   if(c.hitWall)hits++;
   if(c.s>end){solo.push({...(options.landscape===5?{slow}:{}),speed,alt,hits,...(west?{min}:{}),seconds:tick/120});break;}
 }
}
if(solo.length!==6||west&&solo.some(row=>row.alt!==(row.min===-31)))throw Error("Incomplete solo comparison");
console.table(solo);
const trials=[];
for(const alternate of [true,false]){
 const w=A.RaceWeekend.create(data.tracks.japan,options);
 const s=w.surface,f=s.fork,bot=A.Opponents.create(s,w.parameters,{difficulty:"expert"});
 const memory=bot.memory(12,-6),runs=new Map();
 w.pause(false);
 for(let i=0;i<7500;i++){
   const snap=w.snapshot(),list=bot.prepare(snap.entries.map(e=>({...e.car,id:e.id,slipstream:e.slipstream})));
   const own=snap.entries.find(e=>e.player).car;
   for(const e of snap.entries){
     const u=f.station(e.car.s),key=e.id+"-"+e.timing.completed;
     if(e.timing.completed>=3||u<start||u>end)continue;
     if(!runs.has(key))runs.set(key,{id:e.id,player:e.player,lap:e.timing.completed+1,start:snap.race.elapsed,min:0,wall:0,traffic:0});
     const row=runs.get(key);
     row.min=Math.min(row.min,e.car.elevation);
     if(options.landscape===5)row.slow=(row.slow||0)+Number(Boolean(e.car.offroad&&(u<=965||u>=2235)));
     if(e.car.hitWall)row.wall++;
     if(e.car.hitCar)row.traffic++;
     row.seconds=+(snap.race.elapsed-row.start).toFixed(3);
   }
   if(snap.entries.every(e=>e.timing.completed>=3)){
     if(runs.size!==39)throw Error("Missing passages");
     trials.push({alternate,elapsed:snap.race.elapsed,runs:[...runs.values()]});
     console.log(alternate,snap.race.elapsed,runs.size,[...runs.values()].filter(r=>r.player||r.min<-25).map(r=>[r.id,r.lap,r.seconds,r.wall,r.traffic]));
     break;
   }
   const input=bot.input(list.find(e=>e.id==="t13"),list,memory);
   w.advance(f.follow(own,input,alternate,list),1/30);
   if(i===7499)throw Error(JSON.stringify(snap.entries.map(e=>[e.id,e.timing.completed,e.car.s])));
 }
}
writeFileSync(options.landscape===5?"docs/world-v4/twin-loop.json":west&&options.landscape===4?"docs/world-v4/wide-loop.json":west?"docs/world-v4/west-loop.json":"docs/world-v4/underpass-v44.json",JSON.stringify({solo,trials},null,2)+"\n");
