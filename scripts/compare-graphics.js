// Start the corresponding checkout with CGP_TEST_PORT=... npm run serve:test.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {mkdirSync,writeFileSync} from "node:fs";
const [port,preset,...tracks]=process.argv.slice(2);
const dir="dist/graphics/"+preset;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--enable-unsafe-swiftshader"]});
try{
 for(const id of tracks){
  const page=await browser.newPage({viewport:{width:720,height:405}});
  const errors=[];
  page.on("pageerror",e=>errors.push(String(e)));
  page.on("console",m=>{if(m.text().includes("Shader Error"))errors.push(m.text())});
  await capture3D(page,{reviewCamera:true});
  await page.goto("http://127.0.0.1:"+port+"/carpet-grand-prix/race.html?new=single&team=t13&track="+id+"&quality="+preset);
  await page.clock.runFor(64);
  await page.addStyleTag({content:"#arcadeCanvas ~ * { visibility: hidden !important }"});
  const shot=async label=>page.locator("#arcadeCanvas").screenshot({path:dir+"/"+id+"-"+label+".png"});
  await shot("grid");
  const row=await page.evaluate(id=>{
    const s=__driveSnapshot,p=s.visual;
    const draw=()=>__inspect3D.draw(s,s.race.playerTeam,false,1/60);
    draw();
    const sites=__reviewScene.getObjectByName("country-details").userData.sites;
    const {at,scale}=sites.find(x=>x.motif==="pond")||sites[0];
    const dx=Math.sin(at.ang),dz=Math.cos(at.ang);
    globalThis.__reviewDetail={position:[at.x-dx*48+dz*21,26,at.y+dz*48+dx*21],target:[at.x,7*scale,at.y]};
    draw();
    const {drawCalls,triangles,textures,quality,targets}=__inspect3D.diagnostics();
    return {id,drawCalls,triangles,textures,quality,targets};
  },id);
  await shot("detail");
  const cdp=await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  const metrics=async()=>Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(m=>[m.name,m.value]));
  row.times=[];
  for(let i=0;i<5;i++){
    const a=await metrics();
    await page.evaluate(()=>{
      __inspect3D.draw(__driveSnapshot,__driveSnapshot.race.playerTeam,false,1/60);
      const gl=document.querySelector("#arcadeCanvas").getContext("webgl2");
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));
    });
    const b=await metrics();
    row.times.push(["TaskDuration","Timestamp"].map(k=>Math.round((b[k]-a[k])*10000)/10));
  }
  if(id==="bahrain"){
    await page.evaluate(()=>{
      const s=__driveSnapshot,p=s.visual,x=Math.cos(p.heading),z=Math.sin(p.heading);
      __reviewDetail={position:[p.x-8*x-10*z,6,p.y-8*z+10*x],target:[p.x,1.8,p.y]};
      __inspect3D.draw(s,s.race.playerTeam,false,1/60);
    });
    await shot("car");
  }
  if(errors.length)throw Error(errors.join("\n"));
  console.log(row);
  writeFileSync(dir+"/"+id+".json",JSON.stringify(row));
  await page.close();
 }
}finally{await browser.close()}
