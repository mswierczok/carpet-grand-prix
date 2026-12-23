import {beforeAll,it,expect} from 'vitest';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {loadArcade} from '../helpers/arcade.js';
import {flat,vehicle,clone,futureTeamRun} from '../helpers/team-abilities.js';
let A,p;beforeAll(()=>{A=loadArcade({race:true}).api;p=A.VehiclePerformance.get('t13',A.VehiclePerformance.current.campaign).parameters;});
const gas={throttle:1,brake:0,steer:0};
function step(e,others=[],input=gas,surface=flat(),time=10,dt=1/120){return A.TeamAbilityRacing.prepare(e,[e,...others],input,surface,p,time,dt);}
it('definiert 13 eindeutige versionierte Fähigkeiten und erlaubt der KI ausschließlich Rennwirkungen',()=>{
 const T=A.TeamAbilities;expect(T.all).toHaveLength(13);expect(new Set(T.all.map(a=>a.id)).size).toBe(13);
 expect(T.all.filter(a=>a.permission.ai).map(a=>a.teamId)).toEqual(['t04','t06','t07','t08','t10','t11','t12']);
 expect(T.all.every(a=>a.version===1&&Object.isFrozen(a.values))).toBe(true);
 for(const name of ['src/racing/run-progression.js','src/data/driver-attributes.js','src/data/campaign-config.js','src/data/arcade-roster.js','src/data/arcade-tracks.js'])expect(readFileSync(name)).toEqual(execFileSync('git',['show','949b4f4a976972682e30ce37400305185bc3137d:'+name]));
});
it('Bellarossa reduziert seitliche Korrektur um 30 %, mit derselben Regel für Spieler und KI',()=>{
 const s=flat(),a=vehicle(A,'t04').car,b={...vehicle(A,'t08',{y:4.5}).car,vy:-2};
 const normal=A.VehicleContacts.resolve([a,b],[a,b],s,p),effects={shares:(x,y,n)=>A.TeamAbilityRacing.collisionShares(x,y,n,'t04','t08')},wall=A.VehicleContacts.resolve([a,b],[a,b],s,p,0,effects);
 expect(Math.abs(wall.cars[0].y-a.y)).toBeCloseTo(Math.abs(normal.cars[0].y-a.y)*.7,12);expect(wall.contacts[0].ability).toBe(true);
 expect(A.VehicleContacts.overlap(...wall.cars,p)).toBeNull();expect(Math.max(...wall.cars.map(c=>c.speed))).toBeLessThan(75);
 const front={...b,x:10,y:0};expect(A.TeamAbilityRacing.collisionShares(a,front,{x:1,y:0},'t04','t08')).toBeNull();
 expect(A.TeamAbilityRacing.collisionShares({...a,hitWall:true},b,{x:0,y:1},'t04','t08')).toBeNull();
 expect(A.TeamAbilityRacing.collisionShares({...a,offroad:true},b,{x:0,y:1},'t04','t08')).toBeNull();
 const h=vehicle(A,'t04',{player:true}),ai=vehicle(A,'t04');expect(step(h).parameters).toBe(p);expect(step(ai).parameters).toBe(p);
});
it('Bellarossa fällt bei fehlendem Platz auf die sichere Standardauflösung zurück',()=>{
 const s=flat(),a=vehicle(A,'t04',{y:34}).car,b=vehicle(A,'t08',{y:38.5}).car;
 const result=A.VehicleContacts.resolve([a,b],[a,b],s,p,0,{shares:(a,b,n)=>A.TeamAbilityRacing.collisionShares(a,b,n,'t04','t08')});
 expect(result.cars.every(c=>Number.isFinite(c.x)&&Number.isFinite(c.y)&&Number.isFinite(c.vx))).toBe(true);
});
it('Orange benötigt eine echte langsame enge Kurve mit passendem großen Lenkeinschlag',()=>{
 const e=vehicle(A,'t06',{speed:45});expect(step(e,[],{...gas,steer:1},flat(.014)).parameters.steerResponse).toBeCloseTo(p.steerResponse*1.03);
 for(const [surface,speed,steer]of [[flat(),45,1],[flat(.014),80,1],[flat(.014),45,-1],[flat(.014),45,.1]]){e.car.longitudinalSpeed=speed;expect(step(e,[],{...gas,steer},surface).parameters).toBe(p);}
});
it('Ragos verlangt zwei ausreichend durchfahrene entgegengesetzte schnelle Kurven und speichert den Cooldown',()=>{
 const e=vehicle(A,'t07',{speed:80}),s=flat(.006);let time=10;
 for(let i=0;i<30;i++){e.car.s=i;e.car.x=i;step(e,[],{...gas,steer:1},s,time+=.02,.02);}
 const other=flat(-.006);let result;
 for(let i=30;i<60;i++){e.car.s=i;e.car.x=i;result=step(e,[],{...gas,steer:-1},other,time+=.02,.02);}
 expect(e.ability.activations).toBe(1);expect(result.parameters.maxLateralAcceleration).toBeCloseTo(p.maxLateralAcceleration*1.01);
 const restored=clone(e.ability);A.TeamAbilityRacing.validateState(restored);expect(restored.cooldownUntil).toBeGreaterThan(restored.activeUntil);
 expect(step(vehicle(A,'t07'),[],{...gas,steer:1},flat()).parameters).toBe(p);
 expect(step(e,[],{...gas,steer:-1},other,e.ability.activeUntil+.01).parameters).toBe(p);
});
it('Mugan erhält nur beim Beschleunigen hinter einem realen lokalen Gegner den Motorbonus',()=>{
 const e=vehicle(A,'t08'),front=vehicle(A,'t01',{s:40});expect(step(e,[front]).parameters.acceleration).toBeCloseTo(p.acceleration*1.015);
 for(const bad of [{...front,car:{...front.car,s:-40,x:-40}},{...front,car:{...front.car,s:400,x:40}},{...front,car:{...front.car,elevation:15}},{...front,finishTime:20}])expect(step(e,[bad]).parameters).toBe(p);
 expect(step(e,[front],{...gas,throttle:0}).parameters).toBe(p);e.car.longitudinalSpeed=0;expect(step(e,[front]).parameters).toBe(p);
});
it('Panther braucht echte Bremsdauer, Verzögerung und Kurvenbezug; Antippen auf Geraden reicht nicht',()=>{
 const e=vehicle(A,'t10',{speed:80}),s=flat(.006);let t=10;
 for(let i=0;i<30;i++){e.car.longitudinalSpeed=80-i*.5;step(e,[],{throttle:0,brake:1,steer:1},s,t+=1/120);}
 const boosted=step(e,[],gas,s,t+=1/120);expect(boosted.parameters.acceleration).toBeCloseTo(p.acceleration*1.02);expect(e.ability.activations).toBe(1);
 expect(step(e,[],gas,s,e.ability.activeUntil+.01).parameters).toBe(p);
 const tapping=vehicle(A,'t10',{speed:80});step(tapping,[],{throttle:0,brake:1,steer:0},flat(),10,.01);tapping.car.longitudinalSpeed=79;expect(step(tapping,[],gas,flat(),10.02).parameters).toBe(p);
});
it('Rivage verstärkt nur gültigen nativen Windschatten und erhöht weder Motor noch Basis-Topspeed',()=>{
 const e=vehicle(A,'t11',{speed:100}),other=vehicle(A,'t08',{s:25,speed:100});expect(step(e,[other]).wakeGain).toBe(1);
 e.slipstream=A.Slipstream.update([e,other],flat(),p,.1)[0];expect(e.slipstream.strength).toBeGreaterThan(0);expect(step(e,[other]).wakeGain).toBe(1.25);
 expect(step(e,[other]).parameters).toBe(p);e.slipstream=A.Slipstream.empty();expect(step(e,[other]).wakeGain).toBe(1);
 const car={...e.car,vx:p.maxSpeed,longitudinalSpeed:p.maxSpeed,speed:p.maxSpeed};let normal=car,pirate=car;
 for(let i=0;i<600;i++){normal=A.Physics.step(normal,gas,flat(),p,1/120,{strength:1});pirate=A.Physics.step(pirate,gas,flat(),p,1/120,{strength:1,abilityGain:1.25});}
 expect(pirate.speed).toBeGreaterThan(normal.speed);expect(pirate.speed*p.metersPerUnit*3.6).toBeLessThanOrEqual(p.maxSpeed*p.metersPerUnit*3.6+6.251);
});
it('Vespera wirkt nur beim wirklichen Nebeneinanderfahren auf derselben Strecke',()=>{
 const e=vehicle(A,'t12'),side=vehicle(A,'t03',{s:1,y:6});const x=step(e,[side]);expect(x.parameters.acceleration).toBeCloseTo(p.acceleration*1.01);expect(x.parameters.steerResponse).toBeCloseTo(p.steerResponse*1.015);
 expect(step(e,[{...side,car:{...side.car,s:1000}}]).parameters).toBe(p);expect(step(e,[{...side,car:{...side.car,elevation:8}}]).parameters).toBe(p);expect(step(e,[]).parameters).toBe(p);
});
it('Vauclair liest die tatsächliche geplante KI-Linie statt erfundener Vorhersagen',()=>{
 const e=vehicle(A,'t01',{player:true}),o=vehicle(A,'t08',{s:40});expect(A.TeamAbilityRacing.hint(e,[e,o],flat(),p)).toBe('Hält die Ideallinie');
 o.driver.lane=8;expect(A.TeamAbilityRacing.hint(e,[e,o],flat(),p)).toBe('Plant eine Linie rechts');
 expect(step(e,[o]).parameters).toBe(p);expect(A.TeamAbilityRacing.hint({...e,player:false},[e,o],flat(),p)).toBeNull();
});
it('Falkenheim misst vorab festgelegten Sektor 2; Kontakt führt zu keiner Zusatzbelohnung',()=>{
 for(const dirty of[false,true]){const e=vehicle(A,'t03',{player:true});e.ability=A.TeamAbilityRacing.fresh(true);e.timing={nextGate:2};A.TeamAbilityRacing.observe(e,{nextGate:1},false);expect(e.ability.challenge).toBe('tracking');e.car.hitCar=dirty;e.timing={nextGate:0};A.TeamAbilityRacing.observe(e,{nextGate:2},false);expect(e.ability.challenge).toBe(dirty?'failed':'passed');}
 const e=vehicle(A,'t03');e.ability=A.TeamAbilityRacing.fresh(true);e.timing={nextGate:2};A.TeamAbilityRacing.observe(e,{nextGate:1},true);expect(e.ability.challenge).toBe('waiting');
});
it('Lincoln speichert deterministisch genau einen zusätzlichen Spieler-Angebotsplatz, ohne KI-Inventar',()=>{
 const r=futureTeamRun(A,'t09'),base=futureTeamRun(A,"t13");for(const id of Object.keys(r.eventContents))expect(r.eventContents[id].offers.length).toBe(base.eventContents[id].offers.length+1);
 expect(A.RogueliteRun.validate(clone(r))).toEqual(r);expect(step(vehicle(A,'t09')).parameters).toBe(p);
});
it('Eisenbach verstärkt nur erlaubte Bonuswerte einmalig, niemals Basisleistung',()=>{
 const u={id:'unit-motor',technical:true,labEligible:true,effects:[{kind:'stat',stat:'acceleration',bonus:.03}]},x=A.TeamAbilityStrategy.enhanceUpgrade(u,{player:true,teamId:'t05'});
 expect(x.effects[0].bonus).toBeCloseTo(.033);expect(A.TeamAbilityStrategy.enhanceUpgrade(x,{player:true,teamId:'t05'})).toEqual(x);expect(u.effects[0].bonus).toBe(.03);
 expect(A.TeamAbilityStrategy.enhanceUpgrade({...u,labEligible:false},{player:true,teamId:'t05'}).effects[0].bonus).toBe(.03);expect(step(vehicle(A,'t05')).parameters).toBe(p);
});
const offer=()=>({version:1,id:'unit-offer',kind:'items',consumed:false,items:[
 {id:'unit-motor',name:'Testmotor',hybridCompatible:true,effects:[{kind:'stat',stat:'acceleration',bonus:.04}]},
 {id:'unit-brake',name:'Testbremse',hybridCompatible:true,effects:[{kind:'stat',stat:'braking',bonus:.06}]},
 {id:'unit-tire',name:'Testreifen',hybridCompatible:true,effects:[{kind:'stat',stat:'grip',bonus:.05}]},]});
