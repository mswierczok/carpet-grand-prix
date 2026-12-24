import {readFileSync,writeFileSync,readdirSync} from "node:fs";
import {gunzipSync,gzipSync} from "node:zlib";
import assert from "node:assert/strict";
const dir="dist/racecraft",read=(v,key)=>JSON.parse(gunzipSync(readFileSync(dir+"/"+v+"-"+key+".json.gz")));
const tracks="bahrain canada korea france england russia italy japan".split(" ");
const mean=a=>a.reduce((s,n)=>s+n,0)/a.length;
const sum=(list,key)=>list.reduce((s,r)=>s+r[key],0);
const data=[],rows=[];
function summary(r){
  const {points,passes,defenses,attacks,contacts,offroad}=r;
  const pos=k=>points[k].cars.find(c=>c.id==="t13").pos;
  const end=points.end.cars;
  const finish=id=>end.find(e=>e.id===id).time;
  const within=(t,a,b,seconds)=>passes.some(([when,x,y])=>x===a&&y===b&&when>t&&when<=t+seconds);
  const contact=(t,a,b,seconds)=>contacts.some(([when,x,y])=>when>=t&&when<=t+seconds&&[x,y].includes(a)&&[x,y].includes(b));
  const recent=new Map();
  let episodes=0,openingHits=0;
  for(const [t,i,j] of contacts){
    const pair=[i,j].sort().join("-");
    if(t-(recent.get(pair)??-Infinity)>.5){episodes++;if(t<5)openingHits++;}
    recent.set(pair,t);
  }
  const held=defenses.filter(([t,a,b])=>Math.min(finish(a),finish(b))>=t+3&&!within(t,b,a,3)&&!contact(t,a,b,3));
  const counters=attacks.filter(([t,a,b],i)=>within(t-3,b,a,3)&&
    !attacks.slice(0,i).some(([when,x,y])=>x===a&&y===b&&t-when<3));
  const won=counters.filter(([t,a,b])=>within(t,a,b,4)&&!contact(t,a,b,4));
  const speeds=k=>mean(points[k].cars.filter(e=>e.id!=="t13").map(e=>e.speed));
  const field=end.filter(e=>e.id!=="t13");
  return {key:r.key,v:r.version,first:mean(field.map(e=>r.first[e.id])),race:mean(field.map(e=>e.time)),
    exitSpeed:speeds("exit"),fiveSpeed:speeds("five"),p10:end[9].time,gap5:end[4].time-end[0].time,gap13:end[12].time-end[0].time,
    player:finish("t13"),p5:pos("five"),curve:pos("exit"),lap1:pos("green")-pos("lap1"),lap2:pos("lap1")-pos("lap2"),
    lap3:pos("lap2")-pos("end"),position:pos("end"),passes:passes.length,defenses:defenses.length,held:held.length,
    holds:defenses.filter(e=>e[3]==="hold").length,episodes,openingHits,against:defenses.filter(x=>x[2]==="t13").length,counters:counters.length,won:won.length,
    threats:r.threats,free:r.freeLine,brakes:r.brakes,early:r.earlyBrakes,side:r.sideBrakes,
    hits:contacts.length,playerHits:contacts.filter(e=>e.includes("t13")).length,offroad:offroad.length,
    soloLap:mean(r.laps.filter(([id])=>id!=="t13").map(e=>e[1]))};
}
for(const name of readdirSync(dir).sort()){
  if(!name.startsWith("2-")||!name.endsWith(".json.gz"))continue;
  const key=name.slice(2,-8);
  const a=read(2,key),b=read(3,key);
  for(const field of ["key","model","items","grid","gates"])assert.deepEqual(a[field],b[field]);
  for(const r of [a,b]){
    assert.equal(r.points.end.cars.length,13);
    assert.ok(r.points.end.cars.every(e=>Number.isFinite(e.time)));
    assert.equal(r.points.two.elapsed,2);
    assert.equal(r.points.five.elapsed,5);
    assert.equal(Object.keys(r.first).length,13);
    for(const k of ["green","two","five","entry","exit","sector","lap1","lap2","end"])assert.equal(r.points[k].cars.length,13);
    data.push(r);rows.push(summary(r));
  }
}
assert.equal(rows.length,94);
const main=rows.filter(r=>!/(solo|ai|loss|tape|noitems|nowake|nohelp)$/.test(r.key));
for(const track of [...tracks,"all"]){
  const group=main.filter(r=>track==="all"||r.key.startsWith(track+"-"));
  const pair=fn=>["2","3"].map(v=>fn(group.filter(r=>r.v===v))).join("→");
  const avg=k=>pair(list=>mean(list.map(r=>r[k])).toFixed(2)),total=k=>pair(list=>sum(list,k));
  console.log([track,group.length/2,...["first","race","gap5","gap13"].map(avg),
    ...["early","side","passes","defenses","held","counters","won","hits","offroad"].map(total)].join(" | "));
}
const fields=Object.keys(rows[0]);
writeFileSync(dir+"/summary.csv",[fields,...rows.map(row=>fields.map(k=>typeof row[k]==="number"?+row[k].toFixed(4):row[k]))].join("\n")+"\n");
writeFileSync(dir+"/samples.json.gz",gzipSync(JSON.stringify(data)));
