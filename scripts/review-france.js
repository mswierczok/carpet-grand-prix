// Fixed stations on the actual circuit, using the game's own chase camera.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {mkdirSync,writeFileSync} from "node:fs";
const [port="4173",dir="docs/france-v3",filter="",device="both"] = process.argv.slice(2);
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--enable-unsafe-swiftshader"]});
try {
  for (const mobile of [false,true]) {
    if (device!=="both"&&device!==(mobile?"mobile":"desktop"))continue;
    const viewport=mobile?{width:667,height:375}:{width:960,height:540};
    const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
    const errors=[];
    page.on("pageerror",e=>errors.push(String(e)));
    page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
    await capture3D(page,{reviewCamera:true});
    await page.goto("http://127.0.0.1:"+port+"/carpet-grand-prix/race.html?new=single&team=t13&track=france&quality="+(mobile?"low":"medium"),{timeout:120000});
    await page.clock.runFor(64);
    if(errors.length)throw Error(errors.join("\n"));
    const {version,views}=await page.evaluate(mobile=>{
      const road=globalThis.road=CGPArcade.RaceWeekend.create(CGPArcadeData.tracks.france).surface;
      const f=road.fork;
      return {version:__driveSnapshot.race.circuit,views:{
        grid:[null],...(!mobile?{overview:[null],...(f?{estate:[null]}:{})}:{}),
        ...(f?{fork:[f.from-33],slope:[f.from+133],portal:[f.enter-42,true],
          vault:[(f.enter+f.leave)/2,true],exit:[f.leave-10,true],merge:[f.to-32,true]}:{slope:[1620]})
      }};
    },mobile);
    const rows=[];
    for(const [name,[s,branch]] of Object.entries(views)){
      if(filter&&!filter.split(",").includes(name))continue;
      const {jpeg,...row}=await page.evaluate(({name,s,branch})=>{
        // The extra oblique inspection lens uses the uncropped overview
        // geometry. All driving views keep the standard chase rig.
        globalThis.__reviewDetail=name==="estate"?
          {position:[836,226,697],target:[993,25,361]}:null;
        const review=structuredClone(__driveSnapshot);
        review.paused=false;
        if(s!==null){
          const p=branch?road.fork.at(s):road.at(s);
          Object.assign(review.visual,{s,x:p.x,y:p.y,heading:p.ang,speed:90,longitudinalSpeed:90,
            vx:90*Math.cos(p.ang),vy:90*Math.sin(p.ang),elevation:road.bridge.heightAt(s),
            pitch:branch?road.fork.pitch(s):road.bridge.pitchAt(s)});
          review.race.elapsed=34;
          review.visibleEntries=[];
        }
        const canvas=document.querySelector("#arcadeCanvas"),gl=canvas.getContext("webgl2");
        globalThis.frame=()=>{
          __inspect3D.draw(review,review.race.playerTeam,name==="overview"||name==="estate",1/30);
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
          if(gl.getError())throw Error("WebGL error");
        };
        __inspect3D.resetCamera();
        frame();
        const {quality,drawCalls,triangles,geometries,textures}=__inspect3D.diagnostics();
        return {name,s,quality,drawCalls,triangles,geometries,textures,
          jpeg:canvas.toDataURL("image/jpeg",.94).split(",")[1]};
      },{name,s,branch});
      const prefix=dir+"/v"+version+"-"+(mobile?"mobile":"desktop");
      writeFileSync(prefix+"-"+name+".jpg",Buffer.from(jpeg,"base64"));
      if(["grid","slope","vault"].includes(name)){
        row.syncMs=[];
        for(let i=0;i<3;i++){
          const start=performance.now();
          await page.evaluate(()=>frame());
          row.syncMs.push(Math.round(performance.now()-start));
        }
      }
      console.log(prefix,row);
      rows.push(row);
      writeFileSync(prefix+".json",JSON.stringify({viewport,rows},null,2)+"\n");
    }
    if(errors.length)throw Error(errors.join("\n"));
    await page.close();
  }
} finally {await browser.close();}
