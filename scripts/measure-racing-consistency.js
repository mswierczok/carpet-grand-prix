// Clean-air decisions through the actual shared physics. Counterfactual
// attributes, if requested, exist exclusively in a temporary source copy.
import{readFileSync,writeFileSync,mkdirSync,mkdtempSync,cpSync,rmSync}from'node:fs';
import{dirname,join}from'node:path';
import{tmpdir}from'node:os';
import{pathToFileURL}from'node:url';
import{createHash}from'node:crypto';
import{loadArcade}from'../tests/helpers/arcade.js';
const opt=(k,f)=>process.argv.find(a=>a.startsWith(k+'='))?.slice(k.length+1)??f,
 source=opt('--root',process.cwd()),version=Number(opt('--driving-version','5')),
 seeds=opt('--seeds','4171,9011,24017').split(',').map(Number),trackId=opt('--track','bahrain'),
 difficulty=opt('--difficulty','expert'),ids=opt('--drivers','all'),control=opt('--control-consistency',null),errors=opt('--errors','on'),
 output=opt('--output',`dist/racing-balance-v3/consistency-v${version}.json`);
if(![3,4,5].includes(version)||!['on','off'].includes(errors)||(errors==='off'&&version<4)||seeds.some(s=>!Number.isInteger(s)||s<0||s>4294967295)||
 (control!==null&&(!Number.isInteger(Number(control))||Number(control)<0||Number(control)>100)))throw Error('Invalid measurement configuration');
