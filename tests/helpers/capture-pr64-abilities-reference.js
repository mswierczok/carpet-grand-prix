// Run explicitly against an immutable source checkout; never a test auto-update.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {pathToFileURL} from 'node:url';
import {loadArcade} from './arcade.js';
const root=process.argv[2];if(!root)throw Error('Provide the extracted immutable PR64 src directory root.');
const {api:A}=loadArcade({race:true,processRealm:true,sourceRoot:pathToFileURL(root+'/')});
if(A.TeamAbilities)throw Error('This must be the published source BEFORE team abilities.');
const files=['racing/race-session','racing/physics','racing/slipstream','racing/vehicle-contacts','racing/vehicle-performance','racing/run-progression','racing/opponents','racing/ai-difficulty','racing/driver-personalities','data/driver-attributes'];
const report={sourceCommit:'949b4f4a976972682e30ce37400305185bc3137d',hashes:Object.fromEntries(files.map(f=>[f,createHash('sha256').update(readFileSync(root+'/src/'+f+'.js')).digest('hex')])),cases:[]};
for(const trackId of ['bahrain','korea','england','italy']){
 const lineup=A.CampaignConfig.lineup('t13','d035',trackId),r=A.RaceSession.create(A.TrackCatalog.get(trackId),{playerTeam:'t13',difficulty:'expert',performance:A.VehiclePerformance.current.campaign,driving:A.DriverPersonalities.create(lineup,4171),progression:{version:1,level:A.RunMap.get(trackId).level},slipstream:true,catchup:true});
 const control=A.Opponents.create(r.surface,r.parameters,{difficulty:'expert',drivingVersion:5}),m=control.memory(12);m.personality={id:'d035',seed:4171,mode:'race',model:5};
 const input=()=>{const s=r.snapshot(),cars=control.prepare(s.entries.map(e=>({...e.car,id:e.id,inRace:e.finishTime===null,slipstream:e.slipstream,catchup:e.catchup})));return control.input(cars.find(c=>c.id==='t13'),cars,m);};
 r.pause(false);for(let i=0;i<600;i++)r.advance(input(),1/30);r.pause(true);const before=r.exportState(),inputs=[];
 r.pause(false);for(let i=0;i<60;i++){const command=input();inputs.push(command);r.advance(command,1/30);}r.pause(true);
 report.cases.push({trackId,before,inputs,after:r.exportState()});
}
writeFileSync('tests/fixtures/pr64-team-ability-compatibility.json.gz',gzipSync(JSON.stringify(report)));
console.log('Captured four actual native PR64 follow-up traces from',report.sourceCommit);
