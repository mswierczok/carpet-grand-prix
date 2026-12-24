// Test server: npm run serve:test. Use the same observer as the calendar regression.
import {chromium,devices} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {mkdirSync,writeFileSync} from "node:fs";
const output="dist/country",ids=process.argv.slice(2);
if(!ids.length)ids.push("bahrain","canada","korea","france","england","russia","italy","japan","switzerland","south-africa","china","australia");
mkdirSync(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--enable-unsafe-swiftshader"]});
try{
 for(const [mode,opts] of [["desktop",{viewport:{width:960,height:540}}],["mobile",{...devices["Pixel 7"],deviceScaleFactor:1}]]){
  const page=await browser.newPage(opts);
  page.setDefaultTimeout(90000);
  await capture3D(page,{reviewCamera:true});
  page.on("pageerror",error=>console.error(error));
  for(const id of ids){
    await page.goto("http://127.0.0.1:"+(process.env.CGP_TEST_PORT||4173)+"/carpet-grand-prix/race.html?new=single&team=t13&track="+id+(mode==="mobile"?"&quality=low":""));
    await page.clock.runFor(64);
    const row=await page.evaluate(()=>{
      __inspect3D.draw(__driveSnapshot,__driveSnapshot.race.playerTeam,false,1/60);
      const stats=__inspect3D.diagnostics(),sites=__reviewScene.getObjectByName("country-details").userData.sites;
      return {id:stats.world.theme,triangles:stats.triangles,calls:stats.drawCalls,sites};
    });
    if(row.id!==(id==="bahrain"?"carpet-desert":id)||!row.sites.length||row.triangles>=90000||row.calls>190)throw Error(JSON.stringify(row).slice(0,200));
    const file=output+"/"+mode+"-"+id;
    writeFileSync(file+".json",JSON.stringify(row));
    await page.locator("#arcadeCanvas").screenshot({path:file+"-grid.png"});
    await page.addStyleTag({content:"#arcadeCanvas ~ * { visibility: hidden !important }"});
    await page.evaluate(({at,scale})=>{
      const dx=Math.sin(at.ang),dz=Math.cos(at.ang),d=innerWidth<innerHeight?87:58;
      globalThis.__reviewDetail={position:[at.x-dx*d+dz*21,34,at.y+dz*d+dx*21],target:[at.x,11*scale,at.y]};
      __inspect3D.draw(__driveSnapshot,__driveSnapshot.race.playerTeam,false,1/60);
    },row.sites[0]);
    await page.locator("#arcadeCanvas").screenshot({path:file+".png"});
    console.log(mode,id,row.triangles,row.calls);
  }
  await page.close();
 }
}finally{await browser.close();}