it('Alderwick kombiniert genau zwei Komponenten zu einem wirksamen 70%-Hybrid und verbraucht eine Run-Nutzung',()=>{
 const state={version:1,used:false,receipt:null,inventory:[]},o=offer(),out=A.TeamAbilityStrategy.constructHybrid(state,o,['unit-motor','unit-tire'],{player:true,teamId:'t02'});
 expect(out.state.inventory).toHaveLength(1);expect(out.state.inventory[0].effects.map(e=>e.bonus)).toEqual([.04*.7,.05*.7]);expect(out.offer.consumed).toBe(true);expect(state.used).toBe(false);expect(o.consumed).toBe(false);
 const loaded=A.TeamAbilityStrategy.validateConstruction(clone(out.state));expect(loaded).toEqual(out.state);expect(()=>A.TeamAbilityStrategy.constructHybrid(loaded,o,['unit-motor','unit-brake'],{player:true,teamId:'t02'})).toThrow();
 const base=p,mods={acceleration:1,topSpeed:1,braking:1,handling:1,grip:1,highSpeedGrip:0};for(const e of loaded.inventory[0].effects)mods[e.stat]+=e.bonus;
 const developed=A.VehiclePerformance.develop(A.VehiclePerformance.get('t13',A.VehiclePerformance.current.campaign),mods);expect(developed.parameters.acceleration).toBeCloseTo(base.acceleration*1.028);expect(developed.parameters.maxLateralAcceleration).toBeCloseTo(base.maxLateralAcceleration*1.035);
 expect(step(vehicle(A,'t02')).parameters).toBe(p);
});
it('Alderwick lehnt fremde Angebote, doppelte Komponenten und undefinierte komplexe Effekte ab',()=>{
 for(const ids of [['unit-motor','unit-motor'],['unit-motor','unknown'],['unit-motor']])expect(()=>A.TeamAbilityStrategy.combine(offer(),ids)).toThrow();
 const mixed=offer();mixed.items[2].hybridCompatible=false;expect(A.TeamAbilityStrategy.combine(mixed,['unit-motor','unit-brake']).effects).toHaveLength(2);expect(()=>A.TeamAbilityStrategy.combine(mixed,['unit-motor','unit-tire'])).toThrow();
 const complex=offer();complex.items[0].effects=[{kind:'chance',chance:.2,duration:3}];expect(()=>A.TeamAbilityStrategy.combine(complex,['unit-motor','unit-brake'])).toThrow();
 const doubled=A.TeamAbilityStrategy.constructHybrid({version:1,used:false,receipt:null,inventory:[]},offer(),['unit-motor','unit-tire'],{player:true,teamId:'t02'}).state;doubled.inventory.push(offer().items[0]);expect(()=>A.TeamAbilityStrategy.validateConstruction(doubled)).toThrow();
 const falseReceipt=A.TeamAbilityStrategy.constructHybrid({version:1,used:false,receipt:null,inventory:[]},offer(),['unit-motor','unit-tire'],{player:true,teamId:'t02'}).state;falseReceipt.inventory[0].effects[0].bonus=.04;expect(()=>A.TeamAbilityStrategy.validateConstruction(falseReceipt)).toThrow();
});
it('strategische Fähigkeiten geben KI-Fahrzeugen und unveränderten manuellen Eingaben keinen Ersatzbonus',()=>{
 for(const id of ['t01','t02','t03','t05','t09','t13'])for(const player of[false,true])expect(step(vehicle(A,id,{player})).parameters).toBe(p);
});

