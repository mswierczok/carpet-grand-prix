import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";
import {flat,vehicle,futureTeamRun} from "../helpers/team-abilities.js";
const {api:A,data}=loadArcade({race:true}),S=A.SpecialItems,F=A.SpecialRacing;
const field=[{id:"t13",player:true},{id:"t01"}],contact=[{pair:[0,1],side:true}];
function replay(choices,team="t13"){
  const run=futureTeamRun(A,team,6);
  run.route=["bahrain","event-a","canada","event-d","england","event-g","japan"];
  run.campaign.trackId=run.route[2*choices.length];
  run.decisions=choices.map((choiceId,i)=>({nodeId:run.route[2*i+1],choiceId}));
  return A.RunRewards.replay(run);
}
it("speichert die automatische Doppelverbesserung auch im Hybrid und Leihpaket",()=>{
  for(let level=1;level<=3;level++){
    const {gear:g}=replay(Array(level).fill("rocket")),s=F.fresh();
    expect([g.version,g.rocket,S.seconds(g),S.cooldown(g)]).toEqual([2,level,level,30-5*level]);
    F.begin(s,g,true);
    for(let i=0;i<level*120;i++){
      expect(s.active).toBe(level*120-i);
      F.end(s,g,42,[],field,"t13");
    }
    expect(s.cool).toBe((30-5*level)*120);
    while(s.cool){F.begin(s,g,true);F.end(s,g,42,[],field,"t13");}
    F.begin(s,g,true);expect(s.active).toBe(0);
  }
  expect(replay(["steel","rocket","loan"],"t09").gear).toMatchObject({rocket:2,duration:1,ripper:1});
  expect(replay(["hybrid","rocket","rocket"],"t02").gear).toMatchObject({rocket:3,duration:2,steel:true,hybrid:true});
  expect(()=>replay(["rocket","rocket-duration"])).toThrow();
  expect(()=>S.validate({...S.empty(2),rocket:3,duration:1})).toThrow();
});
it("unterdrückt exakt den Untergrundwiderstand der aktiven Rakete",()=>{
  const p=A.Physics.parameters,road={...flat(),roadRadius:15},cmd={steer:0,brake:0,throttle:1};
  function drive(off,boost,version=2){
    const g={...S.empty(version),rocket:1},s=F.fresh(),e=vehicle(A,"t13",{player:true,speed:80});
    F.begin(s,g,boost);
    const trace=[];
    for(let i=0;i<=180;i++){
      e.car.y=off(i)?20:0;
      if(i%60===0)trace.push([e.car.speed,s.active,s.cool]);
      e.car=F.drive(s,g,e,cmd,road,p,1/120,null);
      F.end(s,g,0,[],field,"t13");
    }
    return trace;
  }
  const on=()=>false,off=()=>true;
  const ref=drive(on,true),dirt=drive(off,true);
  expect(ref).toEqual(drive(on,true,1));
  expect(dirt.slice(0,3)).toEqual(ref.slice(0,3));
  expect(drive(i=>i>=60,true)).toEqual(dirt);
  expect(drive(i=>i<60,true)).toEqual(ref);
  expect(dirt[3][0]).toBeLessThan(ref[3][0]);
  expect(drive(off,false)).toEqual(drive(off,false,1));
  expect(drive(off,false)[1][0]).toBeLessThan(drive(on,false)[1][0]);
  expect(drive(off,true,1)[1][0]).toBeLessThan(dirt[1][0]);
  console.log("120 Hz",JSON.stringify([drive(on,false),drive(off,false),ref,dirt]),p.rollingDrag,p.aeroDrag,p.offroadDrag,p.maxSpeed);
});
it("prüft 90000 Episoden und trennt Trefferimpuls vom gespeicherten Zustand",()=>{
  for(const level of [1,2,3]){
    const g={...S.empty(2),ripper:level};
    let count=0,sample;
    for(let seed=0;seed<30000;seed++){
      const s=F.fresh();
      F.end(s,g,seed+":japan",contact,field,"t13",id=>{if(id!=="t01")throw Error(id);count++;sample=s;});
    }
    console.log("Treffer",level,count);
    expect(Math.abs(count/30000-level/10)).toBeLessThan(.008);
    const s=JSON.parse(JSON.stringify(sample));
    for(let i=0;i<720;i++){
      expect(s.targets.t01.slow).toBe(Math.max(0,360-i));
      F.end(s,g,1,contact,field,"t13",()=>{throw Error("Doppelt");});
    }
    expect(s.targets.t01.count).toBe(1);
  }
});
it("trennt Frankreich-Routen, Signaturen und Qualifying auch nach Reload",()=>{
  const track=data.tracks.france,old=A.RaceWeekend.create(track,{circuit:1}),current=A.RaceWeekend.create(track,{circuit:2});
  const surface=current.surface,{pts,width}=surface.g;
  expect(width/old.surface.g.width).toBeCloseTo(1.2);
  expect(surface.boundary).toBeTruthy();
  expect(surface.checkpoints).toHaveLength(3);
  const straight=pts.filter(p=>Math.abs(p.y-690)<1e-5);
  expect(straight.at(-1).x-straight[0].x).toBeGreaterThanOrEqual(360);
  let min=Infinity;
  for(const [i,p] of pts.entries()){
    if(!surface.boundary.contains(p))throw Error("Grenze "+i);
    for(let j=i+1;j<pts.length;j++){
      if(Math.min(j-i,pts.length+i-j)<26)continue;
      min=Math.min(min,Math.hypot(p.x-pts[j].x,p.y-pts[j].y));
    }
  }
  console.log("Frankreich",width,surface.g.len,min);
  expect(min).toBeGreaterThan(width);
  for(const w of [current,old]){
    expect(w.startQualifying()).toBe(true);
    const dto=w.exportState();
    expect(A.RaceWeekend.restore(dto).surface.g.len).toBe(w.surface.g.len);
    dto.config.circuit=dto.session.race.config.circuit=w===old?2:undefined;
    expect(()=>A.RaceWeekend.restore(dto)).toThrow();
  }
});
