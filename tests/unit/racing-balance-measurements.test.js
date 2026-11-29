import{it,expect}from'vitest';
import{readFileSync}from'node:fs';
import{execFileSync}from'node:child_process';
import{createHash}from'node:crypto';
import{gunzipSync}from'node:zlib';
import{loadArcade}from'../helpers/arcade.js';
const read=name=>JSON.parse(gunzipSync(readFileSync(new URL('../../docs/racing-balance-v3/'+name+'.json.gz',import.meta.url)))),
 summary=()=>JSON.parse(readFileSync(new URL('../../docs/racing-balance-v3/summary.json',import.meta.url))),key=r=>[r.trackId,r.seed,r.condition].join(':');
it('belegt 64 vollständige reale Vergleichswochenenden mit richtigen Fahrern, Standardrunden und eingefrorenen Quellen',()=>{
 const{api:A}=loadArcade({race:true}),before=read('before'),after=read('after');
 for(const[data,version]of[[before,3],[after,5]]){expect(data.driverModel).toBe(version);expect(data.version).toBe(2);expect(data.weekends).toHaveLength(32);expect(new Set(data.weekends.map(key)).size).toBe(32);
  for(const[file,hash]of Object.entries(data.hashes))expect(createHash('sha256').update(execFileSync('git',['show',data.sourceCommit+':src/'+file+'.js'])).digest('hex')).toBe(hash);
  for(const r of data.weekends){expect(r.laps).toBe(A.RaceFormats.get(r.trackId).laps);expect(r.qualifying).toHaveLength(13);expect(r.order).toHaveLength(13);expect(new Set(r.order.map(e=>e.id)).size).toBe(13);
   for(const[i,e]of r.order.entries()){expect(e.position).toBe(i+1);expect(e.completed).toBe(r.laps);expect(e.finishTime).toBeGreaterThan(0);expect(e.driverId).toBe(r.lineup[e.id]);expect(r.drivers[e.id].laps).toHaveLength(r.laps);}
   for(const e of r.qualifying){expect(e.bestLap).toBeGreaterThan(0);expect(e.driverId).toBe(r.lineup[e.id]);}
  }
 }
 expect(before.teams).toEqual(after.teams);for(const b of before.weekends)expect(after.weekends.find(a=>key(a)===key(b)).lineup).toEqual(b.lineup);
});
it('erhält alle 104 technischen V2-Messungen exakt statt die Leistungsstreuung erneut zu erhöhen',()=>{
 const technical=read('technical'),old=JSON.parse(gunzipSync(readFileSync(new URL('../../docs/vehicle-balance-v2/solo-v2.json.gz',import.meta.url))));
 expect(technical.solos).toEqual(old.solos);expect(technical.teams).toEqual(old.teams);expect(technical.solos).toHaveLength(104);
 const times=technical.solos.filter(r=>r.trackId==='bahrain').map(r=>r.measuredLap);expect(Math.max(...times)-Math.min(...times)).toBeCloseTo(.5638774843,9);
});
it('isoliert Konstanz in echten Fahrten und weist die menschlichen Referenzplätze aus tatsächlichen Gegnerzeiten nach',()=>{
 const s=summary(),after=read('after'),controls=read('controls');expect(controls.controls.map(c=>c.controlConsistency)).toEqual([100,90,65,42]);
 for(const control of controls.controls){expect(control.version).toBe(5);expect(control.rows).toHaveLength(3);for(const row of control.rows){expect(row.id).toBe('d035');expect(row.attributes.consistency).toBe(control.controlConsistency);expect(row.race.laps).toHaveLength(8);}}
 const stable=s.controls.find(c=>c.consistency===90),variable=s.controls.find(c=>c.consistency===42);expect(variable.sd).toBeGreaterThan(stable.sd*3);
 for(const r of s.references.after){const actual=after.weekends.find(w=>w.trackId==='bahrain'&&w.seed===r.seed&&w.condition===r.condition);
  expect(r.qualifying.rank).toBe(1+actual.qualifying.filter(e=>e.id!=='t13'&&e.bestLap<32.635).length);
  expect(r.race.rank).toBe(1+actual.order.filter(e=>e.id!=='t13'&&e.finishTime<260.773).length);
  expect(r.qualifying.rank).toBeGreaterThan(2);expect(r.race.rank).toBeGreaterThan(1);
 }
 // These are fixed measured references, not an engine rule assigning P9/P10.
 expect(s.references.after.some(r=>r.race.rank<8)).toBe(true); // documented remaining calibration gap
});
it('behält alle 39 Fahrer und zeigt bessere Feldnähe samt ungünstigen Befunden unverändert in den Rohdaten',()=>{
 const before=read('solo-before'),after=read('solo-after'),s=summary();expect(before.rows).toHaveLength(117);expect(after.rows).toHaveLength(117);
 expect(new Set(after.rows.map(r=>r.id)).size).toBe(39);expect(new Set(after.rows.map(r=>r.id+':'+r.seed)).size).toBe(117);
 const b=s.tracks.find(t=>t.id==='bahrain');expect(b.after.lateAlone).toBeLessThan(b.before.lateAlone);expect(b.after.p1p13).toBeLessThan(b.before.p1p13);expect(b.after.contacts).toBeLessThan(b.before.contacts);
 // Do not hide that wide lines produce more offroad samples or that total
 // passes need not rise merely because late fights and field density improve.
 expect(s.aggregate.after.offroad).toBeGreaterThan(s.aggregate.before.offroad);
 expect(s.aggregate.totals.after.passes).toBeLessThan(s.aggregate.totals.before.passes);
});
