import {loadArcade} from "../tests/helpers/arcade.js";
import {franceV2} from "./build-france-v2.js";
import {boundaryData} from "./build-arcade-boundaries.js";
import {expertGrid} from "./lib/expert-grid.js";
// Separate process only. Swap both generated layers before constructing the weekend.
const {api:A,data}=loadArcade({race:true,processRealm:true});
for(const scale of [1.38,1.44,1.5]){
  const t=data.tracks.france;
  data.franceV2=franceV2(t,scale);
  data.franceBoundaryV2=boundaryData(data.franceV2);
  const {options,team}=expertGrid(A,"france",42,"grid","line2");
  const w=A.RaceWeekend.create(t,options),c=A.Opponents.create(w.surface,w.parameters,{difficulty:"expert",drivingVersion:5});
  let wall=0,off=0,prior=new Set();
  for(const qualifying of [true,false]){
    if(qualifying)w.startQualifying();
    w.pause(false);
    const m=c.memory(12,-6);
    for(let i=0;i<7200;i++){
      const s=w.snapshot();
      if(qualifying?s.qualifyingResult:s.race.phase==="finished")break;
      const traffic=c.prepare(s.entries.map(e=>({...e.car,id:e.id})));
      w.advance(c.input(traffic.find(e=>e.id===team),traffic,m),1/30);
      const now=new Set();
      for(const e of s.entries){
        if(e.car.offroad)off++;
        if(e.car.hitWall){now.add(e.id);if(!prior.has(e.id))wall++;}
      }
      prior=now;
    }
  }
  const state=w.exportState().session.state;
  if(state.entries.some(e=>!e.finishTime))throw Error("DNF");
  console.log({scale,width:w.surface.g.width,off,wall,contacts:state.playerContacts,first:Math.min(...state.entries.map(e=>e.finishTime))});
}
