// Fixed 30 Hz controls. Native 120 Hz physics and timing, no pose or result edits.
import {loadArcade} from "../tests/helpers/arcade.js";
import {racingDiagnostics} from "./lib/racing-diagnostics.js";
import {mkdirSync,writeFileSync,readFileSync} from "node:fs";
const {api:A}=loadArcade({race:true,processRealm:true});
const [version="1",tracks="bahrain,canada,korea,france,england,russia,italy,japan",seeds="42,4171",cases="grid"]=process.argv.slice(2);
const dir="dist/expert";mkdirSync(dir,{recursive:true});
const paths={bahrain:"",canada:"a",korea:"b",france:"ac",england:"ad",russia:"be",italy:"acf",japan:"beg"};
const mean=a=>a.reduce((n,x)=>n+x,0)/a.length;
for(const track of tracks.split(","))for(const seed of seeds.split(",").map(Number))for(const test of cases.split(",")){
 const key=track+"-"+seed+"-"+test,level=A.RunMap.get(track).level,team="t13",driver="d012";
 const run=A.RogueliteRun.create({id:"run-expert-compare",seed,driverId:driver,difficulty:"expert"});
 const startAbility=run.startOffers[0];
 if(test!=="bare"&&test!=="noitems")for(const letter of paths[track]){
   const nodeId="event-"+letter;
   run.decisions.push({nodeId,choiceId:run.eventContents[nodeId].offers[0].id});
 }
 const build=A.RunRewards.replay(run);
 const model={version:3,startAbility,challenge:null,itemUpgrades:A.RunRewards.totals(build,track),
   playerUpgrades:{...A.TeamAbilities.emptyUpgrades(),acceleration:test==="bare"?0:.0075*(level-1)}};
 const lineup=A.CampaignConfig.lineup(team,driver,track);
 const driving={...A.DriverPersonalities.create(lineup,A.DriverPersonalities.hash(seed+":"+track)),...(version==="2"?{racecraft:2}:{})};
 const options={playerTeam:team,difficulty:"expert",performance:A.VehiclePerformance.current.campaign,driving,
  progression:{version:1,level},teamAbilities:model,diagnostics:true,catchup:test!=="nohelp"&&test!=="replay",slipstream:test!=="nowake"&&test!=="replay"};
 const defenses=[],attacks=[],original=A.Opponents;
 // Observe committed targets without changing a single control input.
 if(test==="duel")A.Opponents={...original,create(...args){
   const controller=original.create(...args);
   return {...controller,input(car,traffic,memory,...rest){
     const defending=memory.defending,attacking=memory.attacking;
     const command=controller.input(car,traffic,memory,...rest);
     if(memory.defending===team&&defending!==team)defenses.push([car.id,car.s]);
     if(memory.attacking===team&&attacking!==team)attacks.push([car.id,car.s]);
     return command;
   }};
 }};
 const preset={front:1,mid:7,back:13,loss:7,replay:13,duel:6,solo:7}[test];
 const gridOrder=Object.keys(lineup).filter(id=>id!==team);gridOrder.splice(preset-1,0,team);
 const t=A.TrackCatalog.get(track);
 const w=preset?A.RaceSession.create(t,{...options,gridOrder,isolated:test==="solo"}):A.RaceWeekend.create(t,options);
 const pilot=()=>{const c=A.Opponents.create(w.surface,w.parameters,{difficulty:"expert",drivingVersion:5}),m=c.memory(12,-6);
  return s=>{const cars=c.prepare((s.visibleEntries||s.entries).map(e=>({...e.car,id:e.id})));return c.input(cars.find(e=>e.id===team),cars,m);};};
 let s=w.snapshot(),q=[];
 if(!preset){
  w.startQualifying();const input=pilot();s=w.snapshot();
  for(let f=0;!s.qualifyingResult&&f<30*200;f++){w.advance(input(s),1/30);s=w.snapshot();}
  q=s.qualifyingResult.map(e=>[e.id,e.bestLap]);
 }
 const obs=racingDiagnostics(A,w.surface),contacts=A.VehicleContacts;
 let pairs=new Set(),hits=0;
 A.VehicleContacts={...contacts,resolve(...args){const result=contacts.resolve(...args);for(const c of result.contacts)if(!pairs.has(c.key))hits++;pairs=new Set(result.contacts.map(c=>c.key));return result;}};
 const tapePath=dir+"/"+key+".inputs",paired=test==="replay";
 const tape=paired&&version==="2"?JSON.parse(readFileSync(tapePath)):[];
 const input=pilot(),sectors={},orders=[],counts={},samples={},defenders=new Set(),last={},brakes={};
 let early,frames=0;
 w.pause(false);s=w.snapshot();
 for(let f=0;f<30*240&&s.race.phase!=="finished";f++){
  const cmd=paired&&version==="2"?tape[f]||{brake:1,steer:0,throttle:0}:(test==="loss"&&s.race.elapsed<1.2 || paired&&s.race.elapsed<(track==="korea"?12:5))?{brake:1,steer:0,throttle:0}:input(s);
  if(paired&&version==="1")tape.push(cmd);
  w.advance(cmd,1/30);s=w.snapshot();obs.observe(s);
  if(!early&&s.race.elapsed>=5)early=s.race.standings.map(e=>e.id);
  if(s.race.standings[0].progress>=(orders.length+1)*w.surface.g.len)orders.push(s.race.standings.map(e=>e.id));
  const human=s.entries.find(e=>e.player);
  for(const e of s.entries){
   const times=sectors[e.id]??=[];
   if(e.progress>=times.length*w.surface.g.len/3&&times.length<10)times.push(s.race.elapsed);
   if(e.player||e.finishTime!==null||!e.telemetry)continue;
   const d=e.telemetry;
   frames++;counts[d.reason]=(counts[d.reason]||0)+1;
   if(d.tactic==="defend"&&e.progress>human.progress&&e.progress-human.progress<60&&!human.finishTime)defenders.add(e.id);
   if(d.brake>.1&&!last[e.id])(brakes[e.id]??=[]).push(Math.round(e.car.s));
   last[e.id]=d.brake>.1;
   if(f%6===0){
    const ang=n=>w.surface.at(e.car.s+n).ang;
    const turn=n=>Math.abs(Math.sin(ang(n+14)-ang(n)))>.105;
    const zone=turn(-7)?"corner":turn(15)?"entry":turn(-25)?"exit":"straight";
    const a=samples[zone]??=[0,0,0,0,0];
    a[0]++;a[1]+=e.car.speed;a[2]+=d.brake;a[3]+=d.throttle;a[4]+=d.pathError;
   }
  }
 }
 if(paired&&version==="1")writeFileSync(tapePath,JSON.stringify(tape));
 A.VehicleContacts=contacts;A.Opponents=original;
 if(s.race.phase!=="finished"||s.race.laps!==3)throw Error(key+" unfinished");
 const end=s.race.standings,order=end.map(e=>e.id),r=obs.result(),ai=Object.entries(r.drivers).filter(([id])=>id!==team).map(([,v])=>v);
 const row={key,version,model,items:run.decisions,qualifying:q,grid:preset||q.findIndex(x=>x[0]===team)+1,early,orders,order,times:end.map(e=>e.finishTime),
  gap5:end[4].finishTime-end[0].finishTime,gap13:end[12].finishTime-end[0].finishTime,hits,defenders:[...defenders],passes:r.passes,
  ...(test==="duel"?{defenses,attacks}:{}),sectors,drivers:r.drivers,frames,counts,samples,brakes};
 writeFileSync(dir+"/"+version+"-"+key+".json",JSON.stringify(row,(_,v)=>typeof v==="number"?+v.toFixed(5):v));
 console.log(key,row.grid,early.indexOf(team)+1,order.indexOf(team)+1,mean(ai.map(d=>d.laps[1])),hits,counts);
}
