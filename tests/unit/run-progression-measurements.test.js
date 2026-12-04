import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {loadArcade} from '../helpers/arcade.js';
const read=name=>JSON.parse(readFileSync('docs/roguelite-progression/'+name+'.json')),
 names=['baseline','levels-a','levels-b','skill-control','technical-control','korea-technical-control','natural-control','normal-control','hard-control'];
it('bindet 111 vollständige native Wochenenden an den unveränderten Ausgangsstand und gemessenen Quellcode',()=>{
 const all=names.map(read),base=all[0],{api:A}=loadArcade({race:true});expect(all.reduce((n,r)=>n+r.weekends.length,0)).toBe(111);
 for(const [file,hash]of Object.entries(base.hashes))expect(createHash('sha256').update(execFileSync('git',['show',base.baseCommit+':src/'+file+'.js'])).digest('hex')).toBe(hash);
 for(const report of all.slice(1))for(const [file,hash]of Object.entries(report.hashes))expect(createHash('sha256').update(execFileSync('git',['show','949b4f4a976972682e30ce37400305185bc3137d:src/'+file+'.js'])).digest('hex')).toBe(hash);
 for(const report of all)for(const row of report.weekends){expect(row.order).toHaveLength(13);expect(row.qualifying).toHaveLength(13);expect(row.laps).toBe(A.RaceFormats.get(row.trackId).laps);
  expect(new Set(row.order.map(e=>e.id)).size).toBe(13);expect(row.order.every(e=>Number.isFinite(e.finishTime)&&e.finishTime>0)).toBe(true);expect(row.qualifying.every(e=>Number.isFinite(e.bestLap)&&e.bestLap>0)).toBe(true);
  if(report!==base)expect(row.contacts.every(c=>c.pair.length===2&&c.pair[0]!==c.pair[1]&&c.pair.every(id=>row.lineup[id]))).toBe(true);
  expect(row.order.map(e=>e.driverId)).toEqual(row.order.map(e=>row.lineup[e.id]));
 }
});
it('reproduziert alle 16 bisherigen Wochenenden exakt auf Level 1, nicht nur eine Bestzeit',()=>{
 const base=read('baseline'),rows=[...read('levels-a').weekends,...read('levels-b').weekends];
 const normalize=row=>{const x=structuredClone(row);delete x.level;x.contacts=x.contacts.map(c=>({time:c.time}));return x;};
 for(const old of base.weekends){const next=rows.find(r=>r.trackId===old.trackId&&r.seed===old.seed&&r.level===1);expect(normalize(next)).toEqual(normalize(old));}
});
it('zeigt auf allen tatsächlich eingesetzten Stufen höhere Feldpace und strengere Ergebnisgrenzen bei erhaltener Feldspanne',()=>{
 const summary=read('summary');expect(summary.tracks).toHaveLength(8);
 for(const track of summary.tracks){const now=track.levels[track.level],before=track.baseline;
  if(track.level===1){expect(now).toEqual(before);continue;}
  expect(now.qMean).toBeLessThan(before.qMean);expect(now.raceMean).toBeLessThan(before.raceMean);expect(now.cutTime).toBeLessThan(before.cutTime);expect(now.qCutTime).toBeLessThan(before.qCutTime);expect(now.aiSpan).toBeLessThan(20);
 }
});
