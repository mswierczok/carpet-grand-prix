import { selectRunDriver, enterRunStation } from "../helpers/run-selector.js";
import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {loadArcade} from '../helpers/arcade.js';
import {capture3D} from '../helpers/arcade-browser.js';
import {pilotRace} from '../helpers/arcade-race-browser.js';
import {openRaceMenu} from '../helpers/racing-menu.js';
import {createRunOffline} from '../../scripts/build-arcade-offline.js';
const key='carpet_gp_roguelite_run_v1',sentinel='unrelated-pov-save';
async function prepare(page,{compat=false,short=false,offline=false}={}){
 const{api:A}=loadArcade({race:true}),R=A.RogueliteRun,run=R.create({id:'run-navigation-browser-0001',seed:4171,driverId:'d012',difficulty:'beginner'}),entered=R.beginRace(R.chooseAbility(run,run.startOffers[0]));
 await capture3D(page,{renderEvery:short ? 240 : 30});
 await page.addInitScript(({entered,compat,short,key,sentinel})=>{
  if(localStorage.getItem('carpet_gp_pov_game_v1')===null)localStorage.setItem('carpet_gp_pov_game_v1',sentinel);
  if(compat){if(localStorage.getItem('carpet_gp_campaign_v1')===null)localStorage.setItem('carpet_gp_campaign_v1',JSON.stringify(entered.campaign));}
  else if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify({version:1,kind:'roguelite-save',active:entered,archive:[]}));
  if(short){let module;Object.defineProperty(CGPArcade,'RaceWeekend',{configurable:true,get:()=>module,set:value=>{module={...value,create:(track,options={})=>value.create(track,{...options,laps:1})};}});}
 },{entered:JSON.parse(JSON.stringify(entered)),compat,short,key,sentinel});
 if(offline){const html=createRunOffline();await page.route('**/carpet-grand-prix-run-offline.html*',route=>route.fulfill({contentType:'text/html',body:html}));}
 const url=offline?'carpet-grand-prix-run-offline.html?mode=run':compat?'race.html?mode=campaign&quality=low':'race.html?mode=run&quality=low';
 await page.goto(url);await page.clock.runFor(64);
}
const active=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).active,key);
async function qualifying(page){await page.locator('#startQualifying').click();await page.keyboard.down('w');await page.clock.runFor(5000);await page.keyboard.up('w');}
async function confirmReturn(page,accept=true){page.once('dialog',dialog=>accept?dialog.accept():dialog.dismiss());await page.locator('#returnCampaign').click();}

