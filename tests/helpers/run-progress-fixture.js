// Real native one-lap race, generated in a separate process for predictable
// performance. No positions, times, car parameters or random results are edited.
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {loadArcade} from './arcade.js';
import {driveNative} from './run-fixtures.js';
export function runProgressFixture(version=4) {
 return JSON.parse(execFileSync(process.execPath,[fileURLToPath(import.meta.url),String(version)],{encoding:'utf8',maxBuffer:8*1024*1024}));
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {api:A}=loadArcade({race:true,processRealm:true}),R=A.RogueliteRun,original=A.RaceWeekend;
 A.RaceWeekend={...original,create:(track,options)=>original.create(track,{...options,laps:1})};
 let run=R.create({version:Number(process.argv[2]||4),id:'run-progress-browser-00001',seed:42,driverId:'d012',difficulty:'beginner'});
 run=R.beginRace(R.chooseAbility(run,run.startOffers[0]));
 const weekend=A.RunWeekend.create(run);
 weekend.startQualifying();driveNative(A,weekend,s=>!!s.qualifyingResult);
 weekend.pause(false);driveNative(A,weekend,s=>s.entries.find(e=>e.player).finishTime!==null);
 const finishing=R.capture(run,weekend.exportState());
 driveNative(A,weekend,s=>s.race.phase==='finished');
 process.stdout.write(JSON.stringify({finishing,finished:R.capture(finishing,weekend.exportState())}));
}
