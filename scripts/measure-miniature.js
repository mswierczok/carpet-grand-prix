// Fixed review poses on the actual course. No changes to the running session.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {mkdirSync,writeFileSync} from "node:fs";
const [port,label,preset="medium"]=process.argv.slice(2);
const dir="dist/miniature/"+label;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--enable-unsafe-swiftshader"]});
try {
 for(const [id,views] of Object.entries({
  korea:{ridge:150,cliff:355,lookout:535,arrival:1770,boulevard:2175,city:3130,spire:2550,skyline:2640,turn:2800,boost:3130,off:3130},
  bahrain:{dunes:1400,desert:1530,side:1500}
 })){
  const page=await browser.newPage({viewport:{width:393,height:852}});
  const errors=[];
  page.on("pageerror",e=>errors.push(String(e)));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await capture3D(page,{reviewCamera:true});
  await page.goto("http://127.0.0.1:"+port+"/carpet-grand-prix/race.html?new=single&team=t13&track="+id+"&quality="+preset);
  await page.clock.runFor(64);
  await page.addStyleTag({content:"body *:not(#arcadeCanvas){visibility:hidden!important} #arcadeCanvas{visibility:visible!important}"});
  const cdp=await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const metrics=async()=>Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
  await page.evaluate(id=>{
    globalThis.road=CGPArcade.RaceWeekend.create(CGPArcadeData.tracks[id]).surface;
    globalThis.frame=()=>{
      __inspect3D.draw(review,review.race.playerTeam,false,1/30);
      const gl=document.querySelector("#arcadeCanvas").getContext("webgl2");
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      if(gl.getError())throw Error("WebGL error");
    };
  },id);
  const rows=[];
  for(const [name,s] of Object.entries(views)){
    const row=await page.evaluate(({name,s})=>{
      const p=road.at(s);
      globalThis.__reviewDetail=name==="side"?{position:[525,18,699],target:[450,3,565]}:name==="skyline"?{position:[390,165,770],target:[745,56,540]}:null;
      globalThis.review=structuredClone(__driveSnapshot);
      review.paused=false;
      Object.assign(review.visual,{s,x:p.x,y:p.y,heading:p.ang,speed:122,longitudinalSpeed:122,elevation:road.bridge.heightAt(s),pitch:road.bridge.pitchAt(s)});
      if(name==="boost")review.visual.equipment={gear:{version:2,rocket:3,duration:2},active:238,cool:0};
      __inspect3D.setMotion?.(name==="off"?"off":"auto",true);
      __inspect3D.resetCamera();
      frame();
      const shown=new Set(),restore=[];
      __reviewScene.traverseVisible(n=>{if(n.isMesh){const prior=n.onBeforeRender;restore.push(()=>{n.onBeforeRender=prior});n.onBeforeRender=function(...args){shown.add(n);return prior.apply(this,args)};}});
      frame();restore.forEach(fn=>fn());
      let meshes=0,visible=0;
      __reviewScene.traverse(n=>{if(n.isMesh)meshes++});
      __reviewScene.traverseVisible(n=>{if(n.isMesh)visible++});
      const {drawCalls,triangles,textures,motion,detail}=__inspect3D.diagnostics();
      return {name,drawCalls,triangles,textures,meshes,visible,submitted:shown.size,motion,detail,times:[]};
    },{name,s});
    if(["city","boost","off","dunes"].includes(name))for(let i=0;i<6;i++){
      const a=await metrics();await page.evaluate(()=>frame());const b=await metrics();
      row.times.push(["TaskDuration","Timestamp"].map(k=>Math.round((b[k]-a[k])*10000)/10));
    }
    await page.locator("#arcadeCanvas").screenshot({path:dir+"/"+name+".png"});
    if(errors.length)throw Error(errors.join("\n").slice(0,1600));
    rows.push(row);
    writeFileSync(dir+"/"+id+".json",JSON.stringify(rows,null,2));
  }
  await page.close();
 }
} finally {await browser.close()}
