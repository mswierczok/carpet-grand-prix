// Plan views at a common scale per country. Sample the live road envelope,
// not the fixed-width briefing icons. Underpass in turquoise.
import {loadArcade} from "../tests/helpers/arcade.js";
import {writeFileSync} from "node:fs";
const {api:A,data}=loadArcade({race:true,processRealm:true});
for(const id of ["korea","japan"]){
 const japan=id==="japan";
 const pair=[false,true].map(after=>A.RaceWeekend.create(data.tracks[id],
   japan?{landscape:after?5:4}:{circuit:after?4:3}).surface);
 const pts=pair.flatMap(s=>s.g.pts);
 const min=key=>Math.min(...pts.map(p=>p[key]))-55;
 const span=key=>Math.max(...pts.map(p=>p[key]))+55-min(key);
 const w=span("x"),h=span("y");
 function draw(s,i){
   const f=s.fork;
   const xy=p=>p.x.toFixed(1)+","+p.y.toFixed(1);
   function ribbon(a,b,at,r,color){
     const n=Math.ceil((b-a)/6);
     const row=Array.from({length:n+1},(_,j)=>a+(b-a)*j/n);
     const side=k=>row.map(u=>xy(at(u,k*r(u))));
     return '<polygon fill="'+color+'" points="'+side(-1).concat(side(1).reverse()).join(" ")+'"/>';
   }
   const edges=ribbon(0,s.g.len,s.at,()=>s.outerRadius,"#424d60");
   const main=ribbon(0,s.g.len,s.at,s.radiusAt??(()=>s.roadRadius),"#e3eaf3");
   const alt=f?ribbon(f.from,f.to,f.at,f.halfAt,"#24bbc5"):"";
   const start=s.at(0);
   return `<g transform="translate(${w*i-min("x")} ${60-min("y")})">
     ${edges}${main}${alt}<circle cx="${start.x}" cy="${start.y}" r="23" fill="#fc5842"/>
     <text x="${min("x")+44}" y="${min("y")-8}" fill="white" font-size="44" font-family="sans-serif">${i?"Neu":"Vorher"}</text>
   </g>`;
 }
 writeFileSync("docs/world-v4/"+id+"-layout.svg",`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${2*w} ${h+60}">
 <rect width="100%" height="100%" fill="#111925"/>${pair.map(draw).join("")}</svg>\n`);
}
