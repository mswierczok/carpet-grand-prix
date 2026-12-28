import {loadArcade} from "../tests/helpers/arcade.js";
import {writeFileSync} from "node:fs";
const {api:A,data}=loadArcade({race:true,processRealm:true});
const rows=[];
for(const id of ["bahrain","russia"])for(const landscape of [1,2]){
  const game=A.RaceWeekend.create(data.tracks[id],{playerTeam:"t13",landscape});
  const road=game.surface,at=id==="russia"?1610:1510;
  const state=game.exportState(),dto=state.session.state;
  const player=dto.entries.find(e=>e.id==="t13");
  const side=id==="russia"?5:1.6;
  const pose=road.at(at,road.roadRadius+side);
  const heading=pose.ang-(id==="russia"?.015:.075);
  const v=90;
  dto.phase="racing";dto.countdown=0;
  Object.assign(player.car,{x:pose.x,y:pose.y,s:at,offroad:true,heading,speed:v,longitudinalSpeed:v,
    vx:Math.cos(heading)*v,vy:Math.sin(heading)*v,elevation:road.bridge.heightAt(at),pitch:road.bridge.pitchAt(at)});
  player.previous={...player.car};
  const w=A.RaceWeekend.restore(state);
  w.pause(false);
  for(let i=1;i<=90;i++){
    w.advance({steer:id==="russia"?-.85:0,throttle:1,brake:0},1/120);
    const c=w.snapshot().car;
    if(c.hitWall)throw Error("wall");
    if([12,24,36,60,90].includes(i))rows.push({id,landscape,step:i,kmh:+(c.speed*1.08).toFixed(2),angle:+((c.heading-heading)*180/Math.PI).toFixed(2),offroad:c.offroad});
  }
}
console.table(rows);
writeFileSync("docs/world-v4/verge-v44.json",JSON.stringify(rows,null,2)+"\n");