let root=source,temporary=null;
if(control!==null||errors==='off'){
 temporary=mkdtempSync(join(tmpdir(),'cgp-consistency-'));cpSync(join(root,'src'),join(temporary,'src'),{recursive:true});root=temporary;
 if(control!==null){const file=join(root,'src/data/driver-attributes.js'),text=readFileSync(file,'utf8');
 const next=text.replace(/("d035":\s*\{[^}]*?"consistency":\s*)\d+/,(_,prefix)=>prefix+control);
 if(next===text&&Number(control)!==42)throw Error('Counterfactual profile not found');writeFileSync(file,next);}
 if(errors==='off'){const file=join(root,'src/racing/driver-personalities.js'),text=readFileSync(file,'utf8');
  if(!text.includes('mistake=!qualifying&&draw<chance?'))throw Error('Unknown error-model source');
  writeFileSync(file,text.replace('mistake=!qualifying&&draw<chance?','mistake=false&&draw<chance?'));}
}
try{
 const{api:A}=loadArcade({race:true,processRealm:true,sourceRoot:pathToFileURL(root+'/')}),validated=A.DriverPersonalities.validate({version,seed:seeds[0],lineup:A.CampaignConfig.lineup('t13','d035',trackId)}),surface=A.Surface.create(A.TrackCatalog.get(trackId)),
  p=A.VehiclePerformance.get('t13',A.VehiclePerformance.current.campaign).parameters,
  controller=A.Opponents.create(surface,p,{difficulty,drivingVersion:version,diagnostics:true}),
  drivers=ids==='all'?A.CampaignConfig.drivers.map(d=>d.id):ids.split(','),files=['racing/physics','racing/vehicle-performance','racing/ai-difficulty','racing/driver-personalities','racing/opponents','racing/opponent-line','data/driver-attributes'],
  result={schemaVersion:1,version,seeds,trackId,difficulty,executionErrors:errors,controlConsistency:control===null?null:Number(control),
   protocol:'All identities use identical campaign Redwood V2. 120Hz actual physics, 30Hz ordinary commands; one clean-air qualifying lap and eight race laps after standing approach. No traffic/wake/help. Counterfactual changes only d035 consistency in a temporary source copy; production profiles remain unchanged.',
   hashes:Object.fromEntries(files.map(f=>[f,createHash('sha256').update(readFileSync(root+'/src/'+f+'.js')).digest('hex')])),vehicle:p,rows:[]};
 if(process.argv.includes('--resume')){
  const old=JSON.parse(readFileSync(output,'utf8'));
  for(const key of ['version','seeds','trackId','difficulty','executionErrors','controlConsistency','hashes','vehicle'])
   if(JSON.stringify(old[key])!==JSON.stringify(result[key]))throw Error('Cannot resume different consistency measurement: '+key);
  if(new Set(old.rows.map(r=>r.id+':'+r.seed)).size!==old.rows.length||old.rows.some(r=>!drivers.includes(r.id)||!seeds.includes(r.seed)||JSON.stringify(r.attributes)!==JSON.stringify(A.DriverPersonalities.get(r.id))))throw Error('Invalid completed consistency records');
  result.rows=old.rows;
 }
 mkdirSync(dirname(output),{recursive:true});
 for(const id of drivers)for(const seed of seeds){if(result.rows.some(r=>r.id===id&&r.seed===seed))continue;const row={id,seed,attributes:A.DriverPersonalities.get(id)};
  for(const mode of ['qualifying','race']){
   let car=A.Physics.spawn(surface,-220),clock=A.Timing.create(),command,wallSteps=0,offroadSteps=0,pathError=0,samples=0,
    errorEpisodes=0,wasError=false,executionPositive=0,executionNegative=0,brakeFrames=0,coastFrames=0,
    executionLapses=0,wasLapse=false,cornerSamples=0,cornerKmh=0;
   const memory=controller.memory(0),laps=[],lapErrors=[];let currentErrors=0;
   memory.personality={id,seed,mode,model:version};
   for(let tick=0;tick<420*120;tick++){
    if(tick%4===0){const cars=controller.prepare([{...car,id:'t13'}]);command=controller.input(cars[0],cars,memory);
     if(clock.started){const t=memory.telemetry,isError=t.pathError>2&&Math.abs(t.headingError)>.12;
      pathError+=t.pathError;samples++;brakeFrames+=Number(command.brake>0);coastFrames+=Number(!command.brake&&!command.throttle);
      if(isError&&!wasError){errorEpisodes++;currentErrors++;}wasError=isError;
      executionPositive+=Number((t.executionWave||0)>.25);executionNegative+=Number((t.executionWave||0)<-.25);
      const a=surface.at(car.s-5),b=surface.at(car.s+5),corner=Math.abs(Math.atan2(Math.sin(b.ang-a.ang),Math.cos(b.ang-a.ang)))/10>.004;
      if(corner){cornerSamples++;cornerKmh+=car.speed*p.metersPerUnit*3.6;}
      const lapse=(t.executionError||0)>.15&&(t.executionApplied??true)&&(corner||t.freeTarget<p.maxSpeed);
      if(lapse&&!wasLapse)executionLapses++;wasLapse=lapse;
     }
    }
    const next=A.Physics.step(car,command,surface,p,1/120),timing=A.Timing.step(clock,car,next,surface,1/120);
    wallSteps+=Number(next.hitWall);offroadSteps+=Number(next.offroad);
    if(timing.completed>clock.completed){laps.push(timing.lastLap.seconds);lapErrors.push(currentErrors);currentErrors=0;}
    car=next;clock=timing;if(laps.length===(mode==='qualifying'?1:8))break;
   }
   if(laps.length!==(mode==='qualifying'?1:8))throw Error('Driver failed to finish: '+id);
   const mean=laps.reduce((a,b)=>a+b,0)/laps.length;
   row[mode]={laps,mean,sd:Math.sqrt(laps.reduce((s,t)=>s+(t-mean)**2,0)/laps.length),fastest:Math.min(...laps),slowest:Math.max(...laps),
    wallSteps,offroadSteps,errorEpisodes,executionLapses,lapErrors,cornerKmh:cornerSamples?cornerKmh/cornerSamples:null,meanPathError:pathError/samples,samples,executionPositive,executionNegative,brakeFrames,coastFrames};
  }
  result.rows.push(row);writeFileSync(output,JSON.stringify(result)+'\n');console.log(id,seed,row.qualifying.mean.toFixed(3),row.race.mean.toFixed(3),row.race.sd.toFixed(3));
 }
}finally{if(temporary)rmSync(temporary,{recursive:true,force:true});}
