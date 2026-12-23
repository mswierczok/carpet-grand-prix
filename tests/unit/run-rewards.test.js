import {it,expect} from "vitest";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {loadArcade} from "../helpers/arcade.js";
import {futureTeamRun} from "../helpers/team-abilities.js";
const {api:A}=loadArcade({race:true}), R=A.RogueliteRun, B=A.RunRewards;
const reload=active=>A.RunStore.inspect(JSON.stringify({version:1,kind:"roguelite-save",active,archive:[]})).active;

it("liest den unveränderten Format-2-Export mit Testangeboten und nativem V1-Deskriptor",()=>{
  const text=readFileSync("tests/fixtures/format2-before-items.json","utf8");
  const old=A.RunStore.inspect(text).active;
  expect(old.version).toBe(2);
  expect(old.eventContents).toEqual(A.RunMap.generate(old.seed).events);
  expect(JSON.stringify(A.RunStore.inspect(text))).toBe(text);
  expect(A.RunWeekend.create(R.beginRace(old)).exportState().config.teamAbilities.version).toBe(1);
});

it("zieht stabil drei oder vier verschiedene Angebote, ohne Komponenten entlang der Route zu wiederholen",()=>{
  expect(A.TeamAbilities.all.every(a=>A.TeamAbilities.current(a.id).status==="implemented")).toBe(true);
  const seen=new Set();
  for(const team of ["t13","t09"])for(let seed=0;seed<48;seed++){
    const run=futureTeamRun(A,team);
    run.seed=seed;
    const events=B.events(run);
    expect(B.events(JSON.parse(JSON.stringify(run)))).toEqual(events);
    const check=(id,used)=>{
      const next=new Set(used);
      if(events[id]){
        const ids=events[id].offers.map(o=>o.id);
        expect(new Set(ids).size).toBe(team==="t09"?4:3);
        for(const value of ids){expect(used.has(value)).toBe(false);next.add(value);seen.add(value);}
      }
      for(const child of A.RunMap.outgoing(id))check(child,next);
    };
    check("bahrain",new Set());
  }
  expect([...seen].sort()).toEqual(B.catalog.map(i=>i.id).sort());
});

let samples;
for(const item of B.catalog)it(item.id+" wirkt im nativen Rennen und Qualifying",()=>{
  samples??=JSON.parse(execFileSync(process.execPath,["tests/helpers/reward-profiles.js"],{encoding:"utf8"}));
  const {grids,build}=samples.find(r=>r.id===item.id);
  const base=A.VehiclePerformance.get("t13",A.VehiclePerformance.current.campaign);
  const fields={acceleration:"acceleration",topSpeed:"maxSpeed",braking:"braking",handling:"steerResponse",grip:"maxLateralAcceleration"};
  expect(grids).toHaveLength(2);
  for(const entries of grids){
    expect(entries).toHaveLength(13);
    const player=entries.find(e=>e.player).parameters;
    for(const {stat,bonus} of item.effects){
      expect(player[fields[stat]]).toBeCloseTo(base.parameters[fields[stat]]*(1+bonus),10);
      expect(player[fields[stat]]).not.toBe(base.parameters[fields[stat]]);
    }
    for(const e of entries.filter(e=>!e.player)){
      expect(e.development).toEqual(A.RunProgression.get({version:1,level:2}).development);
      expect(e.inventory).toBe(false);
    }
  }
  if(item.type==="deal")expect(item.effects.some(e=>e.bonus<0)).toBe(true);
  if(item.type==="recruitment")expect(build.crew[0].role).toBeTruthy();
  if(item.type==="service")expect(Object.values(B.totals(build,"england")).every(n=>!n)).toBe(true);
});

for(const team of ["t02","t05","t09"])it(team+" erhält nach drei echten Runden genau eine wirksame, gesicherte Auswahl",()=>{
  const {run}=JSON.parse(execFileSync(process.execPath,["tests/helpers/team-ability-challenge.js",team],{encoding:"utf8",maxBuffer:8*1024*1024}));
  expect(run.campaign.weekend.config.laps).toBe(3);
  const ids=run.eventContents["event-a"].offers.map(o=>o.id);
  const choice=team==="t02"?["injection","brakes"]:team==="t05"?"brakes":ids[3];
  expect(()=>R.completeEvent(run,["brakes","brakes"])).toThrow();
  expect(()=>R.completeEvent(run,"warm")).toThrow();
  const next=reload(R.completeEvent(reload(run),choice));
  expect(next.build.items).toHaveLength(1);
  expect(()=>R.completeEvent(next,ids[0])).toThrow();
  expect(R.compatibleProgress(run,next)).toBe(true);
  expect(R.compatibleProgress(next,run)).toBe(false);
  const corrupt=structuredClone(next);
  corrupt.build.items[0].effects[0].bonus+=.001;
  expect(()=>reload(corrupt)).toThrow();
  const w=A.RunWeekend.create(R.beginRace(next));
  const stats=w.exportState().config.teamAbilities.itemUpgrades;
  if(team==="t02"){
    expect(stats.braking).toBeCloseTo(.014);
    expect(stats.acceleration).toBeCloseTo(.0105);
    expect(next.teamAbility.state.constructor.used).toBe(true);
    const fake=structuredClone(next);
    fake.teamAbility.state.constructor.used=false;
    expect(()=>reload(fake)).toThrow();
    expect(()=>B.replay({...next,decisions:[...next.decisions,{nodeId:"event-f",choiceId:next.eventContents["event-f"].offers.slice(0,2).map(i=>i.id)}]})).toThrow();
  }
  if(team==="t05")expect(stats.braking).toBeCloseTo(.022);
  if(team==="t09")expect(next.build.items[0].id).toBe(ids[3]);
  const parameters=w.parameters;
  w.startQualifying();
  w.pause(true);
  const captured=reload(R.capture(R.beginRace(next),w.exportState()));
  const restored=A.RunWeekend.create(captured);
  expect(restored.snapshot().entries.find(e=>e.player).performance.parameters).toEqual(parameters);
  expect(restored.exportState()).toEqual(w.exportState());
},180000);

it("verknüpft die Drei-Runden-Messungen mit der aktiven Entwicklung und echten Auslösungen",()=>{
  const read=name=>JSON.parse(readFileSync("docs/team-abilities/"+name+"-v2.json","utf8"));
  const campaign=read("campaign"),bare=read("bare"),items=read("items");
  const rewards=["injection","lea","tune"].map(id=>B.catalog.find(item=>item.id===id));
  for(const [i,row] of campaign.results.entries()){
    const expected=B.totals({items:rewards.slice(0,i),crew:[]},row.track);
    for(const stat of Object.keys(expected))expect(row.ability.itemUpgrades[stat]).toBeCloseTo(expected[stat],12);
    expect(row.ability.playerUpgrades.acceleration).toBeCloseTo(i*.0075);
    expect(items.results[i].ability.itemUpgrades).toEqual(expected);
    for(const variant of [campaign,bare,items]){
      const sample=variant.results[i];
      expect(sample).toMatchObject({level:i+1,track:row.track,laps:3,team:"t13"});
      expect(sample.time).toBeGreaterThanOrEqual(sample.winner);
      expect(sample.qualifying).toBeGreaterThan(0);
      expect(Object.keys(sample.activations)).toHaveLength(13);
    }
  }
  expect(campaign.results).toHaveLength(4);
  for(const ability of A.TeamAbilities.all){
    expect(campaign.results.some(row=>row.activations[ability.teamId]>0)).toBe(ability.permission.ai);
  }
  expect(read("oracle").defense.sort()).toEqual(["Verteidigt außen","Verteidigt innen"]);
});