test('Kampagnen-Navigation: sichtbarer Neustart bestätigt Auswahl neu und ersetzt das lokale Archiv',async({page},info)=>{
 if(info.project.name==='mobile-chromium')await page.setViewportSize({width:320,height:700});
 const save=JSON.parse(readFileSync(new URL('../fixtures/vehicle-performance-legacy-won-run.json',import.meta.url))).save;
 await page.addInitScript(({key,save})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify(save));},{key,save});
 await page.goto('run.html');await page.locator('[data-run-tab=save]').click();await expect(page.locator('#runReset')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('campaign-reset.png')});
 const before=await page.evaluate(key=>localStorage.getItem(key),key);
 await page.locator('#runReset').click();await page.locator('#runRestartDialog button[value=cancel]').click();expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(before);
 await page.locator('#runReset').click();await page.locator('#runRestartDialog button[value=prepare]').click();await expect(page.locator('#runSetup')).toBeVisible();
 await page.locator('#runCancelNew').click();expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(before);
 await page.locator('[data-run-tab=save]').click();
 await page.locator('#runReset').click();await page.locator('#runRestartDialog button[value=prepare]').click();await page.locator('#runChooseDriver').click();await selectRunDriver(page, "d035");await page.locator('#runCreate').click();
 const after=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);expect(after.active.id).not.toBe(save.active.id);expect(after.active.route).toEqual([]);expect(after.active.campaign.completed).toEqual([]);expect(after.active.campaign.driverId).toBe('d035');
 expect(after.archive).toEqual([]);
 await page.locator('[data-run-tab="results"]').click();await expect(page.locator('#runArchive .run-result-card')).toHaveCount(0);
});
for(const offline of[false,true])test('Kampagnen-Navigation: Qualifying verwerfen, Abbruch bestätigen und neu laden'+(offline?' offline':''),async({page},info)=>{
 test.setTimeout(120000);await prepare(page,{offline});await qualifying(page);await openRaceMenu(page);
 const before=await active(page);expect(before.campaign.weekend.qualifying).toBe(true);expect(before.campaign.weekend.session.race.state.elapsed).toBeGreaterThan(0);
 await confirmReturn(page,false);await expect(page.locator('#raceSettings')).toHaveAttribute('open','');expect(await active(page)).toEqual(before);
 await confirmReturn(page);await expect(page.locator('#runApp')).toBeVisible();
 const reset=await active(page);expect(reset.id).toBe(before.id);expect(reset.route).toEqual(before.route);expect(reset.startOffers).toEqual(before.startOffers);expect(reset.eventContents).toEqual(before.eventContents);expect(reset.raceCommitted).toBe(false);
 expect(reset.campaign.weekend.qualifying).toBe(false);expect(reset.campaign.weekend.session.state.elapsed).toBe(0);expect(reset.campaign.weekend.result).toBeNull();
 await page.reload();await page.clock.runFor(64);await enterRunStation(page, "bahrain");await page.clock.runFor(64);await expect(page.locator('#startQualifying')).toBeVisible();
 expect((await active(page)).campaign.weekend.session.state.entries.find(e=>e.id==='t13').car.speed).toBe(0);await expect(page.locator('#viewSpeed')).toHaveText('0 km/h');expect(await page.evaluate(()=>localStorage.getItem('carpet_gp_pov_game_v1'))).toBe(sentinel);
 await openRaceMenu(page);await page.screenshot({path:info.outputPath('campaign-return-menu.png')});
});
test('Kampagnen-Navigation: bestätigter Rückweg aus gewertetem Rennen startet wieder mit Pflichtqualifying',async({page})=>{
 test.setTimeout(240000);await prepare(page,{short:true});await page.locator('#startQualifying').click();await page.evaluate(pilotRace,{stopOnQualifiedGrid:true,difficulty:'expert'});
 for(let i=0;i<100;i++){await page.clock.runFor(1000);if(await page.evaluate(()=>!!__driveSnapshot.qualifyingResult))break;}
 await page.clock.runFor(80);await expect(page.locator('#pause')).toBeVisible();await page.locator('#pause').click();await page.keyboard.down('w');await page.clock.runFor(5000);await page.keyboard.up('w');await openRaceMenu(page);
 const before=await active(page);expect(before.raceCommitted).toBe(true);expect(before.campaign.weekend.session.state.elapsed).toBeGreaterThan(0);await expect(page.locator('#restart')).toBeEnabled();
 await page.setViewportSize({width:667,height:375});
 const restart=page.locator('#restart');
 await expect(restart).toHaveText('Rennen neu starten');
 page.once('dialog',d=>d.dismiss());await restart.click();expect(await active(page)).toEqual(before);
 page.once('dialog',d=>d.accept());await restart.click();await page.clock.runFor(64);
 const retry=await active(page),w=retry.campaign.weekend;
 expect(retry.raceCommitted).toBe(true);
 expect(w.result).toEqual(before.campaign.weekend.result);
 expect(w.session.config.gridOrder).toEqual(before.campaign.weekend.session.config.gridOrder);
 expect(w.session.state.phase).toBe('grid');expect(w.session.state.elapsed).toBe(0);
 await page.reload();await page.clock.runFor(64);await expect(page.locator('#pause')).toBeVisible();
 await page.locator('#pause').click();await page.clock.runFor(500);await openRaceMenu(page);
 expect((await active(page)).campaign.weekend.result).toEqual(w.result);
 await confirmReturn(page);await expect(page.locator('#runApp')).toBeVisible();const reset=await active(page);
 expect(reset.raceCommitted).toBe(false);expect(reset.campaign.weekend.result).toBeNull();expect(reset.campaign.completed).toEqual(before.campaign.completed);expect(reset.campaign.weekend.config.driving).toEqual(before.campaign.weekend.config.driving);
 await enterRunStation(page, "bahrain");await page.clock.runFor(64);await expect(page.locator('#startQualifying')).toBeVisible();await expect(page.locator('#directRace')).toBeHidden();
});
test('Kampagnen-Navigation: Speicherfehler oder fremder Tab verhindert den Rückweg und lässt das Spiel pausiert',async({page})=>{
 await prepare(page);await qualifying(page);await openRaceMenu(page);
 const other=await page.evaluate(key=>{const raw=localStorage.getItem(key)+' ';localStorage.setItem(key,raw);return raw;},key);
 await confirmReturn(page);await page.clock.runFor(64);await expect(page.locator('#campaignReturnStatus')).toContainText('Nicht zurückgesetzt');expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(other);
 expect(await page.evaluate(()=>__driveSnapshot.paused)).toBe(true);await expect(page.locator('#raceSettings')).toHaveAttribute('open','');
});
test('Kampagnen-Navigation: Rückweg funktioniert auch im bisherigen Kampagnenmodus',async({page})=>{
 await prepare(page,{compat:true});await qualifying(page);await openRaceMenu(page);await confirmReturn(page);await expect(page.locator('#campaignApp')).toBeVisible();
 const game=await page.evaluate(()=>JSON.parse(localStorage.getItem('carpet_gp_campaign_v1')));expect(game.weekend.qualifying).toBe(false);expect(game.weekend.session.state.elapsed).toBe(0);expect(game.result).toBeNull();
});
test('Qualifying neu starten nach Reload behält denselben Run und startet den Countdown',async({page})=>{
 await page.setViewportSize({width:667,height:375});
 await prepare(page);await qualifying(page);await openRaceMenu(page);
 const before=await active(page);
 await page.reload();await page.clock.runFor(64);await openRaceMenu(page);
 const restart=page.locator('#restart');
 await expect(restart).toHaveText('Qualifying neu starten');
 page.once('dialog',d=>d.accept());await restart.click();await page.clock.runFor(64);
 const after=await active(page);
 expect(after.id).toBe(before.id);expect(after.build).toEqual(before.build);
 expect(after.campaign.weekend.session.race.state.elapsed).toBe(0);
 expect(await page.evaluate(()=>__driveSnapshot.race.phase)).toBe('countdown');
});
