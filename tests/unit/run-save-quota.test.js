import {beforeAll,expect,it} from 'vitest';
import {loadArcade} from '../helpers/arcade.js';
import {runProgressFixture} from '../helpers/run-progress-fixture.js';
const clone=value=>JSON.parse(JSON.stringify(value));
let A,states;
beforeAll(()=>{A=loadArcade({race:true}).api;states=runProgressFixture();},120000);
function prepare(active,archive=[]){
 const file={version:1,kind:'roguelite-save',active:clone(active),archive:clone(archive)},values=new Map([
  [A.RunStore.key,JSON.stringify(file)],['carpet_gp_pov_game_v1','pov-preserved'],['another-game','unrelated-data']]);
 const original=values.get(A.RunStore.key),limit=original.length-1000;
 const quota=()=>{const e=Error('quota');e.name='QuotaExceededError';throw e;};
 const storage={getItem:key=>values.get(key)??null,setItem(key,value){if(value.length>limit)quota();values.set(key,value);}};
 expect(A.RunStore.load(storage).status).toBe('valid');
 return{file,values,storage,original,quota};
}
const archived=(run,id)=>({...clone(run),id});
function withoutHistory(run){const next=clone(run);if(next.campaign.weekend?.session.state.gaps)next.campaign.weekend.session.state.gaps=null;return next;}
it('rettet fertige Ergebnisse bei Quotenfehlern, ohne Identitäten, Zeiten, Route oder andere Schlüssel zu verändern',()=>{
 const active=states.finished,archive=[archived(states.finished,'run-quota-archive-0001'),archived(states.finishing,'run-quota-live-0002')],p=prepare(active,archive),before=clone(active);
 expect(A.RunStore.save(active,{storage:p.storage,now:5000})).toBe(true);
 const saved=A.RunStore.load(p.storage);expect(saved.status).toBe('valid');expect(A.RunStore.lastError).toBe('');
 expect(withoutHistory(saved.game)).toEqual(withoutHistory({...before,savedAt:5000}));
 expect(saved.game.campaign.completed).toEqual(before.campaign.completed);
 expect(saved.game.campaign.weekend.session.state.gaps.every(r=>r.points.length===1)).toBe(true);
 expect(withoutHistory(saved.archive[0])).toEqual(withoutHistory(archive[0]));
 expect(saved.archive[1]).toEqual(archive[1]);
 expect(A.RaceWeekend.restore(saved.game.campaign.weekend).snapshot()).toEqual(A.RaceWeekend.restore(active.campaign.weekend).snapshot());
 expect(active).toEqual(before);expect(p.storage.getItem('carpet_gp_pov_game_v1')).toBe('pov-preserved');expect(p.storage.getItem('another-game')).toBe('unrelated-data');
 // Known-token and ordinary saves remain usable after the compact retry.
 expect(A.RunStore.save(active,{storage:p.storage,now:6000})).toBe(true);
});
it('lässt sämtliche laufenden KI-/Aufholverläufe exakt erhalten und verkleinert nur geschlossene Archive',()=>{
 const active=states.finishing,archive=[archived(states.finished,'run-quota-archive-0003')],p=prepare(active,archive);
 expect(A.RunStore.save(active,{storage:p.storage,now:7000})).toBe(true);
 const saved=A.RunStore.load(p.storage);expect(saved.game).toEqual({...active,savedAt:7000});
 expect(saved.archive[0].campaign.completed).toEqual(archive[0].campaign.completed);
 expect(saved.archive[0].campaign.weekend.session.state.gaps.every(r=>r.points.length===1)).toBe(true);
});
it('verdichtet fertige Rennen bereits vor dem Quotenlimit',()=>{
 const p=prepare(states.finished);p.storage.setItem=(key,value)=>p.values.set(key,value);
 expect(A.RunStore.save(states.finished,{storage:p.storage,now:8000})).toBe(true);
 expect(withoutHistory(A.RunStore.load(p.storage).game)).toEqual(withoutHistory({...states.finished,savedAt:8000})); expect(A.RunStore.sizes(JSON.parse(A.RunStore.raw(p.storage))).total).toBeLessThan(p.original.length);
});
it('behält den alten Stand bei anhaltend voller oder verweigerter Speicherung und nennt die Ursache',()=>{
 const p=prepare(states.finished);p.storage.setItem=p.quota;
 expect(A.RunStore.save(states.finished,{storage:p.storage})).toBe(false);expect(A.RunStore.lastError).toContain('Browserspeicher ist voll');expect(p.storage.getItem(A.RunStore.key)).toBe(p.original);
 p.storage.setItem=()=>{const e=Error('blocked');e.name='SecurityError';throw e;};
 expect(A.RunStore.save(states.finished,{storage:p.storage})).toBe(false);expect(A.RunStore.lastError).toContain('blocked');expect(p.storage.getItem(A.RunStore.key)).toBe(p.original);
});
it('kürzt niemals eine noch laufende Sitzung, wenn keine geschlossenen Verläufe Platz freigeben können',()=>{
 const p=prepare(states.finishing);
 expect(A.RunStore.save(states.finishing,{storage:p.storage})).toBe(false);expect(A.RunStore.lastError).toContain('Browserspeicher ist voll');expect(p.storage.getItem(A.RunStore.key)).toBe(p.original);
});
it('schützt einen anderen Tab auch zwischen erstem Quotenfehler und verkleinertem Schreibversuch',()=>{
 const p=prepare(states.finished),other=p.original+' ';
 p.storage.setItem=()=>{p.values.set(A.RunStore.key,other);p.quota();};
 expect(A.RunStore.save(states.finished,{storage:p.storage})).toBe(false);expect(A.RunStore.lastError).toContain('anderen Tab');expect(p.storage.getItem(A.RunStore.key)).toBe(other);
});
it('wendet den gleichen sicheren Speicherversuch beim bestätigten Rückweg an',()=>{
 const p=prepare(states.finished),next=A.RunStore.returnToMenu(states.finished.campaign.weekend,{storage:p.storage,now:9000});
 expect(next).not.toBeNull();expect(next.campaign.completed).toEqual(states.finished.campaign.completed);expect(next.campaign.stage).toBe('interim');
 expect(next.campaign.weekend.session.state.gaps.every(r=>r.points.length===1)).toBe(true);
});
it('ersetzt ein volles lokales Run-Archiv atomar ohne Platz für einen weiteren Run',()=>{
 const p=prepare(states.finished,[archived(states.finishing,'run-quota-live-0011'),archived(states.finishing,'run-quota-live-0012')]);
 const next=A.RogueliteRun.create({id:'run-fresh-start-0001',seed:42,driverId:'d012',difficulty:'beginner'});
 const S=A.RunStore;
 expect(S.replace(next,p.original,{storage:{...p.storage,setItem:p.quota}})).toBe(false);
 expect(S.raw(p.storage)).toBe(p.original);
 expect(S.replace(next,p.original,{storage:p.storage})).toBe(true);
 const saved=S.load(p.storage);
 expect(saved.game.id).toBe(next.id);
 expect(saved.archive).toEqual([]);
 expect(p.storage.getItem('another-game')).toBe('unrelated-data');
 expect(S.replace(next,p.original,{storage:p.storage})).toBe(false);
});
it('sichert verschachteltes Qualifying mit und ohne abgeschlossenes Archiv',()=>{
 const R=A.RogueliteRun,S=A.RunStore;
 const first=R.create({id:'run-qualifying-0001',seed:42,driverId:'d012',difficulty:'beginner'});
 const run=R.beginRace(R.chooseAbility(first,first.startOffers[0]));
 const weekend=A.RunWeekend.create(run);
 weekend.startQualifying();
 const live=R.capture(run,weekend.exportState());
 for(const history of [[],[states.finished]]){
  const p=prepare(run,history);
  p.storage.setItem=(key,value)=>p.values.set(key,value);
  expect(S.save(live,{storage:p.storage})).toBe(true);
  expect(S.load(p.storage).game.campaign.weekend).toEqual(live.campaign.weekend);
  expect(S.sizes(S.inspect(S.raw(p.storage))).checkpoint).toBeGreaterThan(100);
 }
});
