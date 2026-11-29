import{it,expect}from'vitest';
import{mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync}from'node:fs';
import{tmpdir}from'node:os';
import{join}from'node:path';
import{pathToFileURL}from'node:url';
import{loadArcade}from'../helpers/arcade.js';
// Counterfactual values belong ONLY to an isolated temporary source copy.
// Production identities, ratings and data remain untouched.
function controlled(attribute,value){
 const root=mkdtempSync(join(tmpdir(),'cgp-attribute-test-'));
 try{cpSync('src',join(root,'src'),{recursive:true});const file=join(root,'src/data/driver-attributes.js'),text=readFileSync(file,'utf8'),
   re=new RegExp('("d035":\\s*\\{[^}]*?"'+attribute+'":\\s*)\\d+');
  if(!re.test(text))throw Error('Unknown attribute');writeFileSync(file,text.replace(re,(_,prefix)=>prefix+value));
  return loadArcade({race:true,sourceRoot:pathToFileURL(root+'/')}).api;
 }finally{rmSync(root,{recursive:true,force:true});}
}
const memory=mode=>({id:'d035',seed:4171,mode,model:5}),view=(A,mode)=>Array.from({length:32},(_,i)=>{
 const{profile,...decision}=A.DriverPersonalities.decision(memory(mode),i*.137,'bahrain');return decision;});
it('weist die einzelnen Attribute kausal nach und trennt Qualifying, Rennpace und reines Potenzial',()=>{
 for(const attribute of ['qualifyingPace','racePace','consistency','racecraft','aggression','defensiveSkill','precision','adaptability','potential']){
  const low=controlled(attribute,30),high=controlled(attribute,95),qLow=view(low,'qualifying'),qHigh=view(high,'qualifying'),rLow=view(low,'race'),rHigh=view(high,'race');
  if(attribute==='potential'){expect(qHigh).toEqual(qLow);expect(rHigh).toEqual(rLow);}
  else if(attribute==='qualifyingPace'){expect(qHigh).not.toEqual(qLow);expect(rHigh).toEqual(rLow);}
  else if(attribute==='racePace'){expect(rHigh).not.toEqual(rLow);expect(qHigh).toEqual(qLow);}
  else expect(rHigh,attribute).not.toEqual(rLow);
 }
});
function pose(A,surface,id,s,lane,speed){const car=A.Physics.spawn(surface,s),at=surface.at(s,lane);return{...car,id,x:at.x,y:at.y,heading:at.ang,speed,longitudinalSpeed:speed,vx:Math.cos(at.ang)*speed,vy:Math.sin(at.ang)*speed,inRace:true};}
it('überträgt Aggression in eine echte Angriffsentscheidung und schützt eine besetzte Nachbarspur',()=>{
 const run=(aggression,blocked)=>{const A=controlled('aggression',aggression),surface=A.Surface.create(A.TrackCatalog.get('bahrain')),
   p=A.VehiclePerformance.get('t13',A.VehiclePerformance.current.campaign).parameters,c=A.Opponents.create(surface,p,{difficulty:'normal',drivingVersion:5}),state=c.memory(12);
  state.personality=memory('race');const car=pose(A,surface,'t13',30,0,70),front=pose(A,surface,'t12',70,0,68.5),others=[car,front];
  if(blocked)others.push(pose(A,surface,'t11',31,-8,70),pose(A,surface,'t10',31,8,70));
  c.input(car,c.prepare(others),state);return state;};
 expect(run(90,false).attacking).toBe('t12');expect(run(30,false).attacking).toBeUndefined();expect(run(90,true).attacking).toBeUndefined();
});
it('verwendet Defensive Skill bei derselben Verkehrssituation ohne wiederholte Sperrbewegung',()=>{
 const run=skill=>{const A=controlled('defensiveSkill',skill),surface=A.Surface.create(A.TrackCatalog.get('bahrain')),
   p=A.VehiclePerformance.get('t13',A.VehiclePerformance.current.campaign).parameters,c=A.Opponents.create(surface,p,{difficulty:'expert',drivingVersion:5}),state=c.memory(12);
  let s=0,bend=0;for(;s<surface.g.len;s+=5){const a=surface.at(s+20),b=surface.at(s+90);bend=Math.atan2(Math.sin(b.ang-a.ang),Math.cos(b.ang-a.ang));if(Math.abs(bend)>.25)break;}
  const lane=-Math.sign(bend)*8,car=pose(A,surface,'t13',s,lane,70),rear=pose(A,surface,'t12',s-35,lane,80);state.lane=lane;state.personality=memory('race');
  c.input(car,c.prepare([car,rear]),state);const first=state.defending;
  state.hold=0;state.defending=null;c.input(car,c.prepare([car,rear]),state);return{first,second:state.defending,lock:state.defenseLock};};
 expect(run(90)).toEqual({first:'t12',second:null,lock:'t12'});expect(run(10).first).toBeUndefined();
});
