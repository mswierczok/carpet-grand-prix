// Matched one-step perception probes, separate from the uninterrupted races.
// Inputs are synthetic situations on Bahrain geometry. No race state writes.
import {loadArcade} from "../tests/helpers/arcade.js";
import assert from "node:assert/strict";
const {api:A}=loadArcade({race:true,processRealm:true});
const surface=A.Surface.create(A.TrackCatalog.get("bahrain"));
function car(id,s,lane,speed){
  const at=surface.at(s,lane);
  return {...A.Physics.spawn(surface,s),s,id,lane,speed,longitudinalSpeed:speed,
    x:at.x,y:at.y,heading:at.ang,inRace:true};
}
for(const racecraft of [2,3]){
  const ctrl=A.Opponents.create(surface,A.Physics.parameters,{difficulty:"expert",drivingVersion:5,racecraft});
  for(const id of ["d014","d023"]){
    const row={racecraft,id,approaches:0,moves:0,holds:0,overlaps:0,cutoffs:0,secondMoves:0};
    let lead=0;
    for(const s of [-10,0,10,20,30,40,50,60])for(const lane of [-6,0,6])
      for(const gap of [4,9,20,25,30,35,40,45,50])for(const closing of [1,3,6,12,24])
        for(const lateral of [-7,0,7]){
          if(gap<11&&Math.abs(lateral-lane)<6)continue;
          const state=ctrl.memory(0,lane);
          state.personality={id,mode:"race",model:5,seed:42};
          const me=car("t01",s,lane,85),attacker=car("t13",s-gap,lateral,85+closing);
          ctrl.input(me,[me,attacker],state);
          if(gap<11){
            row.overlaps++;
            if(state.defending)row.cutoffs++;
          }else{
            row.approaches++;
            if(state.defending){
              if(state.lane===lane)row.holds++;else row.moves++;
              lead+=(gap-10.8)/closing;
              const selected=state.lane;
              ctrl.input(me,[me,attacker],state);
              if(selected!==state.lane)row.secondMoves++;
            }
          }
        }
    assert.equal(row.cutoffs,0);
    assert.equal(row.secondMoves,0);
    console.log(JSON.stringify({...row,secondsToOverlap:lead/(row.holds+row.moves)}));
  }
}
