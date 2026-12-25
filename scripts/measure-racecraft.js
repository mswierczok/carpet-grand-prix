// Development observer only. Commands flow through the native 30/120 Hz loop.
import {loadArcade} from "../tests/helpers/arcade.js";
import {expertGrid} from "./lib/expert-grid.js";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
const {api:A}=loadArcade({race:true,processRealm:true});
const [version,tracks,seeds,cases]=process.argv.slice(2),dir="dist/racecraft";
mkdirSync(dir,{recursive:true});
const split=s=>s.split(",");
const start={back:13,ten:10,mid:7,front:1,loss:7,ai:13,nohelp:13,nowake:13,solo:13,tape:13,noitems:13};
for(const track of split(tracks))for(const seed of split(seeds).map(Number))for(const test of split(cases)){
 const {options,key,model,run,lineup,team}=expertGrid(A,track,seed,test,version);
 const grid=Object.keys(lineup).filter(id=>id!==team);
 if(!start[test])throw Error(test);
 grid.splice(start[test]-1,0,team);
 const row={key,version,model,items:run.decisions,grid,points:{},passes:[],defenses:[],attacks:[],contacts:[],offroad:[],brakes:0,sideBrakes:0,traffic:0,earlyBrakes:0,threats:0,freeLine:0};
 const original=A.Opponents,contacts=A.VehicleContacts;
 let elapsed=0,pairs=new Set();
 A.VehicleContacts={...contacts,resolve(...args){
   const result=contacts.resolve(...args);
   for(const c of result.contacts)if(!pairs.has(c.key))row.contacts.push([elapsed,...c.pair.map(i=>grid[i])]);
   pairs=new Set(result.contacts.map(c=>c.key));return result;
 }};
 const memoryById=new Map();
 A.Opponents={...original,create(surface,...args){
   const ctrl=original.create(surface,...args);
   return {...ctrl,input(car,cars,m,...rest){
     const defending=m.defending,attacking=m.attacking,lane=m.lane,free=m.lane===0&&m.hold<=1/30;
     const cmd=ctrl.input(car,cars,m,...rest);
     if(!car.inRace)return cmd;
     memoryById.set(car.id,m);
     if(m.defending&&m.defending!==defending)row.defenses.push([elapsed,car.id,m.defending,lane===m.lane?"hold":"move"]);
     if(m.attacking&&m.attacking!==attacking)row.attacks.push([elapsed,car.id,m.attacking]);
     if(cars.some(v=>v!==car&&v.inRace&&v.speed>car.speed+2.5&&surface.gap(car.s,v.s)<-18.8&&surface.gap(car.s,v.s)>-52)){
       row.threats++;if(free)row.freeLine++;
     }
     const d=m.telemetry;
     if(d?.reason==="traffic"){
       row.traffic++;
       if(cmd.brake>.1){
         row.brakes++;if(elapsed<5-1e-8)row.earlyBrakes++;
         const other=cars.find(v=>Math.abs(surface.gap(car.s,v.s)-d.blockerGap)<.001);
         if(other&&d.blockerGap<10.8&&Math.abs(other.lane-car.lane)>6.5)row.sideBrakes++;
       }
     }
     return cmd;
   }};
 }};
 const w=A.RaceSession.create(A.TrackCatalog.get(track),{...options,gridOrder:grid,isolated:test==="solo"});
 const surface=w.surface;
 // First continuous turn with at least 0.18 rad change over a 30-unit chord.
 const bend=s=>Math.sin(surface.at(s+15).ang-surface.at(s-15).ang);
 let entry=0;while(entry<surface.g.len&&Math.abs(bend(entry))<.18)entry++;
 let exit=entry;while(exit<surface.g.len&&Math.sign(bend(entry))*bend(exit)>.08)exit++;
 if(exit>=surface.g.len)throw Error(track);
 row.gates=[entry,exit,surface.checkpoints[1].s];
 let s=w.snapshot();
 const ai=test==="ai",pilot=original.create(surface,ai?s.entries.find(e=>e.player).performance.parameters:w.parameters,
  {difficulty:"expert",drivingVersion:5,...(ai?{racecraft:Number(version),progression:options.progression,diagnostics:true}:{})});
 const memory=pilot.memory(12,-6);
 if(ai)memory.personality={id:lineup[team],seed:options.driving.seed,mode:"race",model:5};
 const last=new Map(),outside=new Set(),finish={},first={},times=[];
 const file=dir+"/"+key+".inputs",replay=test==="tape"&&version==="3";
 const tape=replay?JSON.parse(readFileSync(file)):[];
 function observe(cmd){
   const standings=s.race.standings,order=standings.map(e=>e.id),byId=new Map(s.entries.map(e=>[e.id,e]));
   const lead=standings[0].progress;
   for(const e of s.entries){
     if(e.finishTime!==null)continue;
     if(e.car.offroad&&!outside.has(e.id))row.offroad.push([elapsed,e.id]);
     if(e.car.offroad)outside.add(e.id);else outside.delete(e.id);
     for(const o of s.entries){
       if(o.id>=e.id||o.finishTime!==null)continue;
       const diff=e.progress-o.progress;
       if(Math.abs(diff)<10.8||Math.abs(diff)>surface.g.len/2)continue;
       const k=e.id+o.id,leader=diff>0?e.id:o.id;
       if(last.has(k)&&last.get(k)!==leader)row.passes.push([elapsed,leader,last.get(k)]);
       last.set(k,leader);
     }
   }
   function sample(id,i){
     const e=byId.get(id),m=memoryById.get(id),d=e.telemetry||m?.telemetry||(ai&&e.player?memory.telemetry:null);
     const at=surface.at(e.car.s),lane=(e.car.y-at.y)*Math.cos(at.ang)-(e.car.x-at.x)*Math.sin(at.ang);
     return {id,pos:i+1,gain:grid.indexOf(id)-i,s:e.progress,speed:e.car.speed,gap:i?standings[i-1].progress-e.progress:null,
       lane,target:elapsed===0?lane:d?.lane??memory.lane,brake:elapsed===0?0:d?.brake??cmd.brake,gas:elapsed===0?0:d?.throttle??cmd.throttle,
       action:elapsed===0?"grid":d?.tactic??"pilot",reason:elapsed===0?"green":d?.reason??"pilot",opponent:m?.attacking||m?.defending||null};
   }
   for(const [name,ready] of Object.entries({green:true,two:elapsed>=2-1e-8,five:elapsed>=5-1e-8,entry:lead>=entry,exit:lead>=exit,
     sector:lead>=row.gates[2],lap1:lead>=surface.g.len,lap2:lead>=2*surface.g.len})){
     if(!row.points[name]&&ready)row.points[name]={elapsed,cars:order.map(sample)};
   }
   order.forEach((id,i)=>{
     const e=byId.get(id);
     if(e.timing.completed&&!first[id])first[id]=elapsed;
     if(e.finishTime!==null&&!finish[id])finish[id]={...sample(id,i),time:e.finishTime};
   });
   if(s.race.phase==="finished")row.points.end={elapsed,cars:order.map(id=>finish[id])};
 }
 w.pause(false);s=w.snapshot();
 for(let f=0;f<7200&&s.race.phase!=="finished";f++){
   const cars=pilot.prepare(s.entries.map(e=>({...e.car,id:e.id,inRace:e.finishTime===null,slipstream:e.slipstream})));
   const me=cars.find(e=>e.id===team);
   const control=pilot.input(me,test==="solo"?[me]:cars,memory);
   const cmd=test==="loss"&&elapsed<1.2?{brake:1,throttle:0,steer:0}:replay&&elapsed<5-1e-8?tape[f]:control;
   if(test==="tape"&&!replay&&elapsed<5-1e-8)tape.push(cmd);
   const now=performance.now();w.advance(cmd,1/30);times.push(performance.now()-now);
   s=w.snapshot();elapsed=s.race.elapsed;
   if(s.race.phase!=="countdown")observe(cmd);
 }
 if(test==="tape"&&!replay)writeFileSync(file,JSON.stringify(tape));
 if(!row.points.end||s.race.laps!==3)throw Error(key);
 row.first=first;row.p95=times.sort((a,b)=>a-b)[Math.floor(times.length*.95)];
 row.laps=s.entries.map(e=>[e.id,e.timing.lastLap.seconds]);
 A.Opponents=original;A.VehicleContacts=contacts;
 writeFileSync(dir+"/"+version+"-"+key+".json.gz",gzipSync(JSON.stringify(row,(_,v)=>typeof v==="number"?+v.toFixed(5):v)));
 console.log(version,key,row.gates,row.brakes,row.sideBrakes,row.earlyBrakes,row.defenses.length,row.contacts.length,row.offroad.length);
}
