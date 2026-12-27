// Fixed visual replay. Serve either checkout at /carpet-grand-prix/ on the given port.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {mkdirSync,writeFileSync} from "node:fs";
const [port,label]=process.argv.slice(2), dir="dist/phase0/"+label;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--enable-unsafe-swiftshader"]});
const results=[];
try{
 for(const [id,width,height] of [["korea",393,852],["korea",1280,720],["japan",393,852],["bahrain",393,852],["russia",393,852]]){
  const page=await browser.newPage({viewport:{width,height}});
  const errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await capture3D(page);
  await page.goto("http://127.0.0.1:"+port+"/carpet-grand-prix/race.html?new=single&team=t13&track="+id+"&quality=medium");
  await page.clock.runFor(64);
  const max=await page.evaluate(id=>{
   const road=CGPArcade.RaceWeekend.create(CGPArcadeData.tracks[id]).surface;
   const canvas=document.querySelector("#arcadeCanvas"),gl=canvas.getContext("webgl2"),buf=new Uint8Array(4);
   const r=__inspect3D,state=structuredClone(__driveSnapshot);
   const top=state.entries.find(e=>e.player).performance.parameters.maxSpeed*1.08;
   state.paused=false;
   globalThis.pose=({s,speed=top,level=3,active=0,t=0,mode="auto",reset=true,reps=0})=>{
    if(id==="japan")s+=CGPArcadeData.japanV4.pov.tunnel.center;
    if(id==="russia")s+=road.bridge.specs[0].center;
    const p=road.at(s),v=speed/1.08,car=state.visual;
    Object.assign(car,{s,x:p.x,y:p.y,heading:p.ang,vx:v*Math.cos(p.ang),vy:v*Math.sin(p.ang),speed:v,longitudinalSpeed:v,
     elevation:road.bridge.heightAt(s),pitch:road.bridge.pitchAt(s),equipment:{gear:{...CGPArcade.SpecialItems.empty(2),rocket:level,duration:level-1},active,cool:0}});
    state.race.elapsed=10+t;
    r.setMotion(mode,true);
    if(reset)r.resetCamera();
    const draw=()=>{
     r.draw(state,state.race.playerTeam,false,1/12);
     gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
     if(gl.getError())throw Error("WebGL error");
    };
    draw();if(reset)draw();
    const {motion,drawCalls,triangles}=r.diagnostics();
    globalThis.replayDraw=draw;
    return {s,speed,active,elevation:car.elevation,motion,drawCalls,triangles,image:canvas.toDataURL("image/png").split(",")[1]};
   };
   return top;
  },id);
  async function shot(key,options){
   const name=id+"-"+width+"-"+key;
   const {image,...stats}=await page.evaluate(o=>pose(o),options);
   writeFileSync(dir+"/"+name+".png",Buffer.from(image,"base64"));
   const times=[];
   for(let i=0;i<(options.reps||0);i++){
    const a=performance.now();await page.evaluate(()=>replayDraw());times.push(Math.round((performance.now()-a)*10)/10);
   }
   if(errors.length)throw Error(errors.join("\n").slice(0,500));
   results.push({name,...stats,times});
   writeFileSync(dir+"/metrics.json",JSON.stringify(results,null,2));
   console.log(name,max,stats.elevation);
  }
  if(id==="korea"){
   for(const speed of [0,50,100,150,max])await shot(speed===max?"max":speed,{s:1770,speed,reps:speed===max?6:0});
   await shot("off",{s:1770,mode:"off",reps:6});
   await shot("ridge",{s:150,level:1,active:60});
   await shot("boost",{s:1770,active:180,reps:6});
   await shot("return",{s:1770,reset:false});
   if(width===393)for(let i=0;i<34;i++){
    const t=i/12;
    await shot("clip"+String(i).padStart(2,"0"),{t,s:1660+max/1.08*t,level:2,active:i<3?0:Math.max(0,240-(i-3)*10),reset:i===0});
   }
  }else{
   const positions={japan:[-180,0,170],bahrain:[1450,1520,1595],russia:[-60,0,60]};
   for(const [i,s] of positions[id].entries())await shot(i,{s,level:i+1,active:60*(i+1)});
  }
  await page.close();
 }
}finally{await browser.close()}
