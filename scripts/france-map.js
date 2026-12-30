// Plan view at identical scale, sampled from the published driving surfaces.
import {mkdirSync,writeFileSync} from "node:fs";
import {loadArcade} from "../tests/helpers/arcade.js";
const {api:A,data}=loadArcade({race:true,processRealm:true});
const dir="docs/france-v3";
mkdirSync(dir,{recursive:true});
const xy=p=>p.x.toFixed(1)+","+p.y.toFixed(1);
function panel(version){
  const course=data.course("france",version);
  const base=A.Surface.create(course);
  const s=version===3?A.FranceRoad.create(base,course.pov):base;
  const {g,fork:f}=s;
  const path=(points,color,width,closed=false)=>'<path d="M'+points.map(xy).join("L")+(closed?"Z":"")+'" fill="none" stroke="'+color+'" stroke-width="'+width+'"/>';
  const branch=f?Array.from({length:201},(_,i)=>f.at(f.from+i*(f.to-f.from)/200)):[];
  console.log(version,g.len,f&&[f.from,f.to,f.enter,f.leave,f.scale],s.checkpoints);
  const lines=[
    '<g transform="translate('+((version-2)*1010-160)+' 100)" stroke-linejoin="round" stroke-linecap="round">',
    '<text x="202" y="-25" font-size="46" font-weight="bold">FRANCE V'+version+'</text>',
    '<text x="1105" y="-25" text-anchor="end">'+g.len.toFixed(1).replace(".",",")+' Einheiten</text>',
    f?path(g.pit,"#f1bd61",g.pitRadius*2):"",
    path(g.pts,"#f6ead3",g.width,true),
    f?path(branch,"#5bd7c3",f.half*2):"",
    f?path(branch.filter(p=>p.s>=f.enter&&p.s<=f.leave),"#154954",7):"",
    ...s.checkpoints.map((c,i)=>path([-1,1].map(side=>s.at(c.s,side*27)),i?"#568cb7":"#ee6252",i?9:13)),
    '<path d="M-12 -12L12 0L-12 12Z" fill="#943c33" transform="translate('+xy(s.at(45))+') rotate('+s.at(45).ang*180/Math.PI+')"/>',
    '</g>'
  ];
  return lines.join("\n");
}
const key=["Start / Ziel","Sektoren","Boxen","Kellerroute","Gewölbe"];
const colors=["#ee6252","#568cb7","#f1bd61","#5bd7c3","#154954"];
writeFileSync(dir+"/vergleich.svg",`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2020 970" font-family="system-ui,sans-serif" font-size="32" fill="#fff3d9">
<title>Frankreich V2 links, V3 rechts. Gemeinsamer Maßstab und Fahrtrichtung ab der roten Linie.</title>
<rect width="2020" height="970" rx="26" fill="#172f31"/>
${panel(2)}
${panel(3)}
${key.map((label,i)=>'<rect x="'+(260+i*320)+'" y="908" width="50" height="20" fill="'+colors[i]+'"/><text x="'+(325+i*320)+'" y="930">'+label+'</text>').join("\n")}
</svg>\n`);
