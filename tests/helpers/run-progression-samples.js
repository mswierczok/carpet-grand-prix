// Temporary-process native samples; ordinary controls only, never state edits.
import {loadArcade} from './arcade.js';
const {api:A}=loadArcade({race:true,processRealm:true}),track=A.TrackCatalog.get('bahrain'),lineup=A.CampaignConfig.lineup('t13','d035','bahrain'),
 options={playerTeam:'t13',difficulty:'expert',catchup:true,slipstream:true,performance:A.VehiclePerformance.current.campaign,driving:A.DriverPersonalities.create(lineup,4171),diagnostics:true},
 result={samples:[],manual:[],restores:[]};
for(const level of [0,1,2,3,4]){
 const config={...options,progression:level?{version:1,level}:null};
 for(const type of ['qualifying','race','isolated']){
  const weekend=A.RaceWeekend.create(track,{...config,...(type==='isolated'?{isolated:true}:{}),laps:1});
  // RaceWeekend deliberately normalizes isolated=false; use native RaceSession
  // for the independent manual trace, the same public technical-test API.
  const session=type==='isolated'?A.RaceSession.create(track,{...config,isolated:true,laps:1}):weekend;
  if(type==='qualifying')session.startQualifying();else session.pause(false);
  for(let i=0;i<210;i++)session.advance({throttle:1,brake:0,steer:i>175?.1:0},1/30);
  session.pause(true);const saved=session.exportState();A.POVCheckpoint[type==='isolated'?'race':'weekend'](saved,false);
  const restored=A[type==='isolated'?'RaceSession':'RaceWeekend'].restore(saved);
  for(const w of[session,restored]){w.pause(false);for(let i=0;i<60;i++)w.advance({throttle:1,brake:0,steer:.1},1/30);w.pause(true);}
  result.restores.push({level,type,equal:JSON.stringify(session.exportState())===JSON.stringify(restored.exportState())});
  if(type==='isolated')result.manual.push({level,car:session.snapshot().car,timing:session.snapshot().timing});
  else result.samples.push({level,type,state:saved});
 }
}
process.stdout.write(JSON.stringify(result));
