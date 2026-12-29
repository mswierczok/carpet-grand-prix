import {loadArcade} from "../tests/helpers/arcade.js";
import {writeFileSync} from "node:fs";
const {api:A,data}=loadArcade({race:true,processRealm:true});
const results=[],carousel=process.argv.includes("--carousel");
for(const version of [1,2]){
 const landscape=carousel?2:version,circuit=carousel?version:1;
 const w=A.RaceWeekend.create(data.tracks.canada,{difficulty:"expert",playerTeam:"t13",landscape,circuit,performance:A.VehiclePerformance.current.campaign, driving:A.DriverPersonalities.create(A.CampaignConfig.lineup("t13","d012","canada"),4171,3),linePlan:A.AIDifficulty.campaignPlan("canada")});
 const s=w.surface,bot=A.Opponents.create(s,w.parameters,{difficulty:"expert"}),memory=bot.memory(12,-6);
 const runs=new Map(),coast=[];
 for(const throttle of [0,1])for(const speed of [75,100,130]){
   let c=A.Physics.spawn(s,1612);
   Object.assign(c,{speed,longitudinalSpeed:speed,vx:speed*Math.cos(c.heading),vy:speed*Math.sin(c.heading)});
   for(let i=0;i<200&&c.s<1652;i++)c=A.Physics.step(c,{throttle,steer:0,brake:0},s,w.parameters,1/120);
   if(c.s<1652||c.hitWall)throw Error("Furt blockiert");
   coast.push({throttle,speed,kmh:c.speed*w.parameters.metersPerUnit*3.6});
 }
 console.log(coast);
 w.pause(false);
 for(let tick=0;tick<7500;tick++){
   const snap=w.snapshot(),list=bot.prepare(snap.entries.map(e=>({...e.car,id:e.id,slipstream:e.slipstream})));
   for(const e of snap.entries){
     if(e.timing.completed>=3)continue;
     const key=e.id+"-"+e.timing.completed;
     if(!runs.has(key))runs.set(key,{id:e.id,player:e.player,lap:e.timing.completed+1,wall:0,traffic:0});
     const row=runs.get(key),c=e.car;
     if(c.hitWall)row.wall++;
     if(c.hitCar)row.traffic++;
     if(s.bank&&s.bank.slope(c.s)>.29){
       row.banked=(row.banked||0)+1;
       row.roll=Math.max(row.roll||0,Math.abs(e.visual.roll)*180/Math.PI);
       if(c.offroad||c.hitWall)row.bankEdge=(row.bankEdge||0)+1;
     }
     const d=s.gap(1632,c.s);
     if(Math.abs(d)<21){
       row.minimum=Math.min(row.minimum??Infinity,+(c.speed*3.6*w.parameters.metersPerUnit).toFixed(2));
       row.wet=(row.wet||0)+1;
       if(c.hitWall||c.offroad)row.edge=(row.edge||0)+1;
     }
     for(const [name,delta] of [["in",-20],["out",20],["bridge",(s.bank?.timber??2700)-1632]]){
       if(Math.abs(d-delta)>3||name in row)continue;
       row[name]=+(c.speed*3.6*w.parameters.metersPerUnit).toFixed(2);
     }
   }
   if(snap.entries.every(e=>e.timing.completed>=3)){
     if(runs.size!==39)throw Error("Missing passages");
     results.push({...(carousel?{circuit}:{}),landscape,coast,elapsed:snap.race.elapsed,runs:[...runs.values()]});
     console.log(landscape,snap.race.elapsed,runs.size,[...runs.values()].filter(r=>r.player));
     break;
   }
   w.advance(bot.input(list.find(e=>e.id==="t13"),list,memory),1/30);
   if(tick===7499)throw Error(JSON.stringify(snap.entries.map(e=>[e.id,e.timing.completed,e.car.s])));
 }
}
writeFileSync(carousel?"docs/world-v4/canada-carousel.json":"docs/world-v4/canada-ford.json",JSON.stringify(results,null,2)+"\n");
