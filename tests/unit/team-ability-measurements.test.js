import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
const read=n=>JSON.parse(readFileSync('docs/team-abilities/'+n+'.json'));
it('bindet 16 vollständige native Wochenenden an den veröffentlichten PR64-Stand und die tatsächlich gemessenen neuen Quellen',()=>{
 const a=read('before'),b=read('after');expect(a.weekends).toHaveLength(8);expect(b.weekends).toHaveLength(8);expect(a.abilityMode).toBe('off');expect(b.abilityMode).toBe('on');
 for(const r of[a,b])for(const[file,hash]of Object.entries(r.hashes)){const source=execFileSync('git',['show',(r===a?a.baseCommit:'0a1489a1d0c70b980dc9c0c47565fc43be250c79')+':src/'+file+'.js']);expect(createHash('sha256').update(source).digest('hex')).toBe(hash);}
 for(const r of[a,b])for(const w of r.weekends){expect(w.qualifying).toHaveLength(13);expect(w.order).toHaveLength(13);expect(w.order.every(e=>Number.isFinite(e.finishTime))).toBe(true);expect(w.qualifying.every(e=>Number.isFinite(e.bestLap))).toBe(true);}
});
it('belegt neutrale Informations-/Strategie-KI im isolierten Qualifying sowie echte situative Aktivierungen',()=>{
 const a=read('before'),b=read('after');
 for(const w of b.weekends){const old=a.weekends.find(r=>r.trackId===w.trackId&&r.seed===w.seed);for(const id of ['t01','t02','t03','t04','t05','t08','t09','t11','t12','t13'])expect(w.qualifying.find(e=>e.id===id).bestLap).toBe(old.qualifying.find(e=>e.id===id).bestLap);
  for(const id of ['t01','t02','t03','t05','t09','t13'])expect(w.abilityStates.find(e=>e.id===id).state.activeSeconds).toBe(0);
 }
 for(const id of ['t04','t06','t07','t08','t10','t11','t12'])expect(b.weekends.some(w=>w.abilityStates.find(e=>e.id===id).state.activeSeconds>0)).toBe(true);
});
