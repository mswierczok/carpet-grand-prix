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
test('Teamfähigkeiten: alle 13 Karten zeigen ehrliche Details, zwölf Teams bleiben gesperrt',async({page},info)=>{
 await capture3D(page,{renderEvery:30});await page.goto('run.html');
 await expect(page.locator('#runTeams button')).toHaveCount(13);await expect(page.locator('#runTeams button:disabled')).toHaveCount(12);
 await expect(page.locator('#runTeams .run-team-ability-name')).toHaveCount(13);
 const alder=page.locator('.run-team-entry').filter({has:page.locator('[data-team=t02]')});await alder.locator('summary').click();await expect(alder).toContainText('70 %');await expect(alder).toContainText('noch nicht verfügbar');
 await page.screenshot({path:info.outputPath('team-cards.png'),fullPage:true});
 for(const viewport of [{width:320,height:700},{width:390,height:844},{width:844,height:390}]){await page.setViewportSize(viewport);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 await page.locator('#runChooseDriver').click();await page.locator('[data-driver=d012]').click();await page.locator('#runCreate').click();
 await expect(page.locator('#runTeamAbility')).toContainText('Werkstattwunder');expect((await current(page)).teamAbility).toMatchObject({version:1,id:'workshop-miracle'});
 await expect(page.locator('#runAbilityOffers button')).toHaveCount(3);
});
test('Teamfähigkeiten: echte Redwood-Belohnung wird einmal gewählt, gespeichert und erst im nächsten Wochenende wirksam',async({page},info)=>{
 test.setTimeout(180000);await capture3D(page,{renderEvery:30});await seed(page);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('run.html');await expect(page.locator('[data-workshop-stat]')).toHaveCount(3);await expect(page.locator('#runMapBoard button:enabled')).toHaveCount(0);
 const bounds=await page.locator('[data-workshop-stat]').first().boundingBox();expect(bounds.height).toBeGreaterThanOrEqual(44);expect(bounds.height).toBeLessThanOrEqual(88);expect(bounds.y).toBeGreaterThanOrEqual(0);
 await page.screenshot({path:info.outputPath('workshop-choice.png'),fullPage:true});
 await page.locator('[data-workshop-stat=braking]').click();let run=await current(page);expect(run.teamAbility.state.workshop).toEqual([{trackId:'bahrain',stat:'braking'}]);expect(run.build.vehicleUpgrades[0].bonus).toBe(.0075);
 const originalResults=run.campaign.completed;await page.reload();await expect(page.locator('[data-workshop-stat]')).toHaveCount(0);expect((await current(page)).campaign.completed).toEqual(originalResults);
 await page.locator('[data-node=event-a]').click();await page.locator('#runEventOffers button').first().click();await page.locator('[data-node=canada]').click();await ready(page);
 run=await current(page);expect(run.campaign.weekend.config.teamAbilities.playerUpgrades).toEqual({acceleration:0,braking:.0075,grip:0});expect(run.campaign.weekend.config.progression.level).toBe(2);
 const car=await page.evaluate(()=>__driveSnapshot.entries.find(e=>e.player).performance);expect(car.development.braking).toBe(1.0075);expect(car.development.acceleration).toBe(1);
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
