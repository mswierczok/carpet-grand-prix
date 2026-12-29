import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

// Retain the original sampled lap up to the north hairpin and from the
// bridge approach onwards. Both joins use the original road tangent.
export function canadaCircuit(track){
  const scope={};
  for(const name of ["track-shape","track-surface"]){
    const path=new URL(`../src/racing/${name}.js`,import.meta.url);
    runInNewContext(readFileSync(path,"utf8"),scope);
  }
  const {g}=scope.CGPArcade.Surface.create(track);
  const first=621,last=839;
  const points=g.pts.map(({x,y})=>[x,y]);
  const route=points.slice(0,first),bankStart=g.cum[first];
  let p=points[first];
  function bend(b,c,d){
    const steps=Math.ceil((dist(p,b)+dist(b,c)+dist(c,d))/3.6);
    for(let i=0;i<steps;i++){
      const t=i/steps,u=1-t;
      route.push(p.map((v,k)=>v*u**3+3*b[k]*t*u*u+3*c[k]*t*t*u+d[k]*t**3));
    }
    p=d;
  }
  function dist(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);}
  bend([608,252],[660,257],[660,207]);
  bend([660,166],[617,145],[581,150]);
  const exit=route.length;
  bend([530,156],[514,184],[452,181]);
  bend([389,178],[395,116],[314,116]);
  bend([267,116],[192,118],[192,157]);
  bend([192,190],[228,197],[227,240]);
  const end=points[last];
  bend([226.6,257],[end[0]+.9,end[1]-22],end);
  route.push(...points.slice(last));
  let len=0;
  const cum=route.map((q,i)=>{
    const start=len;
    len+=dist(q,route[(i+1)%route.length]);
    return start;
  });
  const shift=len-g.len;
  return {...track,pov:{circuit:2,routePoints:route,
    sectorU:[g.sectors[0]*g.len/len,(g.sectors[1]*g.len+shift)/len],
    carousel:[bankStart-82,bankStart+23,cum[exit]-30,cum[exit]+83],
    timber:2700+shift}};
}
