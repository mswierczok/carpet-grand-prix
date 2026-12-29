import {loadArcade} from "../tests/helpers/arcade.js";
import {writeFileSync} from "node:fs";
const {api:A,data}=loadArcade({race:true,processRealm:true});
const results=[];
for(const circuit of [4,3]){
 const w=A.RaceWeekend.create(data.tracks.korea,{difficulty:"expert",playerTeam:"t13",circuit,performance:A.VehiclePerformance.current.campaign, driving:A.DriverPersonalities.create(A.CampaignConfig.lineup("t13","d012","korea"),4171,3),linePlan:A.AIDifficulty.campaignPlan("korea")});
 const s=w.surface,bot=A.Opponents.create(s,w.parameters,{difficulty:"expert"}),memory=bot.memory(12,-6);
 const runs=new Map();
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
     if(!s.south)continue;
     const d=s.gap(s.south[1],c.s);
     for(const [name,delta] of [["in",-100],["tip",0],["out",95]]){
       if(Math.abs(d-delta)>3||name in row)continue;
       const p=s.at(c.s);
       row[name]=+((c.y-p.y)*Math.cos(p.ang)-(c.x-p.x)*Math.sin(p.ang)).toFixed(2);
     }
   }
   if(snap.entries.every(e=>e.timing.completed>=3)){
     if(runs.size!==39)throw Error("Missing passages");
     results.push({circuit,elapsed:snap.race.elapsed,runs:[...runs.values()]});
     console.log(circuit,snap.race.elapsed,runs.size,[...runs.values()].filter(r=>r.player));
     break;
   }
   w.advance(bot.input(list.find(e=>e.id==="t13"),list,memory),1/30);
   if(tick===7499)throw Error(JSON.stringify(snap.entries.map(e=>[e.id,e.timing.completed,e.car.s])));
 }
}
writeFileSync("docs/world-v4/korea-lines.json",JSON.stringify(results,null,2)+"\n");
