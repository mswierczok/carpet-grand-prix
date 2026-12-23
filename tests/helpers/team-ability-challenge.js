// Isolated future-unlock fixtures. Real qualifying, sector gates and three laps.
import {loadArcade} from './arcade.js';
import {futureTeamRun} from './team-abilities.js';
import {driveNative} from './run-fixtures.js';
const {api:A}=loadArcade({race:true,processRealm:true}), R=A.RogueliteRun;
const team=process.argv[2]||"t03";
let r=futureTeamRun(A,team);
r.campaign.options.difficulty="beginner";
r=R.chooseAbility(r,r.startOffers[0]);
if(team==="t03")r=R.chooseChallenge(r);
r=R.beginRace(r);
const w=A.RunWeekend.create(r);
w.startQualifying();
driveNative(A,w,s=>!!s.qualifyingResult);
w.pause(false);
driveNative(A,w,s=>s.race.phase==="finished");
r=R.capture(r,w.exportState());
const actual=r.teamAbility.state.challenges[0]?.status;
const count=run=>run.eventContents["event-a"].offers.length;
const baseOfferCount=count(r);
if(r.status==="active")r=R.enterEvent(r,"event-a");
process.stdout.write(JSON.stringify({status:r.status,challenge:actual,
  playerPosition:r.campaign.result.order.find(e=>e.teamId===team).position,
  offerCount:count(r),baseOfferCount,run:r}));
