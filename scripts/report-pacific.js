import {loadArcade} from "../tests/helpers/arcade.js";
import {writeFileSync,readFileSync,existsSync} from "node:fs";
const {api:A,data}=loadArcade({race:true});
const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="826" viewBox="0 0 1000 826"><rect width="100%" height="100%" fill="#111925"/>'];
for(const [row,id] of ["japan","korea"].entries()){
  for(const [col,model] of [data.tracks[id],data.circuits[id]].entries()){
    const s=A.Surface.create(model), {pts,len}=s.g;
    const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y);
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
    const scale=Math.min(440/w,310/h),cx=250+500*col,cy=226+row*398;
    const project=p=>[(cx+(p.x-x-w/2)*scale).toFixed(1),(cy+(p.y-y-h/2)*scale).toFixed(1)];
    svg.push(`<text fill="#fff" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="21" x="${cx}" y="${cy-176}">${s.name} · V${col+1} · ${Math.round(len)} E</text>`);
    svg.push(`<path fill="none" stroke="${col?'#fff2ce':'#92a2b9'}" stroke-linejoin="round" stroke-width="8" d="M${pts.map(project).join('L')}Z"/>`);
    for(const gate of s.checkpoints){
      const [x,y]=project(gate);
      svg.push(`<rect x="${x-7}" y="${y-7}" width="14" height="14" fill="${gate.index?'#40bcc7':'#ff5743'}"/>`);
    }
  }
}
writeFileSync('docs/pacific.svg',svg.join('\n')+'\n</svg>\n');
const mean=(a,f)=>a.reduce((v,r)=>v+f(r),0)/a.length;
for(const id of ["bahrain","canada","korea","japan"])for(const v of ["line2","layout2","line3"]){
  const files=[42,4171].map(n=>"dist/expert/"+v+"-"+id+"-"+n+"-grid.json");
  if(!files.every(f=>existsSync(f)))continue;
  const rows=files.map(f=>JSON.parse(readFileSync(f)));
  const field=r=>Object.entries(r.drivers).filter(([team])=>team!=="t13").map(([,d])=>d);
  const metrics=[r=>r.qualifying.find(([i])=>i!=="t13")[1],r=>r.times[0],r=>r.times[id==="bahrain"?9:id==="japan"?0:7],
    r=>r.drivers[r.orders[0][0]].laps[0],r=>mean(field(r),d=>d.laps[0]),r=>mean(field(r),d=>d.laps[1]),r=>r.hits,
    r=>mean(field(r),d=>d.defenseEpisodes),r=>r.gap13];
  console.log('|',id,v,'|',metrics.map(f=>mean(rows,f).toFixed(3)).join(' | '),'|');
}
