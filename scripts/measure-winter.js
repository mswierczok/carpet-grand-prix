import {loadArcade} from "../tests/helpers/arcade.js";
import {writeFileSync} from "node:fs";
const {api:A,data}=loadArcade({race:true,processRealm:true});
const w=A.RaceWeekend.create(data.tracks.russia,{difficulty:"expert",playerTeam:"t13"});
const r=w.surface,p=w.parameters,m=r.snowDrive,stats={};
if(process.argv.includes("--camera")){
 await import("../src/rendering/camera3d.js");
 const rig=A.Camera3D.create({distance:28.7,height:16.1}),rows=[];
 let car=A.Physics.spawn(r,1070);
 Object.assign(car,{speed:95,longitudinalSpeed:95,vx:95*Math.cos(car.heading),vy:95*Math.sin(car.heading)});
 for(let tick=0;tick<150;tick++){
   const next=A.Physics.step(car,{steer:0,throttle:.3,brake:0},r,p,1/120);
   car=m.vertical(car,next,1/120);
   if(tick%4===3){
     const y=rig.update(car,r,1/30).position.y;
     rows.push({s:car.s,height:car.elevation,air:car.snow.air,y,delta:y-(rows.at(-1)?.y??y)});
   }
 }
 console.log(Math.max(...rows.map(a=>Math.abs(a.delta))),Math.max(...rows.map(a=>a.y)),rows.at(-1));
 writeFileSync("docs/world-v4/snow-camera.json",JSON.stringify(rows,null,2)+"\n");
 process.exit();
}
function metrics(c){
 const lateral=c.vy*Math.cos(c.heading)-c.vx*Math.sin(c.heading);
 return {speed:c.speed,drift:Math.atan2(-lateral,c.longitudinalSpeed)*180/Math.PI,lateral,
   yaw:c.snow.yaw*180/Math.PI,wheel:c.snow.wheel*180/Math.PI,height:c.elevation,air:c.snow.air};
}
const fixed=process.argv.includes('--constant');
function sample(speed,steer,ice=false){
 const a=A.Physics.spawn(r,1610),trail=[];
 let c={...a,speed,longitudinalSpeed:speed,vx:speed*Math.cos(a.heading),vy:speed*Math.sin(a.heading)};
 // Equal initial velocity and input on a uniform test strip.
 const track={...r,roadRadius:ice?-1:1000};
 if(fixed){
   // Test rig only. Remove walls and regulate magnitude, never orientation.
   Object.assign(track,{bridge:null,boundary:null,outerRadius:1e6});
 }
 for(let i=1;i<=145;i++){
   const input={steer:i<=48?steer:0,throttle:.3,brake:0};
   c=A.Physics.step(c,input,track,p,1/120);
   if(c.hitWall)break;
   if(fixed){
     const k=speed/c.speed;
     c.vx*=k;c.vy*=k;c.longitudinalSpeed*=k;c.speed=speed;
   }
   if([24,42,48,60,90,145].includes(i))trail.push({t:i/120,...metrics(c)});
 }
 return {speed,steer,ice,trail};
}
stats.tests=[sample(95,.12),sample(95,.55),sample(95,-.55),sample(95,.95),sample(95,-.95),sample(95,.95,true)];
console.table(stats.tests.map(t=>({input:t.steer,ice:t.ice,...t.trail[1]})));
if(fixed){
 writeFileSync("docs/world-v4/snow-constant.json",JSON.stringify(stats.tests,null,2)+"\n");
 process.exit();
}
stats.banks=m.banks.map(bank=>({bank,clearances:r.bridge.specs.map(b=>({
  over:Math.abs(r.gap(b.center,bank[0]))-b.plateau-b.ramp-bank[2]-2,
  under:Math.abs(r.gap(b.under,bank[0]))-r.outerRadius-bank[2]-2}))}));
if(process.argv.includes("--probe"))process.exit();
const bot=A.Opponents.create(r,p,{difficulty:"expert"}),memory=bot.memory(12,-6);
const flights=[],active=new Map(),angles=[];
let walls=0,peak=null;
w.pause(false);
for(let tick=0;tick<6500;tick++){
 const snap=w.snapshot(),list=bot.prepare(snap.entries.map(e=>({...e.car,id:e.id,slipstream:e.slipstream})));
 for(const {id,car:c,player,finishTime} of snap.entries){
   if(!c.snow||finishTime!==null)continue;
   if(c.hitWall)walls++;
   const row=metrics(c);
   if(!player&&c.speed>60&&Math.abs(c.steering)>.12&&!c.offroad&&!c.hitWall){
     angles.push(Math.abs(row.drift));
     if(!peak||Math.abs(row.drift)>Math.abs(peak.drift))peak={id,...row};
   }
   if(c.snow.air){
     if(!active.has(id))active.set(id,{id,player,tick,start:c.s,height:0});
     const jump=active.get(id);
     if(c.elevation>jump.height){jump.height=c.elevation;if(player)jump.pose=c;}
   }else if(active.has(id)){
     const jump=active.get(id);
     flights.push({...jump,seconds:(tick-jump.tick)/30,distance:c.s-jump.start,end:c.s,landing:row});
     active.delete(id);
   }
 }
 if(snap.entries.every(e=>e.timing.completed>=3)){
   Object.assign(stats,{finish:snap.entries.map(e=>[e.id,e.finishTime]),elapsed:snap.race.elapsed,
     walls,peak,p90:angles.sort((a,b)=>a-b)[Math.floor(.9*angles.length)],flights});
   break;
 }
 w.advance(bot.input(list.find(e=>e.id==="t13"),list,memory),1/30);
 if(tick===6499)throw Error(JSON.stringify(snap.entries.map(e=>[e.id,e.car.s,e.timing.completed])));
}
console.log(stats.elapsed,walls,peak,stats.p90,flights.length,flights.filter(f=>f.player).length);
writeFileSync("docs/world-v4/snow-drive.json",JSON.stringify(stats,(k,v)=>typeof v==="number"?+v.toFixed(5):v,2)+"\n");
