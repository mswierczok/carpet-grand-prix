// Fixed review poses on the actual course. No changes to the running session.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {mkdirSync,writeFileSync} from "node:fs";
const [port,label,preset="medium"]=process.argv.slice(2);
const pass=label.startsWith("v44");
const layout=label.startsWith("layout-");
const canada=label.startsWith("river-");
const maple=label==="maple";
const realism=maple||canada||layout||pass||label.startsWith("v43");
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
  const focus=pass?{bahrain:1480,japan:765,russia:1610}[id]:{canada:2645,england:990,france:1620,korea:2300,italy:842,japan:765,bahrain:608,russia:1610}[id];
  if(pass&&!["bahrain","japan","russia"].includes(id))continue;
  const views=maple?{mobile:1990,chase:1990,swoop:2200,bend:2530,bridge:2780,falls:1050,overview:0}:canada?{mobile:1637,chase:1637,approach:1587,pack:1613,bridge:2645,river:1632,overview:0}:layout?(id==="japan"?{mobile:890,chase:890,fork:922,under:1215,exit:2190,merge:2260,overview:0}:
    {mobile:label==="layout-before"?3150:3210,chase:label==="layout-before"?3150:3210,bridge:2700,overview:0}):label==="v44-winter"?{mobile:1070,chase:1070,jump:1070,landing:1070,drift:1610}:label.startsWith("v44-urban")?{mobile:460,chase:460,cross:90,fork:903,under:1215,exit:2160,tunnel:3134}:label==="v44-crossing"?{mobile:90,chase:90,cross:123,fork:903,under:1215,exit:2160,tunnel:3134}:pass?{mobile:focus,chase:focus,...(id==="russia"?{drift:1610,ice:1650}:id==="japan"?{fork:1990,under:2270,exit:2450,cross:350}: {edge:1570,clean:1770})}:realism?{mobile:focus,chase:focus,...(label==="v43-base"?{}:{detail:center,overview:center,
    ...(id==="bahrain"?{lip:625}:id==="russia"?{bridge:1410,drift:1660}:{})})}:powder?{mobile:at,slow:at,medium:at,fast:at,boost:at,...(id==="russia"?{overview:at,viaduct:1380}:{})}:polish?{mobile:id==="italy"?880:center-100,chase:id==="italy"?842:center-65,...(id==="japan"?{slow:765,medium:765,fast:765,boost:765,tunnel:3134}:id==="bahrain"?{deposit:625}:{})}:label.startsWith("drive")?{running:0}:{mobile:center-100,...(label==="before"?{}:{chase:id==="italy"?842:id==="korea"?2300:id==="japan"?1530:center-65,detail:id==="italy"?970:center,overview:center,grid:0,...(id==="japan"?{tunnel:3134,boost:770,exit:3310}:{})})};
  if(label==="v44-crossing"&&id!=="japan")continue;
  if(preset!=="medium"&&!powder){for(const k of Object.keys(views))if(!["mobile","tunnel","boost"].includes(k))delete views[k];}
  if(powder&&(preset!=="medium"||label==="powder-base"))for(const k of Object.keys(views))if(!["mobile","fast"].includes(k))delete views[k];
  const page=await browser.newPage({viewport:{width:393,height:852}});
  const errors=[];
  page.on("pageerror",e=>errors.push(String(e)));
  page.on("console",m=>{if(m.type()==="error"){console.error(m.text().slice(0,2000));errors.push(m.text())}});
  await capture3D(page,{reviewCamera:true});
  // The review lens must drive culling too. Override only this temporary
  // Playwright response, never the game or normal chase camera.
  if(realism)await page.addInitScript(()=>{
    Object.defineProperty(CGPArcade,"WorldWeather",{configurable:true,set(api){
      Object.defineProperty(CGPArcade,"WorldWeather",{value:{create(...args){
        return globalThis.reviewWeather=api.create(...args);
      }}});
    }});
  });
  if(realism)await page.route("**/camera3d.js*",async route=>{
    const response=await route.fetch();
    const body=(await response.text()).replace("      const speed = pose.",`
      if(globalThis.__reviewDetail){
        const point=([x,y,z])=>({x,y,z});
        const {position,target}=globalThis.__reviewDetail;
        return {position:point(position),target:point(target)};
      }
      const speed = pose.`);
    await route.fulfill({response,body});
  });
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
    const row=await page.evaluate(({name,s,powder,realism})=>{
      const p=road.at(s);
      globalThis.over=name==="overview"||name==="river"||name==="falls";
      const h=road.bridge?.heightAt(s)||0;

      const views={
        england:[[520,9,266],[478,8,266]],canada:[[264,24,408],[222,9,408]],
        italy:[[553,135,823],[570,5,574]],france:[[914,113,422],[712,16,294]],
        japan:[[p.x-22*Math.cos(p.ang),8,p.y-22*Math.sin(p.ang)],[p.x,4,p.y]],
        russia:[[570,62,388],[438,18,246]],korea:[[390,165,770],[745,56,540]],
        bahrain:[[525,21,699],[450,3,565]]
      };
      if(realism){
        views.italy=[[554,63,734],[534,8,603]];
        views.korea=[[575,101,510],[742,45,410]];
        views.france=[[820,82,388],[684,19,288]];
        views.england=[[537,24,280],[475,9,263]];
        views.canada=[[251,26,408],[222,11,410]];
        views.russia=[[590,70,363],[465,16,268]];
      }
      if(realism&&road.id==="bahrain"){
        const a=road.at(604,11),b=road.at(625,21);
        views.bahrain=[[a.x,6,a.y],[b.x,.4,b.y]];
      }
      const [position,target]=views[road.id];
      globalThis.__reviewDetail=name==="falls"?{position:[774,90,249],target:[920,40,154]}:name==="river"?{position:[294,200,411],target:[294,0,373]}:name==="detail"?{position,target}:null;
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
      if(realism){

        const v=review.visual;
        v.vx=Math.cos(p.ang)*v.speed;v.vy=Math.sin(p.ang)*v.speed;
        review.race.elapsed=34;
        if(road.bank){
          road.bank.place(v);
          v.roll=road.bank.roll(v);
        }
        if(name==="pack"){
          const bots=review.entries.filter(e=>!e.player).slice(0,2);
          for(const [i,e] of bots.entries()){
            const u=1633+i*9,pt=road.at(u,i?8:-8);
            Object.assign(e.visual,v,pt,{heading:pt.ang,elevation:road.bridge.heightAt(u),pitch:road.bridge.pitchAt(u)});
          }
          review.visibleEntries=bots;
        }
        if(name==="ice"||name==="edge")Object.assign(v,road.at(s,road.roadRadius+(name==="ice"?3:-1)));
        if(road.fork&&["under","exit"].includes(name)){
          const f=road.fork,pt=f.at?f.at(s):road.at(s,f.axis(s));
          Object.assign(v,pt,{heading:f.at?pt.ang:pt.ang+Math.atan((f.axis(s+1)-f.axis(s-1))/2),elevation:f.height(s),pitch:f.pitch(s)});
        }
        if(name==="drift"||name==="lip"||name==="jump"||name==="landing"){
          const A=CGPArcade,params=A.RaceWeekend.create(CGPArcadeData.tracks[road.id],{playerTeam:"t13"}).parameters;
          const start=name==="lip"?612:s;
          let car=A.Physics.spawn(road,start);
          if(name==="lip")Object.assign(car,road.at(start,road.roadRadius-1));
          const speed=name==="lip"?68:95;
          Object.assign(car,{speed,longitudinalSpeed:speed,vx:speed*Math.cos(car.heading),vy:speed*Math.sin(car.heading)});
          const origin={...car};
          const ticks={drift:42,lip:24,jump:74,landing:100}[name];
          for(let k=0;k<ticks;k++){
            const next=A.Physics.step(car,{steer:name==="drift"?.95:0,throttle:.3,brake:0},road,params,1/120);
            car=road.snowDrive?.vertical(car,next,1/120) ?? road.snowResponse?.(car,next,params) ?? next;
            if(car.hitWall)throw Error("Wall during probe");
            reviewWeather.update({race:{elapsed:35+k/120},entries:[{id:"t13",player:true}],visual:car},"medium",false);
          }
          if(name==="drift"){
            const dx=Math.cos(origin.heading),dz=Math.sin(origin.heading);
            globalThis.__reviewDetail={position:[origin.x-7*dx-10*dz,26,origin.y-7*dz+10*dx],
              target:[car.x-8*dx,0,car.y-8*dz]};
          }
          Object.assign(v,car);
          review.race.elapsed=35+(ticks-1)/120;
          if(name==="jump"&&!car.snow.air||name==="landing"&&!car.snow.landing)throw Error(JSON.stringify(car));
        }
      }
      if(powder){
        const v=review.visual;
        v.vx=Math.cos(p.ang)*v.speed;v.vy=Math.sin(p.ang)*v.speed;
        review.race.elapsed=v.speed;
      }
      if(name==="boost")review.visual.equipment={gear:{version:2,rocket:3,duration:3},active:238,cool:0};
      __inspect3D.setMotion?.(name==="detail"||name==="drift"?"off":"auto",true);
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
      if(rain&&!over&&(rain.visible===(name==="tunnel"||name==="under"&&!!road.fork)))throw Error("Rain gate "+name);
      if(rain&&name==="boost"&&(!spray.visible||motion.trail!==1))throw Error("Missing spray or boost");
      const particles=__reviewScene.getObjectByName("dust")||__reviewScene.getObjectByName("powder");
      if(["lip","drift"].includes(name)&&!particles?.count)throw Error("Missing wheel plume");
      globalThis.plumeMesh=particles||spray;
      return {name,quality,...(["lip","drift","jump","landing"].includes(name)?{car:review.visual}:{}),...(realism||powder?{particles:particles?.count||spray?.count||0}:{}),rain:rain?.visible,spray:spray?.count,dust:__reviewScene.getObjectByName("dust")?.count,drawCalls,triangles,textures,meshes,visible,submitted:shown.size,motion,detail,times:[]};
    },{name,s,powder,realism});
    if(realism?["mobile","chase","jump","landing"].includes(name):powder&&name!=="overview"||polish||["running","mobile","boost","tunnel"].includes(name))for(let i=0;i<(powder||polish||realism?3:4);i++){
      const a=await metrics();await page.evaluate(()=>frame());const b=await metrics();
      row.times.push(["TaskDuration","Timestamp"].map(k=>Math.round((b[k]-a[k])*10000)/10));
    }
    if((powder&&name==="fast"||realism&&name==="chase")&&row.particles){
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
