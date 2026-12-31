// Run against a local test server, e.g. node scripts/review-vineyard.js 4173 after.
// A keyboard pilot drives an actual race. Only draw frequency is reduced in the
// test browser. No changes to the route, the fleet, HUD, controls or physics.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {pilotRace} from "../tests/helpers/arcade-race-browser.js";
import {driveButton} from "../tests/helpers/racing-menu.js";
import {mkdirSync,writeFileSync} from "node:fs";

const [port="4173",label="after",device="both",dir="docs/france-vineyard"]=process.argv.slice(2);
const stations=[
  ["approach",60],["bend",164],["climb",255],["fork",377],
  ["terraces",535],["valley",686],["merge",927],["outlook",1085],
];
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({
  executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
  args:["--enable-unsafe-swiftshader"],
});
try {
  for(const mobile of [false,true]){
    const profile=mobile?"mobile":"desktop";
    if(device!=="both"&&device!==profile)continue;
    const prefix=dir+"/"+label+"-"+profile;
    const viewport=mobile?{width:667,height:375}:{width:960,height:540};
    const quality=mobile?"low":"medium";
    const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
    page.setDefaultTimeout(120000);
    const errors=[];
    page.on("pageerror",e=>errors.push(String(e)));
    page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    await capture3D(page,{reviewCamera:true,renderEvery:10000});
    await page.goto("http://127.0.0.1:"+port+"/carpet-grand-prix/race.html?new=single&team=t13&track=france&quality="+quality);
    await page.clock.runFor(64);
    if(errors.length)throw Error(errors.join("\n"));
    await driveButton(page);
    await page.evaluate(pilotRace);
    console.log("Running",prefix);
    const rows=[];
    let elapsed=0;
    for(const [name,target] of stations){
      while(await page.evaluate(()=>__driveSnapshot.visual.s)<target){
        if(elapsed>30000)throw Error("Pilot did not reach "+name);
        await page.clock.runFor(50);
        elapsed+=50;
      }
      const row=await page.evaluate(()=>{
        const state=__driveSnapshot;
        if(state.race.circuit!==3||state.race.phase!=="racing")throw Error("Expected France V3 race");
        const canvas=document.querySelector("#arcadeCanvas"),gl=canvas.getContext("webgl2");
        globalThis.drawFrame=()=>{
          __inspect3D.draw(state,state.race.playerTeam,false,1/30);
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
          if(gl.getError())throw Error("WebGL error");
        };
        // Restart the normal chase rig at this actual pose to avoid interpolating
        // over several seconds of skipped frames.
        __inspect3D.resetCamera();
        drawFrame();
        const {quality,drawCalls,triangles,geometries,textures}=__inspect3D.diagnostics();
        const count=name=>{
          const mesh=__reviewScene.getObjectByName(name);
          if(!mesh)throw Error("Missing "+name);
          return mesh.visible?mesh.count:0;
        };
        const {s,x,y,heading}=state.visual;
        return {s,x,y,heading,quality,drawCalls,triangles,geometries,textures,
          nearVines:count("france-vines"),farVines:count("france-distant-vines")};
      });
      if(row.quality!==quality||row.s>target+10)throw Error("Unexpected sample "+JSON.stringify(row));
      await page.screenshot({path:prefix+"-"+name+".jpg",quality:94});
      if(["climb","terraces"].includes(name)){
        row.syncMs=[];
        for(let i=0;i<3;i++){
          const start=performance.now();
          await page.evaluate(()=>drawFrame());
          row.syncMs.push(Math.round(performance.now()-start));
        }
      }
      if(errors.length)throw Error(errors.join("\n"));
      console.log(name,row.s,row.drawCalls,row.triangles,row.nearVines,row.farVines);
      rows.push({name,target,...row});
      writeFileSync(prefix+".json",JSON.stringify({browser:browser.version(),viewport,rows},null,2)+"\n");
    }
    await page.close();
  }
} finally {await browser.close();}
