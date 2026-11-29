// Capture only immutable committed implementations. No checked-in fixture is
// overwritten; the caller reviews and copies the new file from dist/.
import{readFileSync,writeFileSync,mkdirSync}from'node:fs';
import{execFileSync}from'node:child_process';
import{createHash}from'node:crypto';
import{pathToFileURL}from'node:url';
import{loadArcade}from'../tests/helpers/arcade.js';
const opt=k=>process.argv.find(a=>a.startsWith(k+'='))?.slice(k.length+1),root=opt('--source-root'),sourceCommit=opt('--source-commit');
if(!root||!sourceCommit)throw Error('Provide an unchanged committed source root and source commit');
const files=['racing/vehicle-performance.js','racing/physics.js','racing/ai-difficulty.js','racing/opponent-line.js','racing/opponents.js','racing/driver-personalities.js','racing/obstacle-avoidance.js','racing/race-session.js','racing/race-weekend.js','racing/qualifying-session.js','racing/qualifying-approach.js','persistence/pov-checkpoint.js','data/campaign-config.js','data/driver-attributes.js'],
 hashes=Object.fromEntries(files.map(file=>{const bytes=readFileSync(root+'/src/'+file),original=execFileSync('git',['show',sourceCommit+':src/'+file]);if(!bytes.equals(original))throw Error('Modified source '+file);return[file,createHash('sha256').update(bytes).digest('hex')];})),
 {api:A}=loadArcade({race:true,processRealm:true,sourceRoot:pathToFileURL(root+'/')}),track=A.TrackCatalog.get('bahrain'),lineup=A.CampaignConfig.lineup('t13','d035','bahrain'),cases=[];
for(const kind of['qualifying','race','late-race']){
 const driving=A.DriverPersonalities.create(lineup,4171),w=A.RaceWeekend.create(track,{playerTeam:'t13',difficulty:'expert',performance:A.VehiclePerformance.current.campaign,driving,diagnostics:true}),
  controller=A.Opponents.create(w.surface,w.parameters,{difficulty:'expert',drivingVersion:driving.version}),memory=controller.memory(12);
 memory.personality={id:'d035',seed:4171,mode:'race',model:driving.version};
 const input=()=>{if(kind!=='late-race')return{throttle:1,brake:0,steer:0};const s=w.snapshot(),cars=controller.prepare(s.entries.map(e=>({...e.car,id:e.id,inRace:e.finishTime===null,slipstream:e.slipstream,catchup:e.catchup})));return controller.input(cars.find(c=>c.id==='t13'),cars,memory);};
 if(kind==='qualifying')w.startQualifying();else w.pause(false);
 for(let i=0;i<(kind==='late-race'?180:8)*30;i++){w.advance(input(),1/30);if(kind==='late-race'&&w.snapshot().race.standings[0].completed>=3)break;}
 if(kind==='late-race'&&w.snapshot().race.standings[0].completed<3)throw Error('Late reference not reached');
 w.pause(true);const before=w.exportState(),inputs=[];w.pause(false);
 for(let i=0;i<60;i++){const command=input();inputs.push(command);w.advance(command,1/30);}w.pause(true);
 cases.push({kind,before,inputs,after:w.exportState()});
}
mkdirSync('dist',{recursive:true});writeFileSync('dist/racing-v'+A.DriverPersonalities.version+'-checkpoints.json',JSON.stringify({sourceCommit,hashes,driverModel:A.DriverPersonalities.version,performance:2,protocol:'Native versioned driver/V2 Bahrain qualifying and race after 8s; additional real race after leader lap3. Ordinary 30Hz controls and actual 120Hz simulation. Follow-up input trace is saved, no pose/speed/time/rank assignments.',cases})+'\n');
