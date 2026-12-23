// Isolated native process, so the 40 full grids do not pay VM overhead.
import {loadArcade} from "./arcade.js";
import {futureTeamRun} from "./team-abilities.js";
const {api:A}=loadArcade({race:true,processRealm:true}), B=A.RunRewards;
const r=futureTeamRun(A,"t13"), id="canada",lineup=A.CampaignConfig.lineup("t13","d012",id);
const rows=B.catalog.map(item=>{
  const nodeId="event-a";
  const run={...r,eventContents:{[nodeId]:{typeId:item.type,offers:[{id:item.id}]}},decisions:[{nodeId,choiceId:item.id}]};
  const build=B.replay(run);
  const model={version:2,playerUpgrades:A.TeamAbilities.emptyUpgrades(),challenge:null,itemUpgrades:B.totals(build,id)};
  const w=A.RaceWeekend.create(A.TrackCatalog.get(id),{playerTeam:"t13",teamAbilities:model,
    progression:{version:1,level:2},performance:A.VehiclePerformance.current.campaign,driving:A.DriverPersonalities.create(lineup,42)});
  const grids=[false,true].map(qualifying=>{
    if(qualifying&&!w.startQualifying())throw Error("Qualifying fehlt.");
    return w.snapshot().entries.map(e=>e.player?{player:true,parameters:e.performance.parameters}:
      {development:e.performance.development,inventory:Object.hasOwn(e,"inventory")});
  });
  return {id:item.id,grids,build};
});
process.stdout.write(JSON.stringify(rows));
