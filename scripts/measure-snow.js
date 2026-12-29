// Run in a separate process as loadArcade uses the local realm for full races.
import {loadArcade} from "../tests/helpers/arcade.js";
import {writeFileSync} from "node:fs";
const {api:A,data}=loadArcade({race:true,processRealm:true});
const results=[];
const campaign=process.argv.includes("--campaign");
const options=campaign?{
  performance:A.VehiclePerformance.current.campaign,
  driving:A.DriverPersonalities.create(A.CampaignConfig.lineup("t13","d012","russia"),4171,3),
  linePlan:A.AIDifficulty.campaignPlan("russia")||undefined
}:{};
const drift=process.argv.includes("--drift");
const pass=drift||process.argv.includes("--v44");
const profiles=drift?[2,4]:pass?[1,2]:[0,1];
for(const landscape of profiles){
  const w=A.RaceWeekend.create(data.tracks.russia,{difficulty:"expert",playerTeam:"t13",landscape,...options});
  const surface=w.surface;
  const slip=c=>Math.atan2(c.vy*Math.cos(c.heading)-c.vx*Math.sin(c.heading),c.longitudinalSpeed)*180/Math.PI;
  const turns=[];
  for(const speed of [30,65,95])for(const steer of [.12,.55,.95]){
    const c=A.Physics.spawn(surface,1610);
    let car={...c,speed,longitudinalSpeed:speed,vx:speed*Math.cos(c.heading),vy:speed*Math.sin(c.heading)};
    let peak=0;
    for(let i=0;i<42;i++){
      const next=A.Physics.step(car,{steer,throttle:.3,brake:0},surface,w.parameters,1/120);
      car=surface.snowResponse?.(car,next,w.parameters) ?? next;
      if(car.hitWall)throw Error("Probe touched wall");
      peak=Math.max(peak,Math.abs(slip(car)));
    }
    turns.push({speed,steer,peak});
  }
  const driver=A.Opponents.create(surface,w.parameters,{difficulty:"expert"}),memory=driver.memory(12,-6);
  w.pause(false);
  const sides=[[],[]];
  let pose=null,peak=0,walls=0;
  for(let i=0;i<6500;i++){
    const snap=w.snapshot(),list=driver.prepare(snap.entries.map(e=>({...e.car,id:e.id,slipstream:e.slipstream})));
    const car=snap.entries.find(e=>e.player).car;
    for(const {car:c,player} of snap.entries){
      if(c.hitWall)walls++;
      if(pass&&!c.hitWall&&!c.hitCar&&!c.offroad&&c.speed>60&&Math.abs(c.steering)>.12)
        sides[+player].push(Math.abs(slip(c)));
    }
    if(car.speed>60&&!car.offroad&&!car.hitWall&&Math.abs(slip(car))>peak){
      peak=Math.abs(slip(car));pose=car;
    }
    if(snap.entries.every(e=>e.timing.completed>=3)){
      const degrees=sides.map(a=>a.sort((x,y)=>x-y)[Math.floor(a.length*.9)]);
      results.push({...(pass?{degrees}:{}),landscape,turns,peak,pose,walls,elapsed:snap.race.elapsed,
        finish:snap.entries.map(e=>[e.id,e.timing.completed,e.finishTime])});
      break;
    }
    w.advance(driver.input(list.find(e=>e.id==="t13"),list,memory),1/30);
  }
  if(results.length!==profiles.indexOf(landscape)+1)throw Error("Incomplete field");
  console.log(landscape,turns,peak,walls,results.at(-1).elapsed);
}
writeFileSync((campaign?"docs/world-v4/snow-campaign-v43.json":"docs/world-v4/snow-v43.json").replace("v43",drift?"drift":pass?"v44":"v43"),JSON.stringify(results,null,2)+"\n");
