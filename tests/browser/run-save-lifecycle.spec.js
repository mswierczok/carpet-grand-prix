import { enterRunStation } from "../helpers/run-selector.js";
import {test,expect} from '@playwright/test';
import {choosePendingWorkshop} from '../helpers/team-ability-browser.js';
import {readFileSync} from 'node:fs';
import {loadArcade} from '../helpers/arcade.js';
import {runProgressFixture} from '../helpers/run-progress-fixture.js';
import {capture3D} from '../helpers/arcade-browser.js';
import {pilotRace} from '../helpers/arcade-race-browser.js';
import {openRaceMenu} from '../helpers/racing-menu.js';
const key='carpet_gp_roguelite_run_v1',sentinel='unrelated-pov-save',pressureKey='test-other-browser-data';
let states;
test.beforeAll(()=>{states=runProgressFixture();});
async function prepare(page,finished=false){
 const {api:A}=loadArcade({race:true}),R=A.RogueliteRun,run=R.create({id:'run-save-lifecycle-0001',seed:4171,driverId:'d012',difficulty:'beginner'}),active=finished?states.finished:R.beginRace(R.chooseAbility(run,run.startOffers[0]));
 await capture3D(page,{renderEvery:30});
 await page.addInitScript(({active,key,sentinel,short})=>{
  if(localStorage.getItem('carpet_gp_pov_game_v1')===null)localStorage.setItem('carpet_gp_pov_game_v1',sentinel);
  if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify({version:1,kind:'roguelite-save',active,archive:[]}));
  const original=Storage.prototype.setItem;
  globalThis.__denyRunWrites=false;
  Storage.prototype.setItem=function(k,v){if(k===key&&globalThis.__denyRunWrites)throw new DOMException('Test quota','QuotaExceededError');return original.call(this,k,v);};
  if(short){let module;Object.defineProperty(CGPArcade,'RaceWeekend',{configurable:true,get:()=>module,set:value=>{module={...value,create:(track,options={})=>value.create(track,{...options,laps:1})};}});}
 },{active:JSON.parse(JSON.stringify(active)),key,sentinel,short:!finished});
 await page.goto('race.html?mode=run&quality=low');await page.clock.runFor(100);
}
async function startRace(page){
 await page.locator('#startQualifying').click();await page.evaluate(pilotRace,{stopOnQualifiedGrid:true,difficulty:'expert'});
 for(let i=0;i<100;i++){await page.clock.runFor(1000);if(await page.evaluate(()=>!!__driveSnapshot.qualifyingResult))break;}
 await page.locator('#pause').click();await page.evaluate(pilotRace,{difficulty:'expert'});
}
const active=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).active,key);
for(const pressure of [false,true])test('Run-Speicherung: kompletter frischer Browser-Ablauf'+(pressure?' bei vollem Browserspeicher':''),async({page},info)=>{
 test.setTimeout(240000);await prepare(page);await startRace(page);
 let filler=0,dialogs=0;page.on('dialog',d=>{dialogs++;return d.dismiss();});
 if(pressure){
  await page.clock.runFor(8000);
  // Exercise the actual Chromium quota, not an invented failed return value.
  filler=await page.evaluate(pressureKey=>{let lo=0,hi=6*1024*1024;while(lo<hi){const mid=Math.ceil((lo+hi)/2);try{localStorage.setItem(pressureKey,'x'.repeat(mid));lo=mid;}catch{hi=mid-1;}}return lo;},pressureKey);
  expect(filler).toBeGreaterThan(1024*1024);
 }
 for(let i=0;i<160;i++){await page.clock.runFor(1000);if(await page.evaluate(()=>__driveSnapshot.race.phase==='finished'))break;}
 const real=await page.evaluate(()=>__driveSnapshot.entries.map(e=>({teamId:e.id,finishTime:e.finishTime})));
 await expect(page.locator('#povSaveStatus')).toContainText('Ergebnisse gespeichert');
 const saved=await active(page);expect(saved.campaign.stage).toBe('interim');expect(saved.campaign.completed).toHaveLength(1);
 for(const entry of saved.campaign.result.order)expect(entry.finishTime).toBe(real.find(e=>e.teamId===entry.teamId).finishTime);
 if(pressure){expect(saved.campaign.weekend.session.state.gaps.every(r=>r.points.length===1)).toBe(true);expect(await page.evaluate(({pressureKey,filler})=>localStorage.getItem(pressureKey)==='x'.repeat(filler),{pressureKey,filler})).toBe(true);}
 await page.locator('#continueCampaignAfterRace').click();await choosePendingWorkshop(page);await expect(page.locator('[data-node="event-a"]')).toHaveAttribute("data-playable", "true");expect(dialogs).toBe(0);
 await expect(page.locator('[data-node="event-a"]')).toBeInViewport();await page.clock.runFor(300);
 if(pressure)await page.screenshot({path:info.outputPath('quota-result-progress.png')});
 await page.reload();await enterRunStation(page, "event-a");await page.locator('[data-choice]').first().click();await enterRunStation(page, "canada");await page.clock.runFor(100);
 await expect(page.locator('#startQualifying')).toBeVisible();const next=await active(page);expect(next.campaign.trackId).toBe('canada');expect(next.campaign.completed).toEqual(saved.campaign.completed);
 expect(await page.evaluate(()=>localStorage.getItem('carpet_gp_pov_game_v1'))).toBe(sentinel);
});
test('Run-Speicherung: dauerhafter Quotenfehler hält das Ergebnis offen, Export und erneuter Versuch funktionieren',async({page},info)=>{
 await prepare(page,true);const before=await page.evaluate(key=>localStorage.getItem(key),key);
 await page.evaluate(()=>{__denyRunWrites=true;});
 await page.locator('#continueCampaignAfterRace').click();await page.clock.runFor(100);
 await expect(page.locator('#resultSaveStatus')).toContainText('Browserspeicher ist voll');await expect(page.locator('#sessionResults')).toHaveAttribute('open','');
 expect(new URL(page.url()).pathname).toContain('race.html');expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(before);
 await page.screenshot({path:info.outputPath('failed-save-preserves-result.png')});
 await page.locator('#closeResults').click();await openRaceMenu(page,'save');
 const downloaded=page.waitForEvent('download');await page.locator('#exportPOV').click();const file=await downloaded;
 const {api:A}=loadArcade({race:true}),exported=A.RunStore.inspect(readFileSync(await file.path(),'utf8'));
 expect(exported.active.campaign.completed).toEqual(states.finished.campaign.completed);expect(exported.active.campaign.result.order).toHaveLength(13);
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(before);
 await page.evaluate(()=>{__denyRunWrites=false;});await openRaceMenu(page);await page.locator('#showResults').click();await page.locator('#continueCampaignAfterRace').click();
 await choosePendingWorkshop(page);await expect(page.locator('[data-node="event-a"]')).toHaveAttribute("data-playable", "true");
});
test('Run-Speicherung: ein fremder Tab kann nicht durch Bestätigen einer Warnung überschrieben werden',async({page})=>{
 await prepare(page,true);const other=await page.evaluate(key=>{const text=localStorage.getItem(key)+' ';localStorage.setItem(key,text);return text;},key);
 await page.locator('#continueCampaignAfterRace').click();await page.clock.runFor(100);
 await expect(page.locator('#resultSaveStatus')).toContainText('anderen Tab');expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(other);
 await expect(page.locator('#sessionResults')).toHaveAttribute('open','');expect(new URL(page.url()).pathname).toContain('race.html');
});

