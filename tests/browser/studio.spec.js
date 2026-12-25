import {test,expect} from "@playwright/test";
import {capture3D} from "../helpers/arcade-browser.js";

test("Studio: Frankreich V2, HDR, Touch und Rückkehr zum Direktbild",async({page},info)=>{
  test.setTimeout(180000);
  const errors=[];
  page.on("pageerror",e=>errors.push(String(e)));
  page.on("console",m=>{if(m.text().includes("Shader Error"))errors.push(m.text());});
  await capture3D(page,{reviewCamera:true,renderEvery:120});
  const mobile=info.project.name.includes("mobile");
  await page.setViewportSize(mobile?{width:393,height:852}:{width:1366,height:768});
  await page.goto("race.html?new=single&team=t13&track=france&quality=high");
  await page.clock.runFor(64);
  const stats=await page.evaluate(()=>{
    const draw=()=>__inspect3D.draw(__driveSnapshot,"t13",false,1/60);
    draw();
    const high=__inspect3D.diagnostics(),canvas=document.querySelector("#arcadeCanvas");
    const gl=canvas.getContext("webgl2"),buf=new Uint8Array(64*64*4);
    gl.readPixels(canvas.width/2,canvas.height/2,64,64,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    const colors=new Set(buf).size;
    const scene=__reviewScene;
    let bump=false;
    scene.traverse(m=>{if(m.material?.normalMap?.image?.data)bump=true;});
    const result={colors,bump,width:canvas.width,height:canvas.height,targets:high.targets};
    __inspect3D.setQuality("low");draw();
    result.low=__inspect3D.diagnostics().targets;
    return result;
  });
  expect(stats.colors).toBeGreaterThan(10);
  expect(stats.bump).toBe(true);
  expect(stats.targets).toEqual([[stats.width,stats.height],[Math.ceil(stats.width/4),Math.ceil(stats.height/4)]]);
  expect(stats.low).toEqual([]);
  await page.locator("#startQualifying").click();
  await page.clock.runFor(3650);
  for(const size of mobile?[{width:393,height:852},{width:320,height:568}]:[{width:1366,height:768}]){
    await page.setViewportSize(size);
    await page.clock.runFor(50);
    for(const direction of ["left","right","brake","throttle"]){
      await expect(page.locator('[data-drive="'+direction+'"]')).toBeInViewport({ratio:1});
    }
    await page.screenshot({path:"dist/graphics/france-"+size.width+".png"});
  }
  expect(errors).toEqual([]);
});
