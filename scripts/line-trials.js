import {expertGrid} from "./lib/expert-grid.js";
import {loadArcade} from "../tests/helpers/arcade.js";
const {api:A}=loadArcade({race:true,processRealm:true});
const old=A.AIDifficulty;
for(const id of ["canada","korea","bahrain"]){
 for(const [brakeDistance,brakeConfidence,steeringAnticipation,cornerConfidence,lineWidth] of [
 [7,.88,1.25,1.3,14],[10,.8,.85,1.3,12],[8,.84,1.5,1.35,12],[8,.85,2,1.4,10],[6,.86,2.4,1.45,12],[4,.91,3,1.6,12],[6,.85,1.2,1.25,14],[5,.9,2,1.45,16]]){
  A.AIDifficulty={...old,forDriving(...args){return {...old.forDriving(...args),brakeDistance,brakeConfidence,steeringAnticipation,cornerConfidence,lineWidth}}};
  const {options}=expertGrid(A,id,42,"grid","3");
  const w=A.RaceWeekend.create(A.TrackCatalog.get(id),options);
  w.startQualifying();
  const c=A.Opponents.create(w.surface,w.parameters,{difficulty:"expert",drivingVersion:5}),m=c.memory(12,-6);
  for(let f=0;f<2200;f++){
   const s=w.snapshot();
   if(s.qualifyingResult){
    const q=s.qualifyingResult.filter(e=>!e.player);
    console.log(id,brakeDistance,brakeConfidence,steeringAnticipation,cornerConfidence,lineWidth,q[0].bestLap,q[9].bestLap);break;
   }
   const cars=c.prepare(s.entries.map(e=>({...e.car,id:e.id})));
   w.advance(c.input(cars.find(e=>e.id==="t13"),cars,m),1/30);
  }
 }
}
