// Native fixed-step comparisons. No rank, pose, velocity or timing assignment.
// Optional component ablations affect only this process's configuration provider;
// they are explicitly labelled research controls, never exported game saves.
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {loadArcade} from '../tests/helpers/arcade.js';
import {racingDiagnostics} from './lib/racing-diagnostics.js';
import {vehicleBench} from './lib/vehicle-balance-bench.js';
const arg=(k,f)=>process.argv.find(v=>v.startsWith(k+'='))?.slice(k.length+1)??f;
const root=arg('--root',process.cwd()),tracks=arg('--tracks','bahrain,korea,england,italy').split(','),
 levels=arg('--levels','1,2,3,4').split(',').map(Number),seeds=arg('--seeds','4171,9011').split(',').map(Number),
 conditions=arg('--conditions','campaign').split(','),difficulty=arg('--difficulty','expert'),component=arg('--component','both'),
 output=arg('--output','dist/team-abilities/measurements.json'),abilityMode=arg('--abilities','on');
if(levels.some(l=>!Number.isInteger(l)||l<0||l>4)||!['both','skill','technical'].includes(component)||conditions.some(c=>!['campaign','natural'].includes(c)))throw Error('Invalid measurement options');
const {api:A,data}=loadArcade({race:true,processRealm:true,sourceRoot:pathToFileURL(root+'/')}),model={version:2,context:'campaign'};
if(levels.some(l=>l>0)&&!A.RunProgression)throw Error('Progression model unavailable in this source');
if(component!=='both'){
 const original=A.RunProgression,identity=original.get({version:1,level:1}).development;
 A.RunProgression={...original,
  get:value=>component==='skill'?{...original.get(value),development:identity}:original.get(value),
  planner:(p,value)=>component==='technical'?p:original.planner(p,value),
  decision:(p,value,mode)=>component==='technical'?p:original.decision(p,value,mode),
 };
}
if(!['on','off'].includes(abilityMode)||(abilityMode==='on'&&!A.TeamAbilities))throw Error('Unsupported ability measurement model');
const files=['data/team-abilities','championship/team-ability-strategy','racing/team-ability-racing','racing/run-progression','racing/vehicle-performance','racing/physics','racing/ai-difficulty','racing/opponent-line','racing/opponents','racing/driver-personalities','racing/obstacle-avoidance','data/driver-attributes','data/campaign-config','racing/race-session','racing/race-weekend','racing/qualifying-session','racing/vehicle-contacts','racing/catchup','racing/slipstream','persistence/pov-checkpoint'];
const hashes=Object.fromEntries(files.filter(f=>existsSync(root+'/src/'+f+'.js')).map(f=>[f,createHash('sha256').update(readFileSync(root+'/src/'+f+'.js')).digest('hex')]));
const profiles=Object.fromEntries(levels.map(l=>[l,data.roster.teams.map(t=>{
 const base=A.VehiclePerformance.get(t.id,model),profile=l>0&&t.id!=='t13'?A.VehiclePerformance.develop(base,A.RunProgression.get({version:1,level:l}).development):base;
 return{teamId:t.id,strength:base.strength,focus:base.focus,parameters:profile.parameters,bench:vehicleBench(A,profile.parameters)};
})]));
const report={schemaVersion:1,baseCommit:'949b4f4a976972682e30ce37400305185bc3137d',abilityMode,difficulty,component,hashes,profiles,
 protocol:'Native 120Hz physics / 30Hz commands. Default lap counts, real isolated one-lap qualifying and real 13-car traffic. Redwood D. Kluszic is an unchanged V5 AI-input reference, not a human drive. Fixed seeds, actual identities. Thirty-metre proximity; body-clearance passes exclude lapping. Component controls are process-only ablations, not gameplay variants.',weekends:[]};
