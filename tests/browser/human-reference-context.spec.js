import {test,expect} from '@playwright/test';
import {loadArcade} from '../helpers/arcade.js';
import {capture3D} from '../helpers/arcade-browser.js';

test('Menschliche Referenz: freie Präsentation Colbe bleibt historisch 72, neuer Run verwendet Kampagne 64',async({page},info)=>{
 test.setTimeout(120000);const errors=[];page.on('pageerror',e=>errors.push(e.message));await capture3D(page,{renderEvery:24});
 await page.goto('race.html?new=single&team=t13&track=bahrain&quality=low');await page.clock.runFor(64);
 const free=await page.evaluate(()=>{const s=__driveSnapshot,p=s.entries.find(e=>e.player);return{strength:p.performance.strength,model:p.performance.version,context:p.performance.context,driverId:p.driverId??null,
  name:CGPArcade.RacePresentation.create({track:()=>CGPArcade.Surface.create(CGPArcade.TrackCatalog.get('bahrain'))}).update(s).own.driverName};});
 expect(free).toEqual({strength:72,model:2,context:'historical',driverId:null,name:'S. Colbe'});
 await page.locator('#startQualifying').click();await page.clock.runFor(64);expect(await page.evaluate(()=>__driveSnapshot.qualifying.format)).toBe('flying-one-v1');
 expect(await page.evaluate(()=>__driveSnapshot.entries.find(e=>e.player).performance.strength)).toBe(72);
 const{api:A}=loadArcade({race:true}),R=A.RogueliteRun,run=R.create({id:'run-human-reference-browser',seed:4171,driverId:'d012'}),entered=R.beginRace(R.chooseAbility(run,run.startOffers[0]));
 expect(await page.evaluate(game=>CGPArcade.RunStore.replace(game,CGPArcade.RunStore.raw()),JSON.parse(JSON.stringify(entered)))).toBe(true);
 await page.goto('race.html?mode=run&quality=low');await page.clock.runFor(64);
 expect(await page.evaluate(()=>{const p=__driveSnapshot.entries.find(e=>e.player);return{strength:p.performance.strength,model:p.performance.version,context:p.performance.context,driverId:p.driverId};})).toEqual({strength:64,model:2,context:'campaign',driverId:'d012'});
 await page.locator('#startQualifying').click();await page.clock.runFor(64);expect(await page.evaluate(()=>__driveSnapshot.qualifying.format)).toBe('flying-one-v1');
 expect(await page.evaluate(()=>__driveSnapshot.entries.find(e=>e.player).performance.strength)).toBe(64);
 await page.screenshot({path:info.outputPath('campaign-reference-context.png')});expect(errors).toEqual([]);
});
