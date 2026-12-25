// Run measure-special.js A B C D E first and start npm run serve:test.
import {chromium} from "playwright";
import {capture3D} from "../tests/helpers/arcade-browser.js";
import {readFileSync,mkdirSync} from "node:fs";
import {loadArcade} from "../tests/helpers/arcade.js";
const R=loadArcade({race:true}).api.RogueliteRun;
const dir="dist/special/";
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--enable-unsafe-swiftshader"]});
try{
 for(const name of process.argv.slice(2)){
  const event=name.includes("event"),save=JSON.parse(readFileSync(dir+name+".json"));
  if(!event)save.active=R.beginRace(save.active);
  const page=await browser.newPage({viewport:event?{width:393,height:852}:{width:800,height:500}});
  page.on("pageerror",e=>console.error(e));
  await page.addInitScript(save=>localStorage.setItem("carpet_gp_roguelite_run_v1",JSON.stringify(save)),save);
  await capture3D(page,{reviewCamera:true,renderEvery:30});
  await page.goto("http://127.0.0.1:4173/carpet-grand-prix/"+(event?"run.html":"race.html?mode=run"));
  await page.clock.runFor(250);
  if(event){
    if(!await page.locator("#runEventDialog").isVisible()){
      await page.locator("[data-node="+save.active.phase.currentNode+"]").click();
      await page.locator("#runStationAction").click();
    }
    if(name==="Aevent1")await page.locator("[data-choice=rocket]").click();
    await page.clock.runFor(500);
    await page.screenshot({path:dir+name+".png"});
  }else{
    await page.addStyleTag({content:"#arcadeCanvas ~ * {visibility:hidden!important}"});
    async function shot(id){
      console.log(id,await page.evaluate(()=>{
        const s=__driveSnapshot,p=s.visual,dx=Math.cos(p.heading),dz=Math.sin(p.heading);
        globalThis.__reviewDetail={position:[p.x-8*dx-10*dz,7+(p.elevation||0),p.y-8*dz+10*dx],target:[p.x-1*dx,1.9+(p.elevation||0),p.y-1*dz]};
        __inspect3D.draw(s,s.race.playerTeam,false,1/60);
        return [s.visual.equipment,__inspect3D.diagnostics().drawCalls];
      }));
      await page.locator("#arcadeCanvas").screenshot({path:dir+id+".png"});
    }
    await shot(name);
    if(name==="A3"){
      await page.locator("#startQualifying").evaluate(b=>b.click());
      await page.clock.runFor(3750);
      await page.keyboard.down("w");await page.keyboard.press("e");
      await page.clock.runFor(650);await shot("flame");
    }
  }
  await page.close();
 }
}finally{await browser.close();}
