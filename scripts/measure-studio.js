// Fixed snapshots for render-only comparisons on separate local checkouts.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {readFileSync,writeFileSync,mkdirSync} from "node:fs";
import {loadArcade} from "../tests/helpers/arcade.js";
const {api:A}=loadArcade({race:true});
function boost(){
  const r=A.RogueliteRun.beginRace(JSON.parse(readFileSync("dist/special-v2/A3.json")).active);
  const w=A.RunWeekend.create(r);
  w.startQualifying();
  for(let i=0;i<130;i++)w.advance({throttle:1,brake:0,steer:0,rocket:i===110},1/30);
  const s=w.snapshot();
  if(!s.visual.equipment.active)throw Error("Schub fehlt");
  return s;
}
const shots={boost:boost(),hit:JSON.parse(readFileSync("dist/special-v2/B2strike.json"))};
const [port,preset,...ids]=process.argv.slice(2),dir="dist/studio/"+preset;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--enable-unsafe-swiftshader"]});
try{
 for(const id of ids){
  const page=await browser.newPage({viewport:{width:480,height:270}});
  page.on("pageerror",e=>console.error(e));
  page.on("console",m=>{if(m.text().includes("Shader Error"))console.error(m.text());});
  await capture3D(page,{reviewCamera:true,renderEvery:120});
  const track=({boost:"japan",hit:"england"})[id]||id;
  await page.goto("http://127.0.0.1:"+port+"/carpet-grand-prix/race.html?new=single&team=t13&track="+track+"&quality="+preset);
  await page.clock.runFor(64);
  await page.addStyleTag({content:"#arcadeCanvas ~ * {visibility:hidden!important}"});
  await page.clock.resume();
  const result=await page.evaluate(async({id,snapshot})=>{
    const s=snapshot||__driveSnapshot;
    const draw=()=>__inspect3D.draw(s,s.race.playerTeam,false,1);
    draw();
    if(!snapshot&&id!=="bahrain"){
      const sites=__reviewScene.getObjectByName("country-details").userData.sites;
      const {at,scale}=sites.find(x=>x.motif==="pond")||sites[0];
      const dx=Math.sin(at.ang),dz=Math.cos(at.ang);
      globalThis.__reviewDetail={position:[at.x-dx*48+dz*21,26,at.y+dz*48+dx*21],target:[at.x,7*scale,at.y]};
    }
    const gl=document.querySelector("#arcadeCanvas").getContext("webgl2"),buf=new Uint8Array(4);
    let last;
    const frames=[],submit=[];
    for(let i=0;i<10;i++){
      await new Promise(resolve=>requestAnimationFrame(resolve));
      const a=performance.now();
      draw();
      const b=performance.now();
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      const end=performance.now();
      if(i>=3){frames.push(end-last);submit.push(b-a);}
      last=end;
    }
    const {drawCalls,triangles,textures,quality,targets}=__inspect3D.diagnostics();
    return {id,drawCalls,triangles,textures,quality,targets,frames,submit};
  },{id,snapshot:shots[id]});
  await page.locator("#arcadeCanvas").screenshot({path:dir+"/"+id+".png"});
  console.log(id,result.frames);
  writeFileSync(dir+"/"+id+".json",JSON.stringify(result));
  await page.close();
 }
}finally{await browser.close()}
