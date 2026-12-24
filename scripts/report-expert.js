// Bundle the paired runs only. Never include old experimental traces in a release.
import {readFileSync,writeFileSync} from "node:fs";
import {gzipSync} from "node:zlib";
import assert from "node:assert/strict";
const data=[],mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
const tracks=["bahrain","canada","korea","france","england","russia","italy","japan"];
function pair(track,seed,scenario){
  const key=[track,seed,scenario].join("-");
  const rows=["1","2"].map(version=>{
    const row=JSON.parse(readFileSync("dist/expert/"+version+"-"+key+".json"));
    assert.equal(row.key,key);
    assert.equal(row.version,version);
    assert.ok(row.times.length===13&&row.times.every(Number.isFinite));
    data.push(row);
    return row;
  });
  for(const field of ["model","items","grid","qualifying"])assert.deepEqual(rows[0][field],rows[1][field]);
  return rows;
}
const player=r=>r.times[r.order.indexOf("t13")];
const opponents=r=>mean(r.times.filter((_,i)=>r.order[i]!=="t13"));
const fmt=v=>v.toFixed(2);
for(const [i,t] of tracks.entries()){
  const pairs=[42,4171].map(s=>pair(t,s,"grid"));
  const summary=fn=>[0,1].map(v=>fmt(mean(pairs.map(p=>fn(p[v]))))).join(" → ");
  const target=[10,8,8,5,5,5,1,1][i];
  console.log("|",t,"|",fmt(mean(pairs.map(([r])=>mean(r.qualifying.filter(([id])=>id!=="t13").map(e=>e[1]))))),
    "|",summary(opponents),"| P"+target,summary(r=>r.times[target-1]),"|",summary(r=>r.gap5),"|",summary(r=>r.gap13),"|",summary(r=>r.hits),"|");
}
for(const c of ["solo","front","mid","back","loss","nohelp","nowake"])pair("bahrain",42,c);
for(const s of [42,4171])pair("bahrain",s,"duel");
for(const t of ["canada","korea"]){
  const [a,b]=pair(t,42,"replay");
  assert.equal(player(a),player(b));
}
for(const t of ["canada","england","japan"])for(const c of ["bare","noitems"])pair(t,42,c);
writeFileSync("dist/expert/races.json.gz",gzipSync(JSON.stringify(data)));
