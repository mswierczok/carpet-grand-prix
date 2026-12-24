import {test,expect} from "@playwright/test";
import {createRunOffline} from "../../scripts/build-arcade-offline.js";
import {loadArcade} from "../helpers/arcade.js";

for(const offline of [false,true])test("Startfähigkeit mit zwei Werten – "+(offline?"offline":"Web"),async({page},info)=>{
  const {api:A}=loadArcade({race:true});
  const run=A.RogueliteRun.create({id:"run-start-browser-0042",seed:42,driverId:"d012"});
  await page.addInitScript(active=>{
    const key="carpet_gp_roguelite_run_v1";
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,kind:"roguelite-save",active,archive:[]}));
  },run);
  if(info.project.name==="mobile-chromium")await page.setViewportSize({width:320,height:568});
  if(offline){
    const body=createRunOffline();
    await page.route("**/*",route=>route.request().url().endsWith("carpet-grand-prix-run-offline.html")
      ?route.fulfill({contentType:"text/html",body}):route.abort());
  }
  await page.goto(offline?"carpet-grand-prix-run-offline.html":"run.html");
  const offer=page.locator("#runAbilityOffers button").filter({hasText:"Gute Vorbereitung"});
  await expect(offer).toContainText("Bremskraft +0,75 % · Kurvengrip +0,5 %");
  await offer.click();
  await expect(page.locator("#runConfirmAbility")).toBeInViewport({ratio:.99});
  await page.screenshot({path:info.outputPath("starts.png")});
  await page.locator("#runAbilityInfo").click();
  await expect(page.locator("#runInfoDialog")).toContainText("Qualifying und Rennen");
  await page.keyboard.press("Escape");
  await page.locator("#runConfirmAbility").click();
  await page.reload();
  await page.locator("#runIdentityDetails").click();
  await expect(page.locator("#runInfoDialog")).toContainText("Startfähigkeit / Gute Vorbereitung");
  await expect(page.locator(".run-build")).toContainText("+0,75 %");
  await expect(page.locator(".run-build")).toContainText("+0,5 %");
  await page.screenshot({path:info.outputPath("start-build.png")});
});