if(process.argv.includes('--resume')){const prior=JSON.parse(readFileSync(output));if(JSON.stringify(prior.hashes)!==JSON.stringify(hashes)||prior.component!==component||prior.difficulty!==difficulty||prior.abilityMode!==abilityMode)throw Error('Measurement source differs');report.weekends=prior.weekends;}
mkdirSync(dirname(output),{recursive:true});const save=()=>writeFileSync(output,JSON.stringify(report)+'\n');
const median=v=>{const s=v.filter(Number.isFinite).sort((a,b)=>a-b);return s.length?s[Math.floor(s.length/2)]:null;};
for(const trackId of tracks)for(const level of levels)for(const seed of seeds)for(const condition of conditions){
 if(level>0&&A.RunMap.get(trackId).level!==level)continue;
 if(report.weekends.some(r=>r.trackId===trackId&&r.level===level&&r.seed===seed&&r.condition===condition))continue;
 const track=A.TrackCatalog.get(trackId),lineup=A.CampaignConfig.lineup('t13','d035',trackId),driving={...A.DriverPersonalities.create(lineup,seed),version:5},progression=level?{version:1,level}:null,
  weekend=A.RaceWeekend.create(track,{playerTeam:'t13',difficulty,performance:model,driving,progression,diagnostics:true,slipstream:true,catchup:condition==='campaign',teamAbilities:abilityMode==='on'?{version:1,playerUpgrades:{acceleration:0,braking:0,grip:0},challenge:null}:null});
 function pilot(mode){const controller=A.Opponents.create(weekend.surface,weekend.parameters,{difficulty,drivingVersion:5,diagnostics:true}),memory=controller.memory(12);memory.personality={id:'d035',seed,mode,model:5};return{memory,input(s){const cars=controller.prepare((mode==='qualifying'?s.entries.filter(e=>e.player):s.entries).map(e=>({...e.car,id:e.id,inRace:e.finishTime===null,slipstream:e.slipstream,catchup:e.catchup})));return controller.input(cars.find(e=>e.id==='t13'),cars,memory);}};}
 weekend.startQualifying();let player=pilot('qualifying'),s=weekend.snapshot();
 for(let frame=0;frame<210*30&&!s.qualifyingResult;frame++){weekend.advance(player.input(s),1/30);s=weekend.snapshot();}
 if(!s.qualifyingResult)throw Error('Qualifying unfinished: '+trackId+':'+level);
 const qualifying=s.qualifyingResult.map(e=>({id:e.id,driverId:lineup[e.id],position:e.position,bestLap:e.bestLap})),observer=racingDiagnostics(A,weekend.surface),contacts=[],milestones={},support={frames:0,wakeFrames:0,help:0,maxHelp:0};
 const original=A.VehicleContacts;let pairs=new Set();
 A.VehicleContacts={...original,resolve(...args){const resolved=original.resolve(...args),next=new Set(resolved.contacts.map(c=>c.key));for(const c of resolved.contacts)if(!pairs.has(c.key))contacts.push({time:weekend.snapshot().race.elapsed,pair:c.pair.map(i=>qualifying[i].id),...(c.ability?{ability:'red-wall'}:{})});pairs=next;return resolved;}};
 weekend.pause(false);player=pilot('race');s=weekend.snapshot();
 for(let frame=0;frame<800*30;frame++){
  weekend.advance(player.input(s),1/30);s=weekend.snapshot();s.entries.find(e=>e.player).telemetry=player.memory.telemetry;observer.observe(s);
  for(const e of s.entries)if(!e.player&&e.finishTime===null){support.frames++;support.wakeFrames+=Number(e.slipstream?.strength>.05);support.help+=e.catchup?.pace||0;support.maxHelp=Math.max(support.maxHelp,e.catchup?.pace||0);}
  for(const [name,at]of[['lap1',1],['lap3',3],['lastThird',s.race.laps*2/3]])if(s.race.standings[0].progress>=at*weekend.surface.g.len&&!milestones[name])milestones[name]={time:s.race.elapsed,order:s.race.standings};
  if(s.race.phase==='finished')break;
 }
 A.VehicleContacts=original;if(s.race.phase!=='finished')throw Error('Race unfinished: '+trackId+':'+level);
 A.POVCheckpoint.weekend(weekend.exportState(),false);
 const observed=observer.result(),finish=s.race.standings,ai=finish.filter(e=>e.id!=='t13');
 report.weekends.push({trackId,level,seed,condition,lineup,laps:s.race.laps,qualifying,order:finish.map(e=>({...e,driverId:lineup[e.id]})),
  abilityStates:weekend.exportState().session.state.entries.map(e=>({id:e.id,state:e.ability||null})),contacts,passes:observed.passes,positionChanges:observed.changes.length,drivers:observed.drivers,support,milestones,
  neighborMedianSeconds:median(observed.samples.flatMap(s=>s.neighbors.map(n=>n.seconds))),
  gapP1P5:finish[4].finishTime-finish[0].finishTime,gapP1P13:finish[12].finishTime-finish[0].finishTime,
  aiSpan:ai.at(-1).finishTime-ai[0].finishTime,aiP1P5:ai[4].finishTime-ai[0].finishTime,
  latePasses:observed.passes.filter(p=>p.time>=finish[0].finishTime/2).length,
 });save();console.log('completed',trackId,'level',level,'seed',seed,condition,'winner',finish[0].finishTime.toFixed(3),'AI span',(ai.at(-1).finishTime-ai[0].finishTime).toFixed(3));
}
