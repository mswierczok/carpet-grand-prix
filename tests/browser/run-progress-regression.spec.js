import { enterRunStation } from "../helpers/run-selector.js";
import {test,expect} from '@playwright/test';
import {choosePendingWorkshop} from '../helpers/team-ability-browser.js';
import {runProgressFixture} from '../helpers/run-progress-fixture.js';
import {capture3D} from '../helpers/arcade-browser.js';
import {openRaceMenu} from '../helpers/racing-menu.js';
import {createRunOffline} from '../../scripts/build-arcade-offline.js';
const key='carpet_gp_roguelite_run_v1';
let states;
test.beforeAll(()=>{states=runProgressFixture();});
async function prepare(page,state,{compat=false,offline=false,map=false}={}){
 const run=states[state];
 await capture3D(page,{renderEvery:60});
 await page.addInitScript(({key,run,compat})=>{
  const slot=compat?'carpet_gp_campaign_v1':key;
  if(localStorage.getItem(slot)===null)localStorage.setItem(slot,JSON.stringify(compat?run.campaign:{version:1,kind:'roguelite-save',active:run,archive:[]}));
  if(localStorage.getItem('carpet_gp_pov_game_v1')===null)localStorage.setItem('carpet_gp_pov_game_v1','unrelated-save');
 },{key,run,compat});
 if(offline){const html=createRunOffline();await page.route('**/carpet-grand-prix-run-offline.html*',route=>route.fulfill({contentType:'text/html',body:html}));}
 await page.goto(offline?'carpet-grand-prix-run-offline.html?mode=run':map?'run.html':`race.html?mode=${compat?'campaign':'run'}&quality=low`);
 await page.clock.runFor(100);
}
async function resultMenu(page){
 if(await page.locator('#sessionResults').getAttribute('open')!==null)await page.locator('#closeResults').click();
 else await openRaceMenu(page);
}
async function waitForMap(page,selector='#runApp'){
 // Only advance the real browser clock. All remaining finish times are
 // produced by native physics, AI commands and Timing.step.
 for(let i=0;i<100&&!(await page.locator(selector).count());i++)await page.clock.runFor(500);
 await expect(page.locator(selector)).toBeVisible();
}
async function assertResult(page){
 const run=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).active,key);
 expect(run.campaign.stage).toBe('interim');expect(run.campaign.completed).toHaveLength(1);
 expect(run.campaign.result.order).toHaveLength(13);expect(run.campaign.result.qualifying).toHaveLength(13);
 expect(run.campaign.result.order.find(e=>e.teamId==='t13').finishTime).toBe(states.finishing.campaign.weekend.session.state.entries.find(e=>e.id==='t13').finishTime);
 expect(run.campaign.weekend.session.state.phase).toBe('finished');
 expect(await page.evaluate(()=>localStorage.getItem('carpet_gp_pov_game_v1'))).toBe('unrelated-save');
 await choosePendingWorkshop(page);
 await expect(page.locator('[data-node="bahrain"]')).toHaveAttribute("data-playable", "false");
 await expect(page.locator('[data-node="event-a"]')).toHaveAttribute("data-playable", "true");
 await expect(page.locator('[data-node="event-b"]')).toHaveAttribute("data-playable", "true");
 return run.campaign.result;
}
async function nextGrandPrix(page,record){
 await page.reload();await enterRunStation(page, "event-a");
 await page.locator('[data-choice]').first().click();
 await expect(page.locator('[data-node="canada"]')).toHaveAttribute("data-playable", "true");
 await page.reload();await enterRunStation(page, "canada");await page.clock.runFor(100);
 await expect(page.locator('#startQualifying')).toBeVisible();
 const run=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).active,key);
 expect(run.campaign.trackId).toBe('canada');expect(run.campaign.completed).toEqual([record]);
 expect(run.campaign.weekend.session.state.phase).toBe('grid');expect(run.campaign.weekend.session.state.elapsed).toBe(0);
}

test('Run-Fortschritt: vollständiges Ergebnis führt über die Run-Map zu Event und Kanada',async({page})=>{
 await prepare(page,'finished');
 await expect(page.locator('#continueCampaignAfterRace')).toBeVisible();
 await page.locator('#continueCampaignAfterRace').click();await waitForMap(page);
 const record=await assertResult(page);await nextGrandPrix(page,record);
});
for(const offline of[false,true])test('Run-Fortschritt: Rückweg nach Spieler-Zieleinlauf beendet das Feld ohne Neustart'+(offline?' offline':''),async({page},info)=>{
 await prepare(page,'finishing',{offline});await resultMenu(page);
 await page.locator('#returnCampaign').click();
 // A completed player never receives the discard confirmation or a new grid.
 await page.clock.runFor(100);
 await expect(page.locator('#startQualifying')).toBeHidden();
 await expect(page.locator('#pause')).toBeHidden();
 await expect(page.locator('#raceSettings')).not.toHaveAttribute('open','');
 await waitForMap(page);const record=await assertResult(page);
 await expect(page.locator('[data-node="event-a"]')).toBeInViewport({ratio:1});await page.clock.runFor(300);
 expect(await page.evaluate(()=>[window.scrollY,document.documentElement.scrollHeight-innerHeight])).toEqual([0,0]);
 await page.screenshot({path:info.outputPath('completed-race-unlocks-route.png')});
 if(!offline)await nextGrandPrix(page,record);
});
test('Run-Fortschritt: alter pausierter Zieleinlauf wird nach Map und Reload korrekt abgeschlossen',async({page},info)=>{
 if(info.project.name==='mobile-chromium')await page.setViewportSize({width:844,height:390});
 await prepare(page,'finishing',{map:true});
 await expect(page.locator('#runMapNote')).toContainText('Zieleinlauf ist gespeichert');
 await enterRunStation(page, "bahrain");await page.clock.runFor(100);
 await page.reload();await page.clock.runFor(100);
 await expect(page.locator('#startQualifying')).toBeHidden();
 await waitForMap(page);await assertResult(page);
 await page.reload();await assertResult(page);
});
test('Run-Fortschritt: Speicher-Konflikt nach Zieleinlauf lässt den alten Stand unangetastet und pausiert',async({page})=>{
 await prepare(page,'finishing');await resultMenu(page);
 const changed=await page.evaluate(key=>{const raw=localStorage.getItem(key)+' ';localStorage.setItem(key,raw);return raw;},key);
 await page.locator('#returnCampaign').click();await page.clock.runFor(1000);
 await expect(page.locator('#campaignReturnStatus')).toContainText('noch nicht gesichert');
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(changed);
 expect(await page.evaluate(()=>__driveSnapshot.paused)).toBe(true);
 await expect(page.locator('#raceSettings')).toHaveAttribute('open','');
});
test('Kampagnen-Kompatibilität: gespeicherter Spieler-Zieleinlauf endet mit vollständigem Archiv',async({page})=>{
 await prepare(page,'finishing',{compat:true});await resultMenu(page);await page.locator('#returnCampaign').click();
 await waitForMap(page,'#campaignApp');
 const game=await page.evaluate(()=>JSON.parse(localStorage.getItem('carpet_gp_campaign_v1')));
 expect(game.stage).toBe('interim');expect(game.completed).toHaveLength(1);expect(game.result.order).toHaveLength(13);
 expect(game.result.order.find(e=>e.teamId==='t13').finishTime).toBe(states.finishing.campaign.weekend.session.state.entries.find(e=>e.id==='t13').finishTime);
});
