// Actual native fixed-step traces. Inputs only, no pose, timing or rank edits.
import {loadArcade} from './arcade.js';
const {api:A}=loadArcade({race:true,processRealm:true}),track=A.TrackCatalog.get('bahrain'),model={version:1,playerUpgrades:{acceleration:0,braking:0,grip:0},challenge:null};
const options={playerTeam:'t13',difficulty:'expert',performance:A.VehiclePerformance.current.campaign,driving:A.DriverPersonalities.create(A.CampaignConfig.lineup('t13','d035','bahrain'),4171),progression:{version:1,level:1},teamAbilities:model,catchup:true,slipstream:true,laps:1};
const result={restores:[],manual:[]};
for(const type of ['qualifying','race']){
 const w=A.RaceWeekend.create(track,options),driver=A.Opponents.create(w.surface,w.parameters,{difficulty:'expert'}),memory=driver.memory(12);
 if(type==='qualifying')w.startQualifying();else w.pause(false);let found=false;
 for(let tick=0;tick<45*30;tick++){
  const s=w.snapshot(),cars=driver.prepare((type==='qualifying'?s.entries.filter(e=>e.player):s.entries).map(e=>({...e.car,id:e.id,inRace:e.finishTime===null}))),input=driver.input(cars.find(c=>c.id==='t13'),cars,memory);w.advance(input,1/30);
  const state=w.exportState(),native=state.qualifying?state.session.race:state.session,active=native.state.entries.filter(e=>e.ability.activeUntil>native.state.elapsed&&e.ability.cooldownUntil>native.state.elapsed);
  if(active.length&&!!state.qualifying===(type==='qualifying')){
   w.pause(true);const before=w.exportState(),v=A.RaceWeekend.restore(before),timers=(x)=>JSON.stringify((x.qualifying?x.session.race:x.session).state.entries.map(e=>e.ability));
   const pauseEqual=timers(before)===timers(v.exportState());
   for(const session of [w,v]){session.pause(false);for(let n=0;n<60;n++)session.advance({throttle:1,brake:0,steer:.1},1/30);session.pause(true);}
   result.restores.push({type,activeTeams:active.map(e=>e.id),equal:JSON.stringify(w.exportState())===JSON.stringify(v.exportState()),pauseEqual});found=true;break;
  }
 }
 if(!found)throw Error('No actual active cooldown found: '+type);
}
for(const teamId of ['t01','t02','t04','t05','t09','t13']){
 const lineup=A.CampaignConfig.lineup(teamId,A.CampaignConfig.pools[teamId][0],'bahrain'),base={...options,playerTeam:teamId,isolated:true,catchup:false,slipstream:false,driving:A.DriverPersonalities.create(lineup,4171)};
 const pair=[null,model].map(teamAbilities=>A.RaceSession.create(track,{...base,teamAbilities}));
 for(const session of pair){session.pause(false);for(let n=0;n<400;n++)session.advance({throttle:1,brake:0,steer:n>290?.15:0},1/30);session.pause(true);}
 result.manual.push({teamId,equal:JSON.stringify(pair[0].snapshot().car)===JSON.stringify(pair[1].snapshot().car)&&JSON.stringify(pair[0].snapshot().timing)===JSON.stringify(pair[1].snapshot().timing)});
}
process.stdout.write(JSON.stringify(result));
