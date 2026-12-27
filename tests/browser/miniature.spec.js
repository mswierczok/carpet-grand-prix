import {test,expect} from "@playwright/test";
import {capture3D} from "../helpers/arcade-browser.js";

test("Miniaturwelt: Randbewegung, Boost und scharfe Bildmitte",async({page})=>{
  test.setTimeout(180000);
  await capture3D(page);
  await page.goto("race.html?new=single&team=t13&track=korea&quality=medium");
  await page.clock.runFor(64);
  const rows=await page.evaluate(()=>{
    const r=__inspect3D,s=structuredClone(__driveSnapshot);
    s.paused=false;
    const gl=document.querySelector("#arcadeCanvas").getContext("webgl2");
    const strip=new Uint8Array(4*gl.drawingBufferWidth);
    function sample(kmh,active=0,mode="medium",zoom=true){
      const car=s.visual;
      car.speed=car.longitudinalSpeed=kmh/(CGPArcade.Physics.parameters.metersPerUnit*3.6);
      car.equipment={gear:{...CGPArcade.SpecialItems.empty(2),rocket:3,duration:2},active,cool:0};
      r.setMotion(mode,zoom);
      const before=JSON.stringify(s);
      r.draw(s,s.race.playerTeam,false,1/30);
      gl.readPixels(0,Math.floor(gl.drawingBufferHeight*.53),strip.length/4,1,gl.RGBA,gl.UNSIGNED_BYTE,strip);
      const d=r.diagnostics();
      if(JSON.stringify(s)!==before||gl.getError())throw Error("Ungültiges Rendering");
      return {...d.motion,detail:d.detail,edge:[...strip.slice(0,80)],center:[...strip.slice(strip.length/2,strip.length/2+12)]};
    }
    // Compare exactly equal poses without the chase spring from the previous speed.
    const rows=[0,50,100,150,185].map(speed=>{r.resetCamera();return sample(speed);});
    r.resetCamera();
    rows.push(sample(185,0,"off"),sample(185,350),sample(185,90),sample(185),sample(185,20,"off",false));
    s.paused=true;rows.push(sample(150));
    s.paused=false;
    r.resetCamera();
    r.setQuality("low");
    rows.push(sample(115,0,"auto"),sample(115,120,"auto",false),sample(0,100,"auto"));
    return rows;
  });
  for(let i=1;i<=4;i++)expect(rows[i].amount).toBeGreaterThan(rows[i-1].amount);
  expect(rows[4].center).toEqual(rows[5].center);
  expect(rows[4].edge).not.toEqual(rows[5].edge);
  expect(rows[4].edge.some(v=>v>20&&v<255)).toBe(true);
  expect(rows[6].amount).toBeGreaterThan(rows[4].amount);
  expect(rows[7].zoom).toBeGreaterThan(rows[6].zoom);
  expect(rows[8].zoom).toBeLessThan(rows[7].zoom);
  expect(rows[9].zoom).toBe(0);
  expect(rows[10].amount).toBe(0);
  expect(rows[11].amount).toBeGreaterThan(0);
  expect(rows[12].amount).toBeGreaterThan(2*rows[11].amount);
  expect(rows[12].pull).toBe(0);
  expect(rows[13].amount).toBe(0);
  expect(rows[7].trail).toBe(1);
  expect(rows[8].trail).toBeGreaterThan(0);
  expect(rows[8].trail).toBeLessThan(1);
  expect(rows[0].detail.towers).toBeGreaterThan(32);
  expect(rows[0].detail.chunks).toBeGreaterThan(8);
  await page.locator("#motionBlur").evaluate(s=>{s.value="low";s.dispatchEvent(new Event("change"))});
  await page.locator("#boostCamera").evaluate(s=>{s.value="off";s.dispatchEvent(new Event("change"))});
  await page.reload();
  await expect(page.locator("#motionBlur")).toHaveValue("low");
  await expect(page.locator("#boostCamera")).toHaveValue("off");
});
