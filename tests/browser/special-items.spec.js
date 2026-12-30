import {test,expect} from "@playwright/test";
import {runProgressFixture} from "../helpers/run-progress-fixture.js";
import {capture3D} from "../helpers/arcade-browser.js";
import {loadArcade} from "../helpers/arcade.js";
import {advanceFixture} from "../helpers/run-fixtures.js";
import {enterRunStation} from "../helpers/run-selector.js";
const key="carpet_gp_roguelite_run_v1";
let event,second;
test.beforeAll(()=>{
  test.setTimeout(180000);
  const A=loadArcade({race:true}).api,R=A.RogueliteRun;
  const {finished}=runProgressFixture(5);
  event=R.enterEvent(R.chooseWorkshop(finished,"braking"),"event-a");
  second=R.enterEvent(advanceFixture(A,R.completeEvent(event,"rocket"),finished.campaign.weekend,1),"event-d");
});
async function open(page,run,offline=false){
  await capture3D(page,{renderEvery:180});
  await page.addInitScript(({key,run})=>{
    if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:1,kind:"roguelite-save",active:run,archive:[]}));
  },{key,run});
  if(offline){
    const {createRunOffline}=await import("../../scripts/build-arcade-offline.js");
    const body=createRunOffline();
    await page.route("**/*",route=>route.request().url().endsWith("carpet-grand-prix-run-offline.html")
      ?route.fulfill({contentType:"text/html",body}):route.abort());
  }
  await page.goto(offline?"carpet-grand-prix-run-offline.html":"run.html");
  if(!await page.locator("#runEventDialog").isVisible())await enterRunStation(page,run.phase.currentNode);
}
test("Party-Modus · Ausrüstung, HUD und gleichzeitige Eingaben",async({page},info)=>{
  test.setTimeout(180000);
  const mobile=info.project.name.startsWith("mobile");
  const sizes=mobile?[[393,852],[320,568]]:[[1366,768],[1920,1080]];
  await page.setViewportSize({width:sizes[0][0],height:sizes[0][1]});
  await open(page,event);
  await expect(page.locator("#runEventDialog")).toBeVisible();
  expect(await page.locator(".run-item-detail img").evaluateAll(async images=>{
    await Promise.all(images.map(i=>i.decode()));return images.length;
  })).toBe(3);
  await page.locator("[data-choice=rocket]").click();
  await enterRunStation(page,"canada");
  await page.clock.runFor(250);
  await page.locator("#startQualifying").click();
  await page.clock.runFor(3600);
  const fire=page.locator("#fireRocket");
  for(const [width,height] of sizes){
    await page.setViewportSize({width,height});
    await page.clock.runFor(100);
    await expect(fire).toBeInViewport({ratio:1});
    expect(await fire.evaluate(b=>{
      const r=b.getBoundingClientRect();
      return r.left<innerWidth/4&&r.bottom<=document.querySelector("[data-drive=left]").getBoundingClientRect().top&&r.width>=44&&r.height>=44&&[...document.querySelectorAll("[data-drive],#openSettings,.hud-speed")].every(e=>{
        const q=e.getBoundingClientRect();
        return q.left>=r.right||q.right<=r.left||q.bottom<=r.top||q.top>=r.bottom;
      });
    })).toBe(true);
  await page.evaluate(()=>__inspect3D.draw(__driveSnapshot,"t13",false,1/60));
    await page.screenshot({path:info.outputPath(width+".png")});
  }
  if(mobile){
    for(const [id,selector] of ["[data-drive=left]","[data-drive=throttle]","#fireRocket"].entries())
      await page.locator(selector).dispatchEvent("pointerdown",{pointerId:id+1,pointerType:"touch",button:0});
  }else{
    await page.keyboard.down("w");await page.keyboard.down("a");await page.keyboard.down("e");
  }
  await page.clock.runFor(400);
  await expect(page.locator("#boostTrails")).toBeVisible();
  expect(await page.evaluate(()=>__driveSnapshot.car.steering)).not.toBe(0);
  await page.evaluate(()=>__inspect3D.draw(__driveSnapshot,"t13",false,1/60));
  await page.screenshot({path:info.outputPath("boost.png")});
  await page.clock.runFor(900);
  await expect(fire).toBeDisabled();
  await expect(fire).toContainText("25s");
});
test("Party-Modus · Upgrade erst nach Bestätigung",async({page})=>{
  await open(page,second,true);
  await page.locator(".run-item-detail img").first().evaluate(i=>i.decode());
  await page.locator("[data-choice=rocket]").click();
  await page.keyboard.press("Escape");
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).active,key);
  expect((await read()).decisions).toHaveLength(1);
  await page.locator("[data-choice=rocket]").click();
  await page.locator("[data-upgrade=cooldown]").click();
  await page.reload();
  expect((await read()).build.items).toMatchObject([{level:2,description:"1 s Schub / 20 s Abklingzeit"}]);
});

for(const [width,height] of [[667,375],[932,430]]){
  test(`Querformat ${width} · Event, Gegenstandsdetails und Build bleiben erreichbar`,async({page},info)=>{
    await page.setViewportSize({width,height});
    await open(page,event);
    const dialog=page.locator("#runEventDialog");
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1)).toBe(true);
    await page.screenshot({path:info.outputPath("event-"+width+".png"),scale:"css"});
    await page.locator(".run-item-detail").first().click();
    await page.locator("#runInfoDialog button").first().click();
    await page.locator("[data-choice=rocket]").click();
    await expect(dialog).toBeHidden();
    await page.locator("#runIdentityDetails").click();
    await expect(page.locator("#runInfoDialog .run-build-item")).toBeVisible();
    await page.screenshot({path:info.outputPath("build-"+width+".png"),scale:"css"});
    await page.locator("#runInfoDialog button").first().click();
  });
}
