// Compare the same three qualifying leaders, including those who lose places.
// The first lap includes a standing start, so only laps two and three are
// comparable to a flying lap. Winner, P3 and contacts cover the full race.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const directory = process.env.CGP_EXPERT_DIR || "dist/expert";
const mean = values => values.reduce((a,b)=>a+b,0)/values.length;
const seeds = [42,4171];
console.log("| Kurs / Plan | Q1 | Sieg | P3 | R2–3 | Differenz zu Q | Streuung | Kontakte |");
console.log("|---|---:|---:|---:|---:|---:|---:|---:|");
for(const track of ["bahrain","korea","japan"]){
  let prior;
  for(const plan of track==="japan"?["deep","race5"]:["pressure","race5"]){
    const races=seeds.map(seed=>JSON.parse(readFileSync(
      directory+"/"+[plan,track,seed,"grid"].join("-")+".json","utf8")));
    if(prior)assert.deepEqual(races.map(r=>r.qualifying),prior);
    prior=races.map(r=>r.qualifying);
    const leaders=races.flatMap(r=>{
      assert.equal(r.order.length,13);
      for(const driver of Object.values(r.drivers))assert.equal(driver.laps.length,3);
      return r.qualifying.filter(([id])=>id!=="t13").slice(0,3).map(([id,q])=>{
        const [,a,b]=r.drivers[id].laps;
        return {pace:(a+b)/2,loss:(a+b)/2-q,spread:Math.abs(a-b)};
      });
    });
    const data=[mean(races.map(r=>r.qualifying.find(([id])=>id!=="t13")[1])),
      mean(races.map(r=>r.times[0])),mean(races.map(r=>r.times[2])),
      ...["pace","loss","spread"].map(key=>mean(leaders.map(d=>d[key]))),
      mean(races.map(r=>r.hits))];
    console.log("| "+track+" / "+plan+" | "+data.map(x=>x.toFixed(3)).join(" | ")+" |");
  }
}
