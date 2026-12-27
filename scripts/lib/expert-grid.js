const paths={bahrain:"",canada:"a",korea:"b",france:"ac",england:"ad",russia:"be",italy:"acf",japan:"beg"};
export function expertGrid(A,track,seed,test,version){
 const worlds=version==="world4",terrain=version==="terrain"||worlds;
 const deep=version==="deep",race5=version==="race5"||terrain,reverse=version==="reverse",pressure=version==="pressure"||deep||race5,next=version==="line3"||pressure||reverse, current=version==="line2"||version==="layout2"||next, revised=next||version==="layout2";
 const equipped=test==="rocket";
 if(current)version="3";
 const key=track+"-"+seed+"-"+test,level=A.RunMap.get(track).level,team="t13",driver="d012";
 const run=A.RogueliteRun.create({version:equipped?6:4,id:"run-expert-compare",seed,driverId:driver,difficulty:"expert"});
 const startAbility=run.startOffers[0];
 if(test!=="bare"&&test!=="noitems")for(const letter of paths[track]){
   const nodeId="event-"+letter;
   run.decisions.push({nodeId,choiceId:equipped?"rocket":run.eventContents[nodeId].offers[0].id});
 }
 const build=A.RunRewards.replay(run);
 const model={...(equipped?{version:4,gear:build.gear}:{version:3}),startAbility,challenge:null,itemUpgrades:A.RunRewards.totals(build,track),
   playerUpgrades:{...A.TeamAbilities.emptyUpgrades(),acceleration:test==="bare"?0:.0075*(level-1)}};
 const lineup=A.CampaignConfig.lineup(team,driver,track);
 const driving={...A.DriverPersonalities.create(lineup,A.DriverPersonalities.hash(seed+":"+track)),...(version!=="1"?{racecraft:Number(version)}:{})};
 const plan=A.AIDifficulty.campaignPlan(track);
 const options={...(pressure&&plan?{linePlan:race5?plan:Math.min(plan,4)}:current&&["bahrain","canada","korea"].includes(track)?{linePlan:next?3:2}:{}),...(["japan","korea"].includes(track)?{circuit:track==="japan"&&(deep||race5)?4:track==="japan"&&(pressure||reverse)?3:revised?2:1}:{}),...(track==="france"?{circuit:current?2:1}:{}),playerTeam:team,difficulty:"expert",performance:A.VehiclePerformance.current.campaign,driving,
  progression:{version:1,level},teamAbilities:model,diagnostics:true,catchup:test!=="nohelp"&&test!=="replay",slipstream:test!=="nowake"&&test!=="replay"};
 if(track==="bahrain")options.circuit=worlds?3:terrain?2:1;
 if(track==="korea"&&terrain)options.circuit=3;
 return {options,key,model,run,lineup,team};
}
