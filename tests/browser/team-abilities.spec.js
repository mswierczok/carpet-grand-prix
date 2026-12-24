import { selectRunDriver, enterRunStation } from "../helpers/run-selector.js";
import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {runProgressFixture} from '../helpers/run-progress-fixture.js';
import {capture3D} from '../helpers/arcade-browser.js';
import {openRaceMenu} from '../helpers/racing-menu.js';
const key='carpet_gp_roguelite_run_v1';let finished;
test.beforeAll(()=>{finished=runProgressFixture().finished;});
async function seed(page,run=finished){await page.addInitScript(({key,run})=>{
 if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify({version:1,kind:'roguelite-save',active:run,archive:[]}));
 if(localStorage.getItem('carpet_gp_pov_game_v1')===null)localStorage.setItem('carpet_gp_pov_game_v1','pov-ability-sentinel');
},{key,run});}
const current=page=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).active,key);
async function ready(page){await expect.poll(async()=>{await page.clock.runFor(100);return page.evaluate(()=>!!globalThis.__driveSnapshot?.entries);}).toBe(true);}
test('Teamfähigkeiten: alle 13 Teams zeigen ehrliche Details, zwölf Teams bleiben gesperrt',async({page},info)=>{
 await capture3D(page,{renderEvery:30});await page.goto('run.html');
 await expect(page.locator('#runTeamCount')).toHaveText('1 / 13');
 await expect(page.locator('#runTeams')).toContainText('Redwood GP');
 for(let i=2;i<=13;i++){
  await page.locator('#runTeamGallery button').nth(i-1).click();
  await expect(page.locator('#runChooseDriver')).toBeDisabled();
  await expect(page.locator('#runTeamCount')).toHaveText(i+' / 13');
  await page.locator('#runTeamInfo').click();
  await expect(page.locator('#runInfoDialog')).toBeVisible();
  if(i===3)await expect(page.locator('#runInfoDialog')).toContainText('70 %');
  await page.locator('#runInfoDialog button').click();
 }
 await page.locator('#runTeamGallery button').first().click();
 await expect(page.locator('#runChooseDriver')).toBeEnabled();
 await page.screenshot({path:info.outputPath('team-cards.png'),fullPage:true});
 for(const viewport of [{width:320,height:700},{width:390,height:844},{width:844,height:390}]){await page.setViewportSize(viewport);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await page.locator('#runChooseDriver').click();await selectRunDriver(page, "d012");await page.locator('#runCreate').click();
 await expect(page.locator('#runTeamAbility')).toContainText('Werkstattwunder');expect((await current(page)).teamAbility).toMatchObject({version:1,id:'workshop-miracle'});
 await expect(page.locator('#runAbilityOffers button')).toHaveCount(3);
});
test('Teamfähigkeiten: echte Redwood-Belohnung wird einmal gewählt, gespeichert und erst im nächsten Wochenende wirksam',async({page},info)=>{
 test.setTimeout(180000);await capture3D(page,{renderEvery:30});await seed(page);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('run.html');await expect(page.locator('[data-workshop-stat]')).toHaveCount(3);await expect(page.locator('#runMapBoard [data-playable=true]')).toHaveCount(0);
 const bounds=await page.locator('[data-workshop-stat]').first().boundingBox();expect(bounds.height).toBeGreaterThanOrEqual(44);expect(bounds.height).toBeLessThanOrEqual(88);expect(bounds.y).toBeGreaterThanOrEqual(0);
 await page.screenshot({path:info.outputPath('workshop-choice.png'),fullPage:true});
 const pending=await current(page);await page.keyboard.press('Escape');
 await expect(page.locator('#runTeamDevelopment')).toBeHidden();await expect(page.locator('#runTeamAction')).toBeFocused();
 expect(await current(page)).toEqual(pending);await expect(page.locator('#runMapBoard [data-playable=true]')).toHaveCount(0);
 await page.locator('#runTeamAction').click();await expect(page.locator('#runTeamDevelopment')).toBeInViewport();
 await page.locator('[data-workshop-stat=braking]').click();let run=await current(page);expect(run.teamAbility.state.workshop).toEqual([{trackId:'bahrain',stat:'braking'}]);expect(run.build.vehicleUpgrades[0].bonus).toBe(.0075);
 const originalResults=run.campaign.completed;await page.reload();await expect(page.locator('[data-workshop-stat]')).toHaveCount(0);expect((await current(page)).campaign.completed).toEqual(originalResults);
 await enterRunStation(page, "event-a");
 await expect(page.locator('#runEventOffers [data-choice]')).toHaveCount(3);
 await expect(page.locator('.run-item-detail img')).toHaveCount(3);
 await page.getByRole('button',{name:'Sportbremsen · Details'}).click();
 await expect(page.locator('#runInfoDialog img')).toBeVisible();
 await page.keyboard.press('Escape');
 expect((await current(page)).build.items).toHaveLength(0);
 await page.screenshot({path:info.outputPath('items.png')});
 await page.locator('[data-choice=brakes]').click();
 await page.locator('#runIdentityDetails').click();
 await expect(page.locator('#runInfoDialog')).toContainText('+2,75 %');
 await page.screenshot({path:info.outputPath('build.png')});
 await page.keyboard.press('Escape');await enterRunStation(page, "canada");await ready(page);
 run=await current(page);expect(run.campaign.weekend.config.teamAbilities.playerUpgrades).toEqual({acceleration:0,braking:.0075,grip:0});expect(run.campaign.weekend.config.progression.level).toBe(2);
 await expect(page.locator("#teamAbilityHint")).toContainText("Werkstattwunder");
 const car=await page.evaluate(()=>__driveSnapshot.entries.find(e=>e.player).performance);expect(car.development.braking).toBeCloseTo(1.0275);expect(car.development.acceleration).toBe(1);
 await page.locator('#startQualifying').click();await page.keyboard.down('w');await page.clock.runFor(3000);await page.keyboard.up('w');await openRaceMenu(page);
 const before=(await current(page)).campaign.weekend;const states=before.session.race.state.entries.map(e=>e.ability);
 await page.reload();await ready(page);expect((await current(page)).campaign.weekend.session.race.state.entries.map(e=>e.ability)).toEqual(states);
 expect(await page.evaluate(()=>localStorage.getItem('carpet_gp_pov_game_v1'))).toBe('pov-ability-sentinel');expect(errors).toEqual([]);
});
test('Teamfähigkeiten: alter gewonnener Run bleibt bytegleich lesbar und bekommt keine Werkstattentscheidungen',async({page})=>{
 const fixture=JSON.parse(readFileSync('tests/fixtures/vehicle-performance-legacy-won-run.json','utf8')),raw=JSON.stringify(fixture.save);
 await page.addInitScript(({key,raw})=>localStorage.setItem(key,raw),{key,raw});await page.goto('run.html');await expect(page.locator('#runTeamDevelopment')).toBeHidden();
 expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBe(raw);await expect(page.locator('#runOutcome')).toBeVisible();
});

test('Konstrukteur: Vorschau, Abbruch, Übernahme und Reload im mobilen Offline-Build',async({page,context},info)=>{
  test.setTimeout(180000);
  const {execFileSync}=await import("node:child_process");
  const {createRunOffline}=await import("../../scripts/build-arcade-offline.js");
  const {run}=JSON.parse(execFileSync(process.execPath,["tests/helpers/team-ability-challenge.js","t02"],{encoding:"utf8",maxBuffer:8*1024*1024}));
  await seed(page,run);
  await page.setViewportSize({width:320,height:568});
  const html=createRunOffline();
  await page.route("**/carpet-grand-prix-run-offline.html",route=>route.fulfill({contentType:"text/html",body:html}));
  await context.setOffline(true);
  await page.goto("carpet-grand-prix-run-offline.html");
  for(const confirm of [false,true]){
    await enterRunStation(page,"event-a");
    await page.getByRole("button",{name:/Konstrukteur/}).click();
    await page.locator("[data-choice=injection]").click();
    await page.locator("[data-choice=brakes]").click();
    const button=page.getByRole("button",{name:/Hybrid übernehmen/});
    await expect(button.locator("img")).toHaveCount(2);
    await expect(button).toContainText("1,05 %");
    await expect(button).toContainText("1,4 %");
    await expect(page.locator("[data-choice=suspension]")).toBeDisabled();
    expect((await current(page)).build.items).toHaveLength(0);
    if(!confirm)await page.keyboard.press("Escape");
    else {
      await page.screenshot({path:info.outputPath("hybrid.png")});
      await button.click();
    }
    await page.reload();
  }
  expect((await current(page)).build.items).toHaveLength(1);
  await page.locator("#runIdentityDetails").click();
  await expect(page.locator("#runInfoDialog")).toContainText("Konstrukteur verbraucht");
  await expect(page.locator(".run-build-item img")).toHaveCount(2);
  await expect.poll(()=>page.locator(".run-build-item img").evaluateAll(images=>images.every(i=>i.naturalWidth>0))).toBe(true);
  expect(await page.evaluate(()=>[window.scrollY,document.documentElement.scrollWidth])).toEqual([0,320]);
});
