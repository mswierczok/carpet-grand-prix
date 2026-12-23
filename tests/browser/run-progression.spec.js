import { enterRunStation } from "../helpers/run-selector.js";
import {test,expect} from '@playwright/test';
import {loadArcade} from '../helpers/arcade.js';
import {runProgressFixture} from '../helpers/run-progress-fixture.js';
import {capture3D} from '../helpers/arcade-browser.js';
import {pilotRace} from '../helpers/arcade-race-browser.js';
import {openRaceMenu} from '../helpers/racing-menu.js';
import {createRunOffline} from '../../scripts/build-arcade-offline.js';
const key='carpet_gp_roguelite_run_v1';let canada,old;
test.beforeAll(()=>{
 const{api:A}=loadArcade({race:true}),R=A.RogueliteRun,finished=runProgressFixture().finished,developed=R.chooseWorkshop(finished,'acceleration'),event=R.enterEvent(developed,'event-a');
 canada=R.beginRace(R.completeEvent(event,event.eventContents['event-a'].offers[0].id));
 old=R.capture(canada,A.CampaignWeekend.create(canada.campaign,{teamAbilities:A.TeamAbilityStrategy.descriptor(canada)}).exportState());
});
async function prepare(page,run=canada,{offline=false}={}){
 await capture3D(page,{renderEvery:30});
 await page.addInitScript(({key,run})=>{
  if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify({version:1,kind:'roguelite-save',active:run,archive:[]}));
  if(localStorage.getItem('carpet_gp_pov_game_v1')===null)localStorage.setItem('carpet_gp_pov_game_v1','free-race-preserved');
  let module;Object.defineProperty(CGPArcade,'RaceWeekend',{configurable:true,get:()=>module,set:value=>{module={...value,create:(track,options={})=>value.create(track,{...options,laps:1})};}});
 },{key,run:JSON.parse(JSON.stringify(run))});
 if(offline){const html=createRunOffline();await page.route('**/carpet-grand-prix-run-offline.html*',r=>r.fulfill({contentType:'text/html',body:html}));}
 await page.goto(offline?'carpet-grand-prix-run-offline.html?mode=run':'race.html?mode=run&quality=low');await page.clock.runFor(100);
}
const saved=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).active,key);
for(const offline of[false,true])test('Run-Progression: neue Stufe wird angezeigt, gespeichert und beim bestätigten Rückweg erhalten'+(offline?' offline':''),async({page},info)=>{
 if(offline)await page.setViewportSize({width:844,height:390});
 await prepare(page,canada,{offline});
 await expect(page.locator('#runTarget')).toHaveText('Rennziel P8');
 await expect(page.locator('#runRadar svg')).toHaveAttribute('aria-label','Streckenverlauf Kanada');
 const viewport=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth>innerWidth||document.documentElement.scrollHeight>innerHeight,
  buttons:[...document.querySelectorAll('[data-drive]')].map(e=>{const r=e.getBoundingClientRect();return r.x>=0&&r.y>=0&&r.right<=innerWidth&&r.bottom<=innerHeight;})}));
 expect(viewport.scroll).toBe(false);expect(viewport.buttons).toEqual([true,true,true,true]);
 let run=await saved(page);expect(run.campaign.weekend.config.progression).toEqual({version:1,level:2});
 await openRaceMenu(page);await expect(page.locator('#runProgressionInfo')).toContainText('Stufe 2');
 await page.screenshot({path:info.outputPath('opponent-level-menu.png')});
 await page.locator('#closeSettings').click();await page.locator('#startQualifying').click();await page.keyboard.down('w');await page.clock.runFor(5000);await page.keyboard.up('w');await openRaceMenu(page);
 await expect(page.locator('#runRadar circle')).toHaveCount(1);
 run=await saved(page);expect(run.campaign.weekend.session.race.config.progression).toEqual({version:1,level:2});
 const profiles=await page.evaluate(()=>__driveSnapshot.entries.map(e=>({id:e.id,development:e.performance.development||null,parameters:e.performance.parameters})));
 expect(profiles.find(p=>p.id==='t13').development.acceleration).toBeCloseTo(1.0225);expect(profiles.filter(p=>p.id!=='t13').every(p=>p.development.acceleration===1.015)).toBe(true);
 await page.reload();await page.clock.runFor(100);expect((await saved(page)).campaign.weekend.session.race.config.progression).toEqual({version:1,level:2});
 await openRaceMenu(page);page.once('dialog',d=>d.accept());await page.locator('#returnCampaign').click();await expect(page.locator('#runApp')).toBeVisible();
 await enterRunStation(page, "canada");await page.clock.runFor(100);await expect(page.locator('#startQualifying')).toBeVisible();expect((await saved(page)).campaign.weekend.config.progression).toEqual({version:1,level:2});
 expect(await page.evaluate(()=>localStorage.getItem('carpet_gp_pov_game_v1'))).toBe('free-race-preserved');
});
test('Run-Progression: Pflichtqualifying und gewertetes Rennen nutzen dieselbe Stufe und Spielerphysik',async({page})=>{
 test.setTimeout(240000);await prepare(page);await page.locator('#startQualifying').click();await page.evaluate(pilotRace,{stopOnQualifiedGrid:true,difficulty:'expert'});
 for(let i=0;i<120;i++){await page.clock.runFor(1000);if(await page.evaluate(()=>!!__driveSnapshot.qualifyingResult))break;}
 let run=await saved(page);expect(run.campaign.weekend.result).toHaveLength(13);expect(run.campaign.weekend.config.progression).toEqual({version:1,level:2});expect(run.campaign.weekend.qualifying).toBe(false);
 await page.locator('#pause').click();await page.keyboard.down('w');await page.clock.runFor(5000);await page.keyboard.up('w');await openRaceMenu(page);run=await saved(page);
 await expect(page.locator('#runRadar circle')).toHaveCount(13);
 expect(run.raceCommitted).toBe(true);expect(run.campaign.weekend.session.config.progression).toEqual({version:1,level:2});await expect(page.locator('#restart')).toBeDisabled();
 await page.reload();await page.clock.runFor(100);expect((await saved(page)).campaign.weekend.session.state.elapsed).toBe(run.campaign.weekend.session.state.elapsed);
 expect(await page.evaluate(()=>__driveSnapshot.entries.find(e=>e.player).performance.development.acceleration)).toBeCloseTo(1.0225);
});
test('Run-Progression: bereits gespeichertes höheres Wochenende erhält keine neue Entwicklung',async({page})=>{
 await prepare(page,old);expect((await saved(page)).campaign.weekend.config.progression).toBeUndefined();
 await openRaceMenu(page);await expect(page.locator('#runProgressionInfo')).toBeHidden();await page.locator('#closeSettings').click();await page.locator('#startQualifying').click();await page.clock.runFor(2000);await openRaceMenu(page);
 expect((await saved(page)).campaign.weekend.session.race.config.progression).toBeUndefined();await page.reload();await page.clock.runFor(100);
 expect((await saved(page)).campaign.weekend.session.race.config.progression).toBeUndefined();
});
test('Run-Progression: fehlerhafte Stufen überschreiben keine Sicherung',async({page})=>{
 const bad=JSON.parse(JSON.stringify(old));bad.campaign.weekend.config.progression={version:99,level:2};bad.campaign.weekend.session.config.progression={version:99,level:2};
 await prepare(page,bad);const before=await page.evaluate(key=>localStorage.getItem(key),key);await expect(page.locator('#povLoadProblem')).toBeVisible();await expect(page.locator('#startQualifying')).toBeDisabled();await page.clock.runFor(5000);
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(before);
});
for(const mode of ['single','championship'])test('Run-Progression: '+mode+' bleibt trotz gespeichertem Run ohne Gegnerentwicklung',async({page})=>{
 await capture3D(page,{renderEvery:30});
 const file=JSON.stringify({version:1,kind:'roguelite-save',active:canada,archive:[]});
 await page.addInitScript(({key,file})=>{if(localStorage.getItem(key)===null)localStorage.setItem(key,file);},{key,file});
 await page.goto(`race.html?new=${mode}&track=bahrain&team=t13&difficulty=expert&quality=low`);await page.clock.runFor(100);
 await expect(page.locator('#runRadar')).toBeHidden();
 let state=await page.evaluate(()=>JSON.parse(localStorage.getItem('carpet_gp_pov_game_v1')));
 expect(state.mode).toBe(mode);expect(state.weekend.config.progression).toBeUndefined();expect(state.weekend.config.performance.context).toBe('historical');
 await page.locator('#startQualifying').click();await page.clock.runFor(2000);await openRaceMenu(page);
 state=await page.evaluate(()=>JSON.parse(localStorage.getItem('carpet_gp_pov_game_v1')));
 expect(state.weekend.session.race.config.progression).toBeUndefined();await expect(page.locator('#runProgressionInfo')).toBeHidden();
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(file);
});