test('Fortsetzen bleibt bei Schreibfehler nach der Eins im laufenden Rennen',async({page})=>{
  test.setTimeout(240000);
  await prepare(page);
  await startRace(page);
  await page.clock.runFor(4500);
  await page.evaluate(()=>{globalThis.__denyRunWrites=true;});
  for(const screen of ['save','home']){
    await openRaceMenu(page,screen);
    const before=await page.evaluate(()=>__driveSnapshot.race.elapsed);
    await page.locator(screen==='save'?'#closeSettings':'#resumeRace').click();
    await page.clock.runFor(2200);
    await expect(page.locator('#resumeCountdownNumber')).toHaveText('1');
    await page.clock.runFor(1400);
    await expect(page.locator('#raceSettings')).not.toHaveAttribute('open','');
    await expect(page.locator('[data-menu-screen=save]')).toHaveAttribute('hidden','');
    await expect(page.locator('#resumeCountdown')).toBeHidden();
    await expect(page.locator("#runWriteWarning")).toHaveCount(0);
    await expect(page.locator("#povSaveStatus")).toContainText("Browserspeicher ist voll");
    expect(await page.evaluate(()=>__driveSnapshot.race.elapsed)).toBeGreaterThan(before);
  }
  await page.evaluate(()=>{globalThis.__denyRunWrites=false;});
  await page.clock.runFor(5500);
  await openRaceMenu(page,"save"); await expect(page.locator("#povSaveStatus")).toContainText("Ergebnisse gespeichert");
  expect((await active(page)).campaign.weekend.session.state.elapsed).toBeGreaterThan(1);
});
