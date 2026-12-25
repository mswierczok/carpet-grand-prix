import {it,expect} from "vitest";
import {loadArcade} from "../helpers/arcade.js";
import {flat,vehicle,futureTeamRun} from "../helpers/team-abilities.js";
const A=loadArcade({race:true}).api,S=A.SpecialItems,F=A.SpecialRacing,R=A.RogueliteRun;
const field=[{id:"t13",player:true},{id:"t01"}],contact=[{pair:[0,1],side:true}];
const step=(s,g,c=[],seed="42:canada")=>F.end(s,g,seed,c,field,"t13");
const replay=(choices,team="t13")=>{
  const run=futureTeamRun(A,team,5);
  run.route=["bahrain","event-a","canada","event-d","england","event-g","japan"];
  run.campaign.trackId=run.route[2*choices.length];
  run.decisions=choices.map((choiceId,i)=>({nodeId:run.route[2*i+1],choiceId}));
  return A.RunRewards.replay(run);
};
it("rekonstruiert alle Ausbaureihen, sperrt Duplikate und verlangt eine konkrete Wahl",()=>{
  for(const [choices,duration,cool] of [
    [[],1,25],[["duration"],2,25],[["cooldown"],1,20],[["duration","duration"],3,25],
    [["duration","cooldown"],2,20],[["cooldown","duration"],2,20],[["cooldown","cooldown"],1,15]
  ]){
    const {gear:g,items}=replay(["rocket",...choices.map(k=>"rocket-"+k)]);
    expect(items).toHaveLength(1);
    const s=F.fresh();
    for(let i=0;i<120*(duration+cool);i++){
      F.begin(s,g,true);
      if(i<duration*120&&s.active!==120*duration-i)throw Error("Schubdauer");
      if(i>=duration*120&&s.cool!==120*(duration+cool)-i)throw Error("Abklingzeit");
      step(s,g);
    }
    F.begin(s,g,true);expect(s.active).toBe(0);
    F.begin(s,g,false);F.begin(s,g,true);expect(s.active).toBe(duration*120);
  }
  for(const ids of [["rocket-duration"],["rocket","rocket"],["steel","steel"],["ripper-2"],["injection"],["hybrid"],["loan"]])
    expect(()=>replay(ids)).toThrow();
});
it("begrenzt Hybrid und Leihe auf echte Teile und das richtige Wochenende",()=>{
  expect(replay(["hybrid"],"t02").gear).toMatchObject({hybrid:true,rocket:1,steel:true});
  expect(()=>replay(["hybrid","hybrid"],"t02")).toThrow();
  expect(replay(["loan"],"t09").gear).toMatchObject({steel:true,ripper:1});
  expect(replay(["loan","rocket"],"t09").gear).toMatchObject({steel:false,ripper:0,rocket:1});
  expect(replay(["steel","rocket","loan-duration"],"t09").gear).toMatchObject({steel:true,ripper:1,rocket:2,duration:1});
  expect(F.shares(null,{steel:true},true,"t05")[0]).toBeCloseTo(.39);
  const r=futureTeamRun(A,"t03",5);
  r.route=["bahrain","event-a"];r.teamAbility.state.challenges.push({trackId:"bahrain",status:"passed"});
  expect(A.RunRewards.events(r)["event-a"].offers.at(-1).id).toBe("loan");
});
it("beschleunigt oberhalb der Seriengrenze und verlangsamt nur getroffene Gegner",()=>{
  const p=A.Physics.parameters,road=flat(),cmd={steer:0,brake:0,throttle:1};
  const drive=(player,boost,slow)=>{
    const e=vehicle(A,"t01",{speed:p.maxSpeed,player}),s=F.fresh();
    s.active=boost;s.targets.t01={slow};
    for(let i=0;i<120;i++)e.car=F.drive(s,{rocket:1},e,cmd,road,p,1/120,null);
    return e.car.speed;
  };
  const speeds=[drive(true,0,0),drive(true,120,0),drive(false,120,0),drive(false,0,360)];
  console.log("Gerade",speeds);
  expect(speeds[1]).toBeGreaterThan(speeds[0]*1.1);
  expect(speeds[2]).toBeCloseTo(speeds[0]);
  expect(speeds[3]).toBeLessThan(speeds[0]*.9);
});
it("verwendet den nativen Seitenimpuls, mit Wand- und Höhenausschluss und begrenzter Roter Mauer",()=>{
  const road=flat(),p=A.Physics.parameters;
  const rows=[];
  for(const team of ["t13","t04"])for(const steel of [false,true]){
    const cars=[vehicle(A,team,{y:0,heading:.18}).car,vehicle(A,"t01",{y:4.95}).car];
    const result=A.VehicleContacts.resolve(cars,cars,road,p,0,{
      shares:(a,b,n)=>A.TeamAbilityRacing.collisionShares(a,b,n,team,"t01"),
      side:(a,b,n)=>F.side(a,b,n,road),
      steel:base=>F.shares(base,{steel},true,team)
    });
    expect(result.contacts[0].side).toBe(true);
    expect(A.VehicleContacts.overlap(...result.cars,p)).toBeNull();
    rows.push([70-result.cars[0].speed,-result.cars[0].y]);
    const [a,b]=cars;
    expect(F.side(a,b,{x:1,y:0},road)).toBe(false);
    expect(F.side({...a,hitWall:true},b,{x:0,y:1},road)).toBe(false);
    expect(A.VehicleContacts.overlap({...a,elevation:9},b,p)).toBeNull();
    expect(F.side({...a,s:100},b,{x:0,y:1},road)).toBe(false);
  }
  console.log("Seitenkontakt",rows);
  for(const i of [1,3])for(const j of [0,1])expect(rows[i][j]).toBeLessThan(rows[i-1][j]);
  expect(rows[3][1]).toBeGreaterThanOrEqual(rows[0][1]*.639);
});
it("prüft 30000 unabhängige Kontakte je Stufe, pro Episode nur einmal",()=>{
  for(let level=1;level<=3;level++){
    const g={...S.empty(),ripper:level};
    let hits=0,example;
    for(let i=0;i<30000;i++){
      const s=F.fresh();step(s,g,contact,i+":japan");
      hits+=s.hits;
      if(s.hits)example=s;
    }
    console.log("Treffer",level,hits);
    expect(Math.abs(hits/30000-S.chance[level]/100)).toBeLessThan(.008);
    const s=JSON.parse(JSON.stringify(example));
    for(let i=0;i<359;i++)step(s,g,contact);
    expect(s.targets.t01.slow).toBe(1);
    step(s,g,contact);expect(s.targets.t01.slow).toBe(0);
    for(let i=0;i<400;i++)step(s,g,contact);
    expect(s.targets.t01.count).toBe(1);
    step(s,g);step(s,g,contact);expect(s.targets.t01.count).toBe(2);
  }
});
it("speichert laufenden Schub und Sperrzeiten im pausierten nativen Checkpoint",()=>{
  const draft=R.create({id:"run-special-real-42",seed:42,driverId:"d012"});
  const run=R.beginRace(R.chooseAbility(draft,draft.startOffers[0]));
  const config=A.RunWeekend.create(run).exportState().config;
  const gear=replay(["rocket","steel","ripper"]).gear;
  const w=A.RaceSession.create(A.TrackCatalog.get("bahrain"),{...config,teamAbilities:{...config.teamAbilities,gear}});
  expect(w.parameters.maxLateralAcceleration).toBeCloseTo(A.RunWeekend.create(run).parameters.maxLateralAcceleration-A.VehiclePerformance.get("t13",config.performance).parameters.maxLateralAcceleration*.02);
  w.pause(false);const cmd={throttle:1,brake:0,steer:0};
  for(let i=0;i<94;i++)w.advance(cmd,1/30);
  w.advance({...cmd,rocket:true},1/30);w.pause(true);
  const save=w.exportState();expect(save.state.equipment.active).toBe(116);
  w.advance(cmd,1/30);expect(w.exportState()).toEqual(save);
  const restored=A.RaceSession.restore(save);
  for(const session of [w,restored]){
    session.pause(false);for(let i=0;i<30;i++)session.advance(cmd,1/30);
  }
  expect(restored.exportState()).toEqual(w.exportState());
  expect(w.exportState().state.equipment.cool).toBe(2996);
  save.state.equipment.cool=1;expect(()=>A.RaceSession.restore(save)).toThrow();
});
it("ermöglicht das Vorbeifahren auf der Geraden und lässt die Kurvengrenze bestehen",()=>{
  const road=flat(),p=A.Physics.parameters;
  function sprint(active,steer){
    const player=vehicle(A,"t13",{player:true,s:0,y:-4,speed:110});
    const rival=vehicle(A,"t01",{s:10,y:4,speed:110});
    const g={...S.empty(),rocket:1},s={...F.fresh(),active};
    let slip=0;
    for(let i=0;i<(steer?48:120);i++){
      player.car=F.drive(s,g,player,{throttle:1,brake:0,steer},road,p,1/120);
      rival.car=A.Physics.step(rival.car,{throttle:1,brake:0,steer:0},road,p,1/120);
      step(s,g);
      slip=Math.max(slip,player.car.understeer);
      if(player.car.hitWall)break;
    }
    return {gap:player.car.x-rival.car.x,slip};
  }
  expect(sprint(0,0).gap).toBeLessThan(0);
  expect(sprint(120,0).gap).toBeGreaterThan(0);
  expect(sprint(120,1).slip).toBeGreaterThan(sprint(0,1).slip);
});
