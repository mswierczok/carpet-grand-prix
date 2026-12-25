// Analytical unit setups and explicit future-unlock DTOs only. Production
// still unlocks Redwood alone; these are not race-time measurement evidence.
export const clone=x=>JSON.parse(JSON.stringify(x));
export function flat(curvature=0){return {id:'unit',g:{len:10000,width:80},roadRadius:35,outerRadius:40,
 at:(s,lane=0)=>({x:s,y:lane,ang:s*curvature,s}),gap:(a,b)=>b-a,
 project:c=>({x:c.x,y:0,s:c.x,distance:Math.abs(c.y),ang:c.x*curvature}),
 boundary:{contains:p=>Math.abs(p.y)<40,blocksFootprint:ps=>ps.some(p=>Math.abs(p.y)>=40)}};}
export function vehicle(A,id,{s=0,y=0,speed=70,player=false,heading=0}={}){return {id,player,finishTime:null,ability:A.TeamAbilityRacing.fresh(),driver:{lane:0},slipstream:A.Slipstream.empty(),
 car:{...A.Physics.spawn(flat(),s),y,heading,vx:Math.cos(heading)*speed,vy:Math.sin(heading)*speed,longitudinalSpeed:speed,speed}};}
export function futureTeamRun(A,teamId,version=4){const r=A.RogueliteRun.create({version,id:'run-team-domain-'+teamId+'-0001',seed:42,driverId:'d012'}),c=r.campaign;
 c.teamId=teamId;c.driverId=c.rosters[teamId][0];c.unlocked.teamIds=A.CampaignConfig.teams.map(t=>t.id);c.lineup=A.CampaignConfig.lineup(teamId,c.driverId,c.trackId);
 r.teamAbility=A.TeamAbilityStrategy.initial(teamId);r.eventContents=A.TeamAbilityStrategy.generatedEvents(r,A.RunMap.generate(r.seed).events);return A.RogueliteRun.validate(r);}
