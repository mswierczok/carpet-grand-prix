// Run against a local test server, e.g. node scripts/review-italy.js 4173 after.
// A keyboard pilot drives an actual race. Only draw frequency is reduced in the
// test browser. No changes to the route, the fleet, HUD, controls or physics.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {pilotRace} from "../tests/helpers/arcade-race-browser.js";
import {driveButton} from "../tests/helpers/racing-menu.js";
import {mkdirSync,writeFileSync} from "node:fs";

const [port="4173",label="after",device="both",dir="docs/gameplay-quality"]=process.argv.slice(2);
const stations=label==="gp"?[
  ["grid",15],["braking",135],["sweep",302],["quay",626],["marina",780],
  ["vista",1180],["cape",1445],["descent",1600],["villas",2020],["return",2690],["finish",3300]
]:[
  ["village",90],["bay",345],["quay",543],["marina",694],["ascent",971],
  ["vista",1180],["cape",1348],["descent",1520],["villas",1830],["lake",2040],
  ["return",2600]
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
    // Inspect the existing reflection uniforms only in this browser copy.
    await page.route("**/worlds3d.js*",async route=>{
      const response=await route.fetch();
      const body=(await response.text()).replace("const reflectionRange={value:0}",
        "const reflectionRange=globalThis.__reflectRange={value:0}");
      await route.fulfill({response,body});
    });
    await page.goto("http://127.0.0.1:"+port+"/carpet-grand-prix/race.html?new=single&team=t13&track=italy&quality="+quality);
    await page.clock.runFor(64);
    if(errors.length)throw Error(errors.join("\n"));
    if(!mobile){
      const jpeg=await page.evaluate(()=>{
        // Identical vertical survey of the rendered track on both builds.
        globalThis.__reviewDetail={position:[587,660,366.05],target:[587,0,366]};
        // A short driving near plane loses precision between kerbs and
        // pavement from this height. Match the game's overview near plane.
        const scene=__reviewScene;
        const original=scene.onBeforeRender;
        scene.onBeforeRender=(_renderer,_scene,camera)=>{
          if(camera.position.y>650){camera.near=50;camera.updateProjectionMatrix();}
        };
        __inspect3D.draw(__driveSnapshot,"t13",true,1/30);
        scene.onBeforeRender=original;
        globalThis.__reviewDetail=null;
        return document.querySelector("#arcadeCanvas").toDataURL("image/jpeg",.94).split(",")[1];
      });
      writeFileSync(prefix+"-overview.jpg",Buffer.from(jpeg,"base64"));
      await page.evaluate(()=>__inspect3D.resetCamera());
    }
    await driveButton(page);
    await page.evaluate(pilotRace);
    console.log("Running",prefix);
    const rows=[];
    let elapsed=0;
    for(const [name,target] of stations){
      while(await page.evaluate(()=>__driveSnapshot.visual.s)<target){
        if(elapsed>70000)throw Error("Pilot did not reach "+name);
        await page.clock.runFor(50);
        elapsed+=50;
      }
      const row=await page.evaluate(()=>{
        const state=__driveSnapshot;
        if(state.race.phase!=="racing")throw Error("Expected Italy race");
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
        const {s,x,y,heading,elevation}=state.visual;
        return {s,x,y,heading,elevation,quality,drawCalls,triangles,geometries,textures,
          range:globalThis.__reflectRange?.value??0};
      });
      if(row.quality!==quality||row.s>target+10)throw Error("Unexpected sample "+JSON.stringify(row));
      await page.screenshot({path:prefix+"-"+name+".jpg",quality:94});
      if(["marina","vista"].includes(name)){
        row.syncMs=[];
        for(let i=0;i<3;i++){
          const start=performance.now();
          await page.evaluate(()=>drawFrame());
          row.syncMs.push(Math.round(performance.now()-start));
        }
      }
      if(row.range>0&&["quay","marina","vista","cape"].includes(name)){
        row.reflectedPixels=await page.evaluate(()=>{
          const canvas=document.querySelector("#arcadeCanvas"),gl=canvas.getContext("webgl2");
          const read=()=>{
            drawFrame();
            const p=new Uint8Array(canvas.width*canvas.height*4);
            gl.readPixels(0,0,canvas.width,canvas.height,gl.RGBA,gl.UNSIGNED_BYTE,p);
            return p;
          };
          const ref=globalThis.__reflectRange, original=ref.value;
          const a=read();
          Object.defineProperty(ref,"value",{get:()=>0,set:()=>{},configurable:true});
          const b=read();
          Object.defineProperty(ref,"value",{value:original,writable:true,configurable:true});
          let changed=0;
          for(let i=0;i<a.length;i+=4)
            if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>12)changed++;
          return changed;
        });
      }
      if(errors.length)throw Error(errors.join("\n"));
      console.log(name,row.s,row.drawCalls,row.triangles,row.range);
      rows.push({name,target,...row});
      writeFileSync(prefix+".json",JSON.stringify({browser:browser.version(),viewport,rows},null,2)+"\n");
    }
    for(let i=0;i<180;i++){
      await page.clock.runFor(1000);
      if(await page.evaluate(()=>__driveSnapshot.race.phase==="finished")) break;
    }
    const finish=await page.evaluate(()=>{
      const {race,entries}=__driveSnapshot;
      if(race.finished!==13||entries.some(e=>e.timing.completed!==3||!e.timing.lastLap.valid))
        throw Error("Incomplete race or invalid final lap");
      return race.standings.map(({id,finishTime,completed,player})=>({id,finishTime,completed,player}));
    });
    if(errors.length)throw Error(errors.join("\n"));
    writeFileSync(prefix+".json",JSON.stringify({browser:browser.version(),viewport,rows,finish},null,2)+"\n");
    console.log("Finished",finish.length,finish.find(e=>e.player));
    await page.close();
  }
} finally {await browser.close();}
