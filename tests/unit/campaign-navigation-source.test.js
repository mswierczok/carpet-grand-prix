import {it,expect} from 'vitest';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {loadArcade} from '../helpers/arcade.js';
it('kann unveränderte Messquellen vor Einführung der Navigation weiterhin laden und exakt gleich initialisieren',()=>{
 const root=mkdtempSync(join(tmpdir(),'cgp-navigation-old-source-')),base='57844a7881e55d9dd04cf7c96b0786f48e1a5005';
 try{
  const files=execFileSync('git',['ls-tree','-r','--name-only',base,'--','src'],{encoding:'utf8'}).trim().split('\n').filter(p=>p.endsWith('.js'));
  for(const file of files){const path=join(root,file);mkdirSync(dirname(path),{recursive:true});writeFileSync(path,execFileSync('git',['show',base+':'+file],{maxBuffer:8*1024*1024}));}
  const old=loadArcade({race:true,sourceRoot:pathToFileURL(root+'/')}).api,current=loadArcade({race:true}).api;
  expect(old.CampaignNavigation).toBeUndefined();expect(current.CampaignNavigation).toBeDefined();
  for(const A of[old,current])expect(A.DriverPersonalities.version).toBe(5);
  const weekend=(A,laps,circuit)=>A.RaceWeekend.create(A.TrackCatalog.get('bahrain'),{playerTeam:'t13',laps,...(circuit?{circuit}:{})}).exportState();
  const saved=weekend(old);
  expect(weekend(current).config.laps).toBe(3);
  expect(weekend(current,saved.config.laps,1)).toEqual(saved);
  expect(current.RaceWeekend.restore(saved).exportState()).toEqual(saved);
 }finally{rmSync(root,{recursive:true,force:true});}
});
