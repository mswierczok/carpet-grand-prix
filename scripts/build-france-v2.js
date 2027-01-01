import {italyCircuit} from "./italy-circuit.js";
import {pacific,japan3,korea4} from "./pacific-circuits.js";
import {arcadeData} from "./export-arcade-data.js";
import {canadaCircuit} from "./canada-circuit.js";
import {boundaryData} from "./build-arcade-boundaries.js";
import {readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {resolve} from "node:path";

// Preserve the archival V2 model, start and sector fractions. All coordinates in Surface units.
// Each join has collinear tangents, including the seam at the timing line.
function frenchCircuit(track,roadScale,vineyard) {
  const start=[463.45428174908056,360.2534508780934], routePoints=[];
  let from=start;
  function curve(b,c,d) {
    const n=Math.ceil([b,c,d].reduce((length,p,i)=>length+
      Math.hypot(p[0]-[from,b,c][i][0],p[1]-[from,b,c][i][1]),0)/6);
    for(let i=0;i<n;i++){
      const t=i/n,u=1-t;
      routePoints.push(from.map((v,k)=>+(v*u**3+3*b[k]*t*u*u+3*c[k]*t*t*u+d[k]*t**3).toFixed(6)));
    }
    from=d;
  }
  curve([491,426],[595,441],[595,502]);
  curve([595,610],[424,456],[359,456]);
  curve([222,456],[238,690],[408,690]);
  curve([528,690],[648,690],[768,690]);
  const south=routePoints.findIndex(([x,y])=>x===648&&y===690);
  const fork={};
  if(vineyard){
    const distance=()=>[...routePoints,from].reduce((d,[x,y],i)=>{
      if(i<=south)return d;
      const [a,b]=routePoints[i-1];
      return d+Math.hypot(x-a,y-b);
    },0);
    // The shallow left sweep tightens on the return to the winery.
    curve([901,690],[996,632],[996,552]);
    fork.from=distance();
    curve([996,443],[875,407],[875,313]);
    curve([875,245],[996,231],[996,142]);
    fork.to=distance();
    // Give cars a straight merge before the shared braking point and
    // a 38-unit radius quarter-turn, clear of the inner safety rope.
    curve([996,122],[996,102],[996,82]);
    curve([996,61.013],[978.987,44],[958,44]);
    curve([802,44],[557,-14],[557,121]);
  }else{
    curve([930,690],[913,497],[852,400]);
    curve([791,303],[728,314],[728,205]);
    curve([728,3],[557,-14],[557,121]);
  }
  curve([557,258],[463,261],[463,135]);
  curve([463,-19],[203,5],[203,180]);
  curve([203,346],[307,355],[307,248]);
  curve([307,132],[435.9085634981611,294.5069017561868],start);
  if(!vineyard)return {...track,pov:{...track.pov,franceVersion:2,roadScale,routePoints}};
  const main=routePoints.splice(0);
  // A shorter, technical descent, aligned with the right lane at both ends.
  const offset=14.75;
  from=[996+offset,552];
  curve([996+offset,470],[1100,465],[1100,379]);
  curve([1100,306],[996+offset,304],[996+offset,223]);
  curve([996+offset,196],[996+offset,169],[996+offset,142]);
  const cellarPoints=[...routePoints.splice(0),from];
  from=[414,699];
  curve([473,699],[475,740],[536,740]);
  curve([579,740],[634,740],[677,740]);
  curve([718,740],[730,699],[772,699]);
  return {...track,pov:{...track.pov,franceVersion:3,roadScale,
    routePoints:main.slice(south).concat(main.slice(0,south)),
    pitPoints:[...routePoints,from],pitRadius:11,sectorU:[.36,.68],
    ...fork,offset,cellarPoints,terrain:[[128,393,410,959,42],[1940,2100,2140,2360,11]]}};
}
export function franceV2(track,roadScale=1.44) {
  return frenchCircuit(track,roadScale,false);
}
export function franceV3(track) {
  return frenchCircuit(track,1.44,true);
}

// The only interior islands are the infield and the deliberate pit wall.
// Generic pocket closure here would lay a divider across the pit exit.
export function franceBoundaryV3(track){
  const field=boundaryData(track);
  if(field.polygons.length!==1||field.polygons[0].length!==3)throw Error("Frankreich V3: Boxenmauer prüfen");
  return {...field,dividers:[]};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const {tracks}=arcadeData(), track=franceV2(tracks.france), vineyard=franceV3(tracks.france);
  const variants=[tracks.japan,tracks.korea].map(pacific).map(t=>
    `  CGPArcadeData.${t.id}V2=freeze({...CGPArcadeData.tracks.${t.id},bridgeU:${JSON.stringify(t.bridgeU)},pov:${JSON.stringify(t.pov)}});
  CGPArcadeData.${t.id}BoundaryV2=freeze(${JSON.stringify(boundaryData(t))});`).join("\n");
  // Rotate only the seam, preserving the clockwise polyline. Rebase both
  // grade-separated crossing locations to the same new origin.
  const korea=pacific(tracks.korea), points=korea.pov.routePoints;
  const start=points.findIndex(([x,y])=>x<190 && y<302);
  if(start<1)throw Error("Korea start missing");
  const distance=points.map(([x,y],i)=>{
    const [a,b]=points[(i+1)%points.length];
    return Math.hypot(a-x,b-y);
  });
  const sum=(a,b)=>a+b, shift=distance.slice(0,start).reduce(sum,0)/distance.reduce(sum,0);
  const rotate=u=>(1+u-shift)%1;
  const korea3={...korea,bridgeU:korea.bridgeU.map(b=>({...b,under:rotate(b.under),over:rotate(b.over)})),
    pov:{...korea.pov,revision:3,routePoints:points.slice(start).concat(points.slice(0,start)),
      sectorU:[.34,.62],terrain:[[10,215,675,1075,18]]}};
  const south=korea4(tracks.korea);
  const canada=canadaCircuit(tracks.canada), italy=italyCircuit(tracks.italy);
  const target=new URL("../src/data/france-v2.js",import.meta.url);
  const source=`/* Generated by scripts/build-france-v2.js */
(()=>{
  const freeze=v=>{if(v&&typeof v==="object"){Object.values(v).forEach(freeze);Object.freeze(v);}return v;};
  CGPArcadeData.franceV2=freeze({...CGPArcadeData.tracks.france,pov:${JSON.stringify(track.pov)}});
  CGPArcadeData.franceBoundaryV2=freeze(${JSON.stringify(boundaryData(track))});
  CGPArcadeData.franceV3=freeze({...CGPArcadeData.tracks.france,pov:${JSON.stringify(vineyard.pov)}});
  CGPArcadeData.franceBoundaryV3=freeze(${JSON.stringify(franceBoundaryV3(vineyard))});
${variants}
  CGPArcadeData.japanV3=freeze({...CGPArcadeData.japanV2,pov:${JSON.stringify(japan3(tracks.japan))}});
  const j=CGPArcadeData.japanV3;
  CGPArcadeData.japanV4=freeze({...j,pov:{...j.pov,revision:4,
    tunnel:{...j.pov.tunnel,depth:33,ramp:175}}});
  // Terrain rows are [rise start, crest, descent start, end, height].
  const bh=CGPArcadeData.tracks.bahrain;
  CGPArcadeData.bahrainV2=freeze({...bh,pov:{...bh.pov,revision:2,
    terrain:[[1380,1450,1450,1520,3.8],[1520,1595,1595,1670,4.6]]}});
  CGPArcadeData.bahrainV3=freeze({...bh,pov:{...bh.pov,revision:3,
    terrain:[[1380,1450,1450,1520,4.4],[1520,1595,1595,1670,5.3]]}});
  CGPArcadeData.koreaV3=freeze({...CGPArcadeData.tracks.korea,bridgeU:${JSON.stringify(korea3.bridgeU)},pov:${JSON.stringify(korea3.pov)}});
  CGPArcadeData.koreaBoundaryV3=freeze(${JSON.stringify(boundaryData(korea3))});
  CGPArcadeData.koreaV4=freeze({...CGPArcadeData.tracks.korea,bridgeU:${JSON.stringify(south.bridgeU)},pov:${JSON.stringify(south.pov)}});
  CGPArcadeData.koreaBoundaryV4=freeze(${JSON.stringify(boundaryData(south))});
  CGPArcadeData.canadaV2=freeze({...CGPArcadeData.tracks.canada,pov:${JSON.stringify(canada.pov)}});
  CGPArcadeData.canadaBoundaryV2=freeze(${JSON.stringify(boundaryData(canada))});
  CGPArcadeData.italyV2=freeze({...CGPArcadeData.tracks.italy,pov:${JSON.stringify(italy.pov)}});
  CGPArcadeData.italyBoundaryV2=freeze(${JSON.stringify(boundaryData(italy))});
  CGPArcadeData.latestCircuit=freeze({italy:2,canada:2,japan:4,korea:4,bahrain:3,france:3});
  CGPArcadeData.circuits=freeze({italy:CGPArcadeData.italyV2,canada:CGPArcadeData.canadaV2,bahrain:CGPArcadeData.bahrainV2,france:CGPArcadeData.franceV2,japan:CGPArcadeData.japanV2,korea:CGPArcadeData.koreaV2});
  CGPArcadeData.course=(id,version)=>version===4&&id==="korea"?CGPArcadeData.koreaV4:
    version===4&&id==="japan"?CGPArcadeData.japanV4:
    version===3&&id==="france"?CGPArcadeData.franceV3:
    version===3&&id==="bahrain"?CGPArcadeData.bahrainV3:
    version===3&&id==="korea"?CGPArcadeData.koreaV3:
    version===3&&id==="japan"?CGPArcadeData.japanV3:
    version===2?CGPArcadeData.circuits[id]:undefined;
})();
`;
  if(!process.argv.includes("--check"))writeFileSync(target,source);
  else if(source!==readFileSync(target,"utf8"))throw Error("Frankreich-Daten bitte neu erzeugen.");
}
