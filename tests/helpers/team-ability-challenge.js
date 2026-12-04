// A future-unlocked Falkenheim DTO for coverage only. No production unlock.
// Qualifying, sector gates, contacts and finish times are entirely native.
import {loadArcade} from './arcade.js';
import {futureTeamRun} from './team-abilities.js';
import {driveNative} from './run-fixtures.js';
const {api:A}=loadArcade({race:true,processRealm:true}),R=A.RogueliteRun,original=A.RaceWeekend;
A.RaceWeekend={...original,create:(track,opts={})=>original.create(track,{...opts,laps:1})};
let r=futureTeamRun(A,'t03');r.campaign.options.difficulty='beginner';r=R.chooseAbility(r,r.startOffers[0]);r=R.chooseChallenge(r);r=R.beginRace(r);
const w=A.RunWeekend.create(r);w.startQualifying();driveNative(A,w,s=>!!s.qualifyingResult);w.pause(false);driveNative(A,w,s=>s.race.phase==='finished');
r=R.capture(r,w.exportState());const actual=r.teamAbility.state.challenges[0].status;
if(r.status==='active')r=R.enterEvent(r,'event-a');
process.stdout.write(JSON.stringify({status:r.status,challenge:actual,playerPosition:r.campaign.result.order.find(e=>e.teamId==='t03').position,offerCount:r.eventContents['event-a'].offers.length,baseOfferCount:A.RunMap.generate(r.seed).events['event-a'].offers.length,run:r}));
