import {readFileSync} from "node:fs";
const avg=(xs,f)=>xs.reduce((sum,x)=>sum+f(x),0)/xs.length;
const ai=row=>Object.entries(row.drivers).filter(([id])=>id!=="t13").map(([,v])=>v);
for(const id of ["bahrain","canada","korea","france"]){
 for(const [v,test] of [["3","grid"],["line2","grid"],["line2","rocket"]]){
  if(id==="bahrain"&&test==="rocket")continue;
  const load=(mode,seed)=>JSON.parse(readFileSync("dist/expert/"+[v,id,seed,mode].join("-")+".json"));
  const rows=[42,4171].map(n=>load(test,n)),delta=id==="bahrain"?9:id==="france"?4:7;
  const metrics=[
    r=>r.qualifying.find(([i])=>i!=="t13")[1],r=>r.times[0],r=>r.times[delta],
    r=>r.gap13,r=>avg(ai(r),d=>d.laps[1]),r=>r.hits,r=>r.passes.length,
    r=>r.defenders.length,r=>r.samples.exit[1]/r.samples.exit[0],r=>r.samples.entry[2]/r.samples.entry[0]
  ];
  const free=test==="grid"?avg([42,4171],seed=>avg(ai(load("solo",seed)),d=>d.laps[1])).toFixed(3):"–";
  const places=rows.map(r=>[r.grid,...[r.early,...r.orders.slice(0,2),r.order].map(a=>a.indexOf("t13")+1)].join("/"));
  console.log("|",id,v==="3"?"alt":test==="grid"?"neu":"Schub","|",metrics.map(f=>avg(rows,f).toFixed(3)).join(" | "),"|",free,"|",places.join(" · "),"|");
 }
}
