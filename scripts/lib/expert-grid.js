const paths={bahrain:"",canada:"a",korea:"b",france:"ac",england:"ad",russia:"be",italy:"acf",japan:"beg"};
export function expertGrid(A,track,seed,test,version){
 const key=track+"-"+seed+"-"+test,level=A.RunMap.get(track).level,team="t13",driver="d012";
 const run=A.RogueliteRun.create({version:4,id:"run-expert-compare",seed,driverId:driver,difficulty:"expert"});
 const startAbility=run.startOffers[0];
 if(test!=="bare"&&test!=="noitems")for(const letter of paths[track]){
   const nodeId="event-"+letter;
   run.decisions.push({nodeId,choiceId:run.eventContents[nodeId].offers[0].id});
 }
 const build=A.RunRewards.replay(run);
 const model={version:3,startAbility,challenge:null,itemUpgrades:A.RunRewards.totals(build,track),
   playerUpgrades:{...A.TeamAbilities.emptyUpgrades(),acceleration:test==="bare"?0:.0075*(level-1)}};
 const lineup=A.CampaignConfig.lineup(team,driver,track);
 const driving={...A.DriverPersonalities.create(lineup,A.DriverPersonalities.hash(seed+":"+track)),...(version!=="1"?{racecraft:Number(version)}:{})};
 const options={playerTeam:team,difficulty:"expert",performance:A.VehiclePerformance.current.campaign,driving,
  progression:{version:1,level},teamAbilities:model,diagnostics:true,catchup:test!=="nohelp"&&test!=="replay",slipstream:test!=="nowake"&&test!=="replay"};
 return {options,key,model,run,lineup,team};
}
