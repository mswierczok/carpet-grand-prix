// Run after measure-expert.js. Only final classified positions count as
// net gains, since a nose crossing in the live order can be transient.
import {readFileSync} from "node:fs";
const dir=process.env.CGP_EXPERT_DIR||"dist/expert";
const seeds=[42,4171];
console.log("Track / plan / case | Q best | winner | Redwood places (42,4171) | contacts | attacks | defences | AI wall frames");
for(const track of ["bahrain","korea","japan","england"]){
  for(const plan of track==="japan"?["line3","reverse","pressure"]:["line3","pressure"]){
    for(const test of plan==="reverse"?["grid"]:track==="england"?["front"]:["grid","front"]){
      const rows=seeds.map(seed=>JSON.parse(readFileSync(dir+"/"+[plan,track,seed,test].join("-")+".json","utf8")));
      const avg=fn=>(rows.reduce((sum,r)=>sum+fn(r),0)/rows.length).toFixed(3);
      const field=key=>avg(r=>Object.entries(r.drivers).reduce((sum,[id,d])=>id==="t13"?sum:sum+d[key],0));
      for(const row of rows){
        if(row.order.length!==13||!Object.values(row.drivers).every(d=>d.laps.length===3))
          throw Error("Incomplete: "+row.key);
      }
      console.log([track+" "+plan+" "+test,test==="grid"?avg(r=>r.qualifying.find(([id])=>id!=="t13")[1]):"-",
        avg(r=>r.times[0]),rows.map(r=>1+r.order.indexOf("t13")).join(", "),avg(r=>r.hits),
        field("attackEpisodes"),field("defenseEpisodes"),field("wallFrames")].join(" | "));
    }
  }
}
