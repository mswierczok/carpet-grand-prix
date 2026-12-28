// Feed a real 13-car race to the render-only weather update at 30 Hz.
// The observed module and the isolated review camera live only in this page.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {mkdirSync,writeFileSync} from "node:fs";
const id=process.argv[3]||"bahrain",dir="docs/world-v4/powder-medium";
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({viewport:{width:960,height:540}});
  const errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  page.on("console",m=>{if(m.type()==="error")errors.push(m.text())});
  await capture3D(page,{reviewCamera:true});
  await page.addInitScript(()=>{
    Object.defineProperty(CGPArcade,"WorldWeather",{configurable:true,set(api){
      Object.defineProperty(CGPArcade,"WorldWeather",{value:{create(...args){
        return globalThis.weather=api.create(...args);
      }}});
    }});
    const stroke=CanvasRenderingContext2D.prototype.stroke;
    CanvasRenderingContext2D.prototype.stroke=function(...args){
      if((this.canvas.width===1024&&this.canvas.height===512||this.canvas.width===4096&&this.canvas.height===128)&&this.lineCap==="round")globalThis.mask=this.canvas;
      return stroke.apply(this,args);
    };
  });
  await page.goto("http://127.0.0.1:"+process.argv[2]+"/carpet-grand-prix/race.html?new=single&team=t13&track="+id+"&quality=medium");
  await page.clock.runFor(64);
  await page.evaluate(id=>{
    const A=CGPArcade,w=A.RaceWeekend.create(A.TrackCatalog.get(id),{difficulty:"expert",playerTeam:"t13"});
    const driver=A.Opponents.create(w.surface,w.parameters,{difficulty:"expert"}),memory=driver.memory(12,-6);
    w.pause(false);
    const visits=new Map();
    globalThis.drive=lap=>{
      for(let f=0;f<6000;f++){
        const snap=w.snapshot(),list=driver.prepare(snap.entries.map(e=>({...e.car,id:e.id,slipstream:e.slipstream})));
        weather.update(snap,"medium",false);
        for(const e of snap.entries){
          if(Math.abs(w.surface.gap(e.visual.s,1525))<125)
            visits.set(e.id,Math.max(visits.get(e.id)||0,e.timing.completed+1));
        }
        if(!lap||snap.entries.every(e=>e.timing.completed>=lap)){
          const p=w.surface.at(1450),view=structuredClone(snap);
          Object.assign(view.visual,{...p,heading:p.ang,elevation:w.surface.bridge.heightAt(1450),pitch:0});
          view.paused=true;
          view.visual.speed=0;
          view.entries=[];
          __inspect3D.resetCamera();
          const show=()=>__inspect3D.draw(view,"t13",false,1/30);
          const before=globalThis.mask?.toDataURL();
          show();show();
          if(before!==globalThis.mask?.toDataURL())throw Error("Pause changed mask");
          const jpg=document.querySelector("#arcadeCanvas").toDataURL("image/jpeg",.94).split(",")[1];
          const data=globalThis.mask?.getContext("2d").getImageData(0,0,mask.width,mask.height).data;
          let total=0;
          if(data)for(let i=3;i<data.length;i+=4)total+=data[i];
          let detail;
          if(lap===3){
            const q=w.surface.at(1460),h=w.surface.bridge.heightAt(1460);
            globalThis.__reviewDetail={position:[(p.x+q.x)/2,view.visual.elevation+4,(p.y+q.y)/2],target:[q.x,h,q.y]};
            show();
            detail=document.querySelector("#arcadeCanvas").toDataURL("image/jpeg",.94).split(",")[1];
          }
          return {jpg,detail,total,visits:Object.fromEntries(visits),elapsed:snap.race.elapsed};
        }
        w.advance(driver.input(list.find(e=>e.id==="t13"),list,memory),1/30);
      }
      throw Error("Incomplete field");
    };
  },id);
  const results=[];
  for(let lap=0;lap<4;lap++){
    const {jpg,detail,...data}=await page.evaluate(lap=>drive(lap),lap);
    writeFileSync(dir+"/"+id+"-lap-"+lap+".jpg",Buffer.from(jpg,"base64"));
    if(detail)writeFileSync(dir+"/"+id+"-detail.jpg",Buffer.from(detail,"base64"));
    console.log(lap,data);
    if(lap&&data.total<=results.at(-1).total)throw Error("Sand did not accumulate");
    results.push(data);
  }
  await page.evaluate(()=>{
    weather.update(__driveSnapshot,"medium",false);
    if(mask.getContext("2d").getImageData(0,0,mask.width,mask.height).data.some(x=>x))throw Error("Mask not cleared");
  });
  if(errors.length)throw Error(errors.join("\n").slice(0,1000));
  writeFileSync(dir+"/"+id+"-laps.json",JSON.stringify(results,null,2));
}finally{await browser.close()}
