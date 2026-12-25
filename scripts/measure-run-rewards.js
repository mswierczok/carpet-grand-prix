// Fixed input policy, no changes to vehicle state, classification or timing.
import {loadArcade} from "../tests/helpers/arcade.js";
import {driveNative} from "../tests/helpers/run-fixtures.js";
import {futureTeamRun} from "../tests/helpers/team-abilities.js";
import {mkdirSync,writeFileSync} from "node:fs";
const {api:A}=loadArcade({race:true,processRealm:true}), R=A.RogueliteRun;
const mode=process.argv[2]||"campaign", seed=42, results=[];
if(!["bare","items","campaign","oracle"].includes(mode)) throw Error("Modus: bare, items, campaign oder oracle");
const starts=process.argv.includes("--starts");
if(starts&&mode!=="campaign")throw Error("--starts benötigt campaign");
if(starts)mkdirSync("dist",{recursive:true});
const eventIds=["event-a","event-d","event-g"], picks=["injection","lea","tune"];
function measure(w,team){
  w.startQualifying();
  if(mode==="oracle")for(let i=0;i<90;i++)w.advance({throttle:0,brake:1,steer:0},1/30);
  const grid=driveNative(A,w,s=>!!s.qualifyingResult);
  w.pause(false);
  const end=driveNative(A,w,s=>{
    if(s.teamAbilityHint?.startsWith("Verteidigt")) defense.add(s.teamAbilityHint);
    return s.race.phase==="finished";
  });
  const state=w.exportState(), entries=state.session.state.entries;
  if(end.race.laps!==3||entries.some(e=>!e.finishTime))throw Error("Ungültiges Rennen");
  const order=entries.slice().sort((a,b)=>a.finishTime-b.finishTime);
  const row={track:state.trackId,level:state.config.progression.level,team,laps:end.race.laps,
    qualifying:grid.qualifyingResult.find(e=>e.id===team).bestLap,
    position:order.findIndex(e=>e.id===team)+1,time:order.find(e=>e.id===team).finishTime,
    winner:order[0].finishTime,ability:state.config.teamAbilities,
    activations:Object.fromEntries(entries.map(e=>[e.id,e.ability.activations]))};
  results.push(row); console.log(row.track,row.position,row.time,row.activations);
  return state;
}
const defense=new Set();
if(mode==="campaign"||mode==="oracle"){
  let r=mode==="oracle"?futureTeamRun(A,"t01"):R.create({version:4,id:"run-v2-redwood-042",seed,driverId:"d012",difficulty:"beginner"});
  if(!starts)r.version=3; // Published V2 comparison runs predate active start abilities.
  if(mode==="oracle")r.campaign.options.difficulty="expert";
  r=R.chooseAbility(r,r.startOffers[0]);
  for(let i=0;i<4;i++){
    r=R.beginRace(r);
    const w=A.RunWeekend.create(r);
    r=R.capture(r,measure(w,r.campaign.teamId),1000+i);
    if(r.status!=="active"||mode==="oracle")break;
    r=R.chooseWorkshop(r,"acceleration");
    r=R.enterEvent(r,eventIds[i]);
    r=R.completeEvent(r,picks[i]);
    r=A.RunStore.inspect(JSON.stringify({version:1,kind:"roguelite-save",active:r,archive:[]})).active;
    if(i===2&&process.argv[3]==="--export")writeFileSync("dist/redwood-before-final.json",JSON.stringify({version:1,kind:"roguelite-save",active:r,archive:[]}));
  }
  console.log(r.status,r.route,Array.from(defense));
}else{
  // Paired technical controls. Same level, seed, field, assistance and input policy.
  for(const [i,id] of ["bahrain","canada","england","japan"].entries()){
    const team="t13", lineup=A.CampaignConfig.lineup(team,"d012",id);
    const items=picks.slice(0,mode==="bare"?0:i).map(id=>A.RunRewards.catalog.find(v=>v.id===id));
    const model={version:2,challenge:null,playerUpgrades:A.TeamAbilities.emptyUpgrades(),
      itemUpgrades:A.RunRewards.totals({items,crew:[]},id)};
    const w=A.RaceWeekend.create(A.TrackCatalog.get(id),{playerTeam:team,difficulty:"beginner",
      performance:A.VehiclePerformance.current.campaign,progression:{version:1,level:i+1},
      driving:A.DriverPersonalities.create(lineup,A.DriverPersonalities.hash(seed+":"+id)),teamAbilities:model});
    measure(w,team);
  }
}
writeFileSync(starts?"dist/start-abilities.json":"docs/team-abilities/"+mode+"-v2.json",JSON.stringify({seed,mode,defense:[...defense],results},null,2)+"\n");
