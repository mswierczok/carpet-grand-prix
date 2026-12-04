import {it,expect,beforeAll} from 'vitest';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {loadArcade} from '../helpers/arcade.js';
let A,samples;beforeAll(()=>{A=loadArcade({race:true}).api;samples=JSON.parse(execFileSync(process.execPath,['tests/helpers/team-ability-samples.js'],{encoding:'utf8',maxBuffer:1024*1024}));},180000);
it('stellt echte aktive Qualifying-/Renn-Effekte samt laufenden Cooldowns exakt wieder her',()=>{
 expect(samples.restores).toHaveLength(2);for(const r of samples.restores){expect(r.activeTeams.length).toBeGreaterThan(0);expect(r.equal).toBe(true);expect(r.pauseEqual).toBe(true);}
});
it('erhält manuelle Spielerphysik ohne aktive Effekte exakt für alle sechs neutralen Teamfähigkeiten',()=>{
 expect(samples.manual).toHaveLength(6);expect(samples.manual.every(r=>r.equal)).toBe(true);
});
it('reproduziert die tatsächlichen PR64-Progressionszustände aller vier Stufen ohne Teamfähigkeiten bytegleich',()=>{
 const f=JSON.parse(gunzipSync(readFileSync('tests/fixtures/pr64-team-ability-compatibility.json.gz')));
 for(const[file,hash]of Object.entries(f.hashes))expect(createHash('sha256').update(execFileSync('git',['show',f.sourceCommit+':src/'+file+'.js'])).digest('hex')).toBe(hash);
 for(const c of f.cases){const r=A.RaceSession.restore(c.before);expect(r.exportState()).toEqual(c.before);r.pause(false);for(const command of c.inputs)r.advance(command,1/30);r.pause(true);expect(r.exportState()).toEqual(c.after);expect(r.exportState().config.teamAbilities).toBeUndefined();}
},120000);
