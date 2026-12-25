// Run after npm run build:offline. Timings cover simulation, not WebGL frames.
import {chromium,devices} from "playwright";

import assert from "node:assert/strict";
const browser=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:["--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({...devices["Pixel 7"],offline:true});
  const errors=[];
  page.on("pageerror",error=>errors.push(String(error)));
  // Serve the exported bytes at the local test origin without a file:// permission.
  const url="http://127.0.0.1:4173/carpet-grand-prix/__arcade_race_offline__/index.html?track=bahrain&quality=low";
  await page.route(url,route=>route.fulfill({path:"dist/carpet-grand-prix-race-offline.html",contentType:"text/html; charset=utf-8"}));
  await page.goto(url);
  await page.waitForSelector("#arcadeApp[data-rendering='3d']");
  const results=await page.evaluate(()=>{
    const A=CGPArcade,track=A.TrackCatalog.get("bahrain");
    const run=A.RogueliteRun.create({id:"run-mobile-testing",seed:42,driverId:"d012",difficulty:"expert"});
    const active=A.RogueliteRun.beginRace(A.RogueliteRun.chooseAbility(run,run.startOffers[0]));
    const config=A.RunWeekend.create(active).exportState().config;
    const races=[2,3].map(racecraft=>A.RaceSession.create(track,{...config,driving:{...config.driving,racecraft}}));
    const samples=[[],[]];
    for(const i of [0,1,1,0,0,1,1,0]){
      const r=races[i];
      r.restart();r.pause(false);
      for(let f=0;f<360;f++){
        const t=performance.now();
        r.advance({throttle:1,brake:0,steer:0},1/30);
        if(f>=90)samples[i].push(performance.now()-t);
      }
    }
    return {version:config.driving.racecraft,elapsed:races.map(r=>r.snapshot().race.elapsed),
      milliseconds:samples.map(a=>{
        a.splice(0,270);a.sort((x,y)=>x-y);
        return {count:a.length,median:a[Math.floor(a.length*.5)],p95:a[Math.floor(a.length*.95)]};
      })};
  });
  assert.equal(results.version,3);
  assert.ok(results.elapsed.every(t=>t>8.99));
  assert.deepEqual(errors,[]);
  console.log(results);
}finally{await browser.close();}