it('verweigert strategische Transaktionen für KI ausdrücklich',()=>{expect(()=>A.TeamAbilityStrategy.constructHybrid({version:1,used:false,receipt:null,inventory:[]},offer(),['unit-motor','unit-tire'],{player:false,teamId:'t02'})).toThrow();expect(()=>A.TeamAbilityStrategy.enhanceUpgrade({id:'motor',effects:[]},{player:false,teamId:'t05'})).toThrow();});
it('begrenzt seitliche Kontaktimpulse auch bei wechselnden Annäherungsgeschwindigkeiten',()=>{
 for(const aSpeed of [-12,-6,0,6,12])for(const bSpeed of[-12,-6,0,6,12]){
  const a={...vehicle(A,'t04').car,vy:aSpeed,speed:Math.hypot(70,aSpeed)},b={...vehicle(A,'t08',{y:4.5}).car,vy:bSpeed,speed:Math.hypot(70,bSpeed)};
  const x=A.VehicleContacts.resolve([a,b],[a,b],flat(),p,0,{shares:(a,b,n)=>A.TeamAbilityRacing.collisionShares(a,b,n,'t04','t08')});
  expect(x.cars.every(c=>Number.isFinite(c.speed)&&c.speed<=Math.max(a.speed,b.speed)+1e-10)).toBe(true);expect(A.VehicleContacts.overlap(...x.cars,p)).toBeNull();
 }
});
