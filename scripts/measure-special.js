// Reproducible, unedited 120 Hz campaign runs. Retain intermediate saves locally for visual checks.
import {loadArcade} from "../tests/helpers/arcade.js";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
const {api:A}=loadArcade({race:true,processRealm:true}), R=A.RogueliteRun;
const routes={
 A:["rocket","rocket-duration","rocket-duration"],
 B:["ripper","ripper","ripper"],
 C:["rocket","steel","ripper"],
 D:["steel","ripper","ripper"],
 E:["rocket","rocket-cooldown","rocket-cooldown"]
};
const v2=process.env.SPECIAL==="2";
if(v2)routes.A=["rocket","rocket","rocket"];
const dir=v2?"dist/special-v2":"dist/special";mkdirSync(dir,{recursive:true});
function drive(w,qualifying,ignite=true,observe=null){
 const pilot=A.Opponents.create(w.surface,w.parameters,{difficulty:"expert"}),memory=pilot.memory(12,-6);
 let fires=0,peak=0;
 for(let f=0;f<12000;f++){
   const s=w.snapshot();
   observe?.(s);
   if(qualifying?s.qualifyingResult:s.race.phase==="finished")return {peak,fires};
   const traffic=pilot.prepare((s.visibleEntries||s.entries).map(e=>({...e.car,id:e.id,slipstream:e.slipstream})));
   const car=traffic.find(e=>e.id==="t13"),cmd=pilot.input(car,traffic,memory);
   const item=s.visual.equipment;
   const rocket=ignite&&!!item?.gear.rocket&&!item.active&&!item.cool&&s.race.phase==="racing"&&cmd.throttle>.95&&car.speed>65&&Math.abs(cmd.steer)<.1;
   if(rocket)fires++;
   peak=Math.max(peak,car.speed);
   w.advance({...cmd,rocket},1/30);
 }
 throw Error("Zeitlimit");
}
for(const mode of process.argv.slice(2)){
 if(mode==="controls"){
   for(const name of ["A1","B2"]){
     const r=R.beginRace(A.RunStore.inspect(readFileSync(dir+"/"+name+".json","utf8")).active);
     const w=A.RunWeekend.create(r);
     function reload(){
       w.pause(true);
       const active=R.capture(r,w.exportState(),5000);
       const saved=A.RunStore.inspect(JSON.stringify({version:1,kind:"roguelite-save",active,archive:[]}));
       const copy=A.RunWeekend.create(saved.active);
       const get=x=>{const s=x.exportState().session;return (s.race||s).state.equipment;};
       if(JSON.stringify(get(copy))!==JSON.stringify(get(w)))throw Error("Zustand nach Reload verändert.");
       const restored=copy.snapshot();
       if(restored.visual.equipment.flash||restored.entries.some(e=>e.visual.impact))throw Error("Doppelter Trefferimpuls");
       if(name==="B2"&&!restored.entries.some(e=>e.visual.slow===get(w).targets[e.id]?.slow&&e.visual.slow>0))throw Error("Markierung fehlt");
       console.log(name,"Reload",get(copy));
       w.pause(false);
     }
     let checked=false;
     w.startQualifying();
     drive(w,true,true,s=>{
       if(!checked&&s.visual.equipment.active){checked=true;reload();}
     });
     if(w.snapshot().visual.equipment.cool||w.snapshot().visual.equipment.active)throw Error("Kein frischer Start");
     w.pause(false);
     const stats=drive(w,false,false,s=>{
       if(!checked&&s.visual.equipment.flash){checked=true;reload();}
     });
     if(!checked)throw Error("Kontrollpunkt fehlt");
     const s=w.exportState().session.state;
     console.log(name,"ohne Zündung",stats,s.entries.find(e=>e.id==="t13").finishTime,s.playerContacts);
   }
   continue;
 }
 if(mode==="expert"){
   for(const name of ["A","B","C","D","E"]){

     const r=A.RunStore.inspect(readFileSync(dir+"/"+name+"3.json","utf8")).active;
     r.campaign.options.difficulty="expert";
     const w=A.RunWeekend.create(R.beginRace(r));
     w.startQualifying();drive(w,true);w.pause(false);
     const stats=drive(w,false),s=w.exportState().session.state;
     const order=s.entries.sort((a,b)=>a.finishTime-b.finishTime),p=order.findIndex(e=>e.id==="t13");
     console.log("Expert",name,p+1,order[p].finishTime,stats.peak,stats.fires,s.playerContacts,s.equipment.hits);
   }
   continue;
 }
 let r=R.create({version:v2?6:5,id:"run-special-test-"+mode,seed:42,driverId:"d012",difficulty:"beginner"});
 r=R.chooseAbility(r,r.startOffers[0]);
 function save(label){
   const text=JSON.stringify({version:1,kind:"roguelite-save",active:r,archive:[]});
   r=A.RunStore.inspect(text).active;
   writeFileSync(dir+"/"+mode+label+".json",text);
 }
 for(let i=0;i<4;i++){
   save(i);
   r=R.beginRace(r);
   const w=A.RunWeekend.create(r);
   w.startQualifying();drive(w,true);
   w.pause(false);
   let impact;
   function observeHit(snapshot){
     if(!v2||mode!=="B")return;
     const victim=snapshot.entries.find(e=>e.visual.impact);
     if(!impact&&victim)impact={id:victim.id,elapsed:snapshot.race.elapsed};
     if(!impact)return;
     for(const [label,delay] of [["strike",.05],["slow",1],["clear",3.1]])if(!impact[label]&&snapshot.race.elapsed>=impact.elapsed+delay){
       writeFileSync(dir+"/"+mode+i+label+".json",JSON.stringify(snapshot));impact[label]=true;
     }
   }
   const stats=drive(w,false,true,observeHit),raw=w.exportState(),s=raw.session.state;
   const order=[...s.entries].sort((a,b)=>a.finishTime-b.finishTime),p=order.findIndex(e=>e.id==="t13");
   if(raw.config.laps!==3||!order.every(e=>e.finishTime))throw Error("Rennformat");
   r=R.capture(r,raw,1000+i);
   console.log(mode,raw.trackId,p+1,order[p].finishTime,stats.peak,stats.fires,s.playerContacts,s.equipment.hits,r.status);
   if(r.status!=="active")break;
   r=R.chooseWorkshop(r,"acceleration");
   r=R.enterEvent(r,["event-a","event-d","event-g"][i]);
   save("event"+i);
   r=R.completeEvent(r,routes[mode][i]);
 }
 save("end");
}
