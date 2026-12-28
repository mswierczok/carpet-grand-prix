// Fixed review poses on the actual course. No changes to the running session.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {mkdirSync,writeFileSync} from "node:fs";
const [port,label,preset="medium"]=process.argv.slice(2);
const polish=label.startsWith("v41");
const powder=label.startsWith("powder-");
const dir="docs/world-v4/"+label;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--enable-unsafe-swiftshader"]});
try {
 const poses={canada:2700,england:1050,italy:1310,france:1690,japan:460,bahrain:1500,korea:540,russia:1436};
 for(const [id,center] of Object.entries(poses)){
  if(process.argv[5]&&!process.argv[5].split(",").includes(id))continue;
  if(powder&&!["bahrain","russia"].includes(id))continue;
  const at=id==="bahrain"?1460:1560;
  const views=powder?{mobile:at,slow:at,medium:at,fast:at,boost:at,...(id==="russia"?{overview:at,viaduct:1380}:{})}:polish?{mobile:id==="italy"?880:center-100,chase:id==="italy"?842:center-65,...(id==="japan"?{slow:765,medium:765,fast:765,boost:765,tunnel:3134}:id==="bahrain"?{deposit:625}:{})}:label.startsWith("drive")?{running:0}:{mobile:center-100,...(label==="before"?{}:{chase:id==="italy"?842:id==="korea"?2300:id==="japan"?1530:center-65,detail:id==="italy"?970:center,overview:center,grid:0,...(id==="japan"?{tunnel:3134,boost:770,exit:3310}:{})})};
  if(preset!=="medium"&&!powder){for(const k of Object.keys(views))if(!["mobile","tunnel","boost"].includes(k))delete views[k];}
  if(powder&&(preset!=="medium"||label==="powder-base"))for(const k of Object.keys(views))if(!["mobile","fast"].includes(k))delete views[k];
  const page=await browser.newPage({viewport:{width:393,height:852}});
  const errors=[];
  page.on("pageerror",e=>errors.push(String(e)));
  page.on("console",m=>{if(m.type()==="error"){console.error(m.text().slice(0,2000));errors.push(m.text())}});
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
      __inspect3D.draw(review,review.race.playerTeam,globalThis.over,1/30);
      const gl=document.querySelector("#arcadeCanvas").getContext("webgl2");
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
      if(gl.getError())throw Error("WebGL error");
    };
  },id);
  const rows=[];
  for(const [name,s] of Object.entries(views)){
    if(powder&&name!=="mobile"&&page.viewportSize().width<500||name==="chase"||name==="grid"&&page.viewportSize().width<500){await page.setViewportSize({width:960,height:540});await page.clock.runFor(64);}
    const row=await page.evaluate(({name,s,powder})=>{
      const p=road.at(s);
      globalThis.over=name==="overview";
      const h=road.bridge?.heightAt(s)||0;

      const views={
        england:[[520,9,266],[478,8,266]],canada:[[264,24,408],[222,9,408]],
        italy:[[553,135,823],[570,5,574]],france:[[914,113,422],[712,16,294]],
        japan:[[p.x-22*Math.cos(p.ang),8,p.y-22*Math.sin(p.ang)],[p.x,4,p.y]],
        russia:[[570,62,388],[438,18,246]],korea:[[390,165,770],[745,56,540]],
        bahrain:[[525,21,699],[450,3,565]]
      };
      const [position,target]=views[road.id];
      globalThis.__reviewDetail=name==="detail"?{position,target}:null;
      globalThis.review=structuredClone(__driveSnapshot);
      review.paused=false;
      if(name==="running"){
        const session=CGPArcade.RaceWeekend.create(CGPArcadeData.tracks[road.id],{playerTeam:"t13"});
        session.pause(false);
        for(let i=0;i<136;i++)session.advance({throttle:1,brake:0,steer:0},1/30);
        globalThis.review=session.snapshot();
        if(!review.visual.speed||review.entries.length!==13)throw Error("Inactive field");
      }else if(name!=="grid")Object.assign(review.visual,{s,x:p.x,y:p.y,heading:p.ang,speed:122,longitudinalSpeed:122,elevation:h,pitch:road.bridge?.pitchAt(s)||0});
      if(["slow","medium","fast","boost","tunnel","deposit"].includes(name)){
        const speed=({slow:35,medium:96,fast:170,boost:222})[name]||122;
        Object.assign(review.visual,{speed,longitudinalSpeed:speed,vx:speed*Math.cos(p.ang),vy:speed*Math.sin(p.ang)});
        review.race.elapsed=10;
      }
      if(powder){
        const v=review.visual;
        v.vx=Math.cos(p.ang)*v.speed;v.vy=Math.sin(p.ang)*v.speed;
        review.race.elapsed=v.speed;
      }
      if(name==="boost")review.visual.equipment={gear:{version:2,rocket:3,duration:3},active:238,cool:0};
      __inspect3D.setMotion?.(name==="detail"?"off":"auto",true);
      __inspect3D.resetCamera();
      if(name==="running"||name==="mobile"||name==="boost"||name==="tunnel")frame();
      const shown=new Set(),restore=[];
      __reviewScene.traverseVisible(n=>{if(n.isMesh){const prior=n.onBeforeRender;restore.push(()=>{n.onBeforeRender=prior});n.onBeforeRender=function(...args){shown.add(n);return prior.apply(this,args)};}});
      frame();restore.forEach(fn=>fn());
      let meshes=0,visible=0;
      __reviewScene.traverse(n=>{if(n.isMesh)meshes++});
      __reviewScene.traverseVisible(n=>{if(n.isMesh)visible++});
      const {drawCalls,triangles,textures,motion,detail,quality}=__inspect3D.diagnostics();
      const rain=__reviewScene.getObjectByName("rain"),spray=__reviewScene.getObjectByName("spray");
      if(rain&&!over&&(rain.visible===(name==="tunnel")))throw Error("Rain gate "+name);
      if(rain&&name==="boost"&&(!spray.visible||motion.trail!==1))throw Error("Missing spray or boost");
      const particles=__reviewScene.getObjectByName("dust")||__reviewScene.getObjectByName("powder");
      globalThis.plumeMesh=particles;
      return {name,quality,...(powder?{particles:particles?.count||0}:{}),rain:rain?.visible,spray:spray?.count,dust:__reviewScene.getObjectByName("dust")?.count,drawCalls,triangles,textures,meshes,visible,submitted:shown.size,motion,detail,times:[]};
    },{name,s,powder});
    if(powder&&name!=="overview"||polish||["running","mobile","boost","tunnel"].includes(name))for(let i=0;i<(powder||polish?3:4);i++){
      const a=await metrics();await page.evaluate(()=>frame());const b=await metrics();
      row.times.push(["TaskDuration","Timestamp"].map(k=>Math.round((b[k]-a[k])*10000)/10));
    }
    if(powder&&name==="fast"&&row.particles){
      await page.evaluate(()=>{plumeMesh.material.visible=false;frame()});
      row.withoutPlume=[];
      for(let i=0;i<3;i++){
        const a=await metrics();await page.evaluate(()=>frame());const b=await metrics();
        row.withoutPlume.push(Math.round((b.Timestamp-a.Timestamp)*10000)/10);
      }
      await page.evaluate(()=>plumeMesh.material.visible=true);
    }
    const jpg=await page.evaluate(()=>{ frame();return document.querySelector("#arcadeCanvas").toDataURL("image/jpeg",.9).split(",")[1]; });
    writeFileSync(dir+"/"+id+"-"+name+".jpg",Buffer.from(jpg,"base64"));
    if(errors.length)throw Error(errors.join("\n").slice(0,1600));
    console.log(id,name,row.drawCalls,row.triangles);rows.push(row);
    writeFileSync(dir+"/"+id+".json",JSON.stringify(rows,null,2));
  }
  await page.close();
 }
} finally {await browser.close()}
