(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  const {batch,noise}=A.Diorama3D;
  const {sin,cos,min,max,floor}=Math;
  function smooth(x,a,b){
    const t=max(0,min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
  }
  const paint=(hex,light=1)=>new T.Color(hex).multiplyScalar(light);

  // Index the actual facets once during construction. Villas, moorings and
  // shallow-water tint all sample the same shoreline, including its ledges.
  function elevation(){
    const cells=new Map(),cell=x=>floor(x/32);
    function include(geometry){
      const p=geometry.attributes.position.array;
      for(let i=0;i<p.length;i+=9){
        const x=p[i],z=p[i+2],x1=p[i+3],z1=p[i+5],x2=p[i+6],z2=p[i+8];
        const area=(x1-x)*(z2-z)-(z1-z)*(x2-x);
        if(Math.abs(area)<1e-5)continue;
        const face={p,i,area};
        for(let u=cell(min(x,x1,x2));u<=cell(max(x,x1,x2));u++)
          for(let v=cell(min(z,z1,z2));v<=cell(max(z,z1,z2));v++){
            const key=u*1024+v;
            if(!cells.has(key))cells.set(key,[]);
            cells.get(key).push(face);
          }
      }
    }
    function ground(x,z){
      let h=-30;
      for(const {p,i,area} of cells.get(cell(x)*1024+cell(z))||[]){
        const dx=x-p[i],dz=z-p[i+2];
        const a=(dx*(p[i+8]-p[i+2])-dz*(p[i+6]-p[i]))/area;
        const b=(dz*(p[i+3]-p[i])-dx*(p[i+5]-p[i+2]))/area;
        if(a>=0&&b>=0&&a+b<=1)h=max(h,p[i+1]*(1-a-b)+p[i+4]*a+p[i+7]*b);
      }
      return h;
    }
    return {include,ground};
  }

  function create(surface,materials,{root,mesh,bank}){
    const {g,outerRadius:r}=surface;
    const land=batch(),rock=batch(),shores=batch(),heights=elevation();
    function clearance(x,z,near=surface.project({x,y:z})){
      let d=near.distance-r;
      for(let i=1;i<g.pit.length;i++){
        const a=g.pit[i-1],b=g.pit[i],u=b.x-a.x,v=b.y-a.y;
        const t=max(0,min(1,((x-a.x)*u+(z-a.y)*v)/(u*u+v*v||1)));
        d=min(d,Math.hypot(x-a.x-t*u,z-a.y-t*v)-(g.pitRadius||10));
      }
      return d;
    }
    const height=s=>surface.bridge?.heightAt(s)||0;
    // A continuous rim follows the open side of the road. At the inland
    // switchbacks it leaves the road and encloses the hill above the villas.
    const gp=surface.rivieraGP,rim=[];
    for(let s=gp?500:240;s<=2090;s+=s<330||Math.abs(s-1430)<80||s>2030?5:10)
      rim.push({s,at:lane=>surface.at(s,lane)});
    const end=rim.at(-1).at(0),start=rim[0].at(0);
    if(gp){
      // Continue both headlands behind the circuit. Only the south and
      // east face the lake, the rest of the track sits on the mainland.
      const coast=[end,{x:860,y:30},{x:972,y:-48},{x:1010,y:-242},
        {x:-240,y:-242},{x:-240,y:305},{x:-46,y:335},{x:60,y:306},start];
      for(let j=1;j<coast.length;j++){
        const a=coast[j-1],b=coast[j],dx=b.x-a.x,dz=b.y-a.y;
        const count=Math.ceil(Math.hypot(dx,dz)/16),angle=Math.atan2(dz,dx);
        for(let i=j===1?1:0;i<count;i++){
          const t=i/count,x=a.x+dx*t,y=a.y+dz*t;
          rim.push({at:lane=>({x:x-lane*sin(angle),y:y+lane*cos(angle)})});
        }
      }
    }else for(let i=1;i<42;i++){
      const t=i/42,x=end.x+(start.x-end.x)*t;
      const y=end.y+(start.y-end.y)*t-43*sin(Math.PI*t)+6*sin(4*Math.PI*t);
      const angle=Math.PI+.23*cos(Math.PI*t);
      rim.push({at:lane=>({x:x-lane*sin(angle),y:y+lane*cos(angle)})});
    }
    const contour=rim.map(p=>p.at(12));
    function inland(x,z){
      let inside=false;
      for(let i=0,j=contour.length-1;i<contour.length;j=i++){
        const a=contour[i],b=contour[j];
        if((a.y>z)!==(b.y>z)&&x<a.x+(b.x-a.x)*(z-a.y)/(b.y-a.y))inside=!inside;
      }
      return inside;
    }
    // Broad olive terraces. Keep one full cell diagonal clear of every
    // road arm so even interpolated triangles never enter a hairpin.
    const step=gp?12:8;
    function soil(x,z){
      const near=surface.project({x,y:z}),d=clearance(x,z,near),n=noise(x,z);
      const ridge=.5+.24*cos(x*.028+z*.035)+.18*sin(z*.078)+.08*n;
      // Pull the garden terraces up towards the high road, while leaving
      // the entire driveable envelope clear, including the return arm.
      const rise=min(gp?120:Infinity,max(0,d-step*Math.SQRT2))*(.56+.31*ridge)
        +height(near.s)*smooth(d,step*Math.SQRT2,31)*.76;
      const bench=rise%11;
      const y=.003+rise-bench+5*smooth(bench,0,5)+6*bench/11;
      const turf=paint("#6a8c42",.84+.25*n).lerp(paint("#d7b572"),ridge*.68);
      return [x,y,z,turf.lerp(paint("#9e896d"),smooth(rise,7,18)*(1-smooth(bench,2,6)))];
    }
    const vertices=new Map();
    function vertex(x,z){
      const key=x*1024+z;
      if(!vertices.has(key))vertices.set(key,soil(x,z));
      return vertices.get(key);
    }
    for(let z=gp?-264:12;z<696;z+=step)for(let x=gp?-264:108;x<1080;x+=step){
      if(!inland(x+step/2,z+step/2))continue;
      land.band([vertex(x,z),vertex(x+step,z)],[vertex(x,z+step),vertex(x+step,z+step)],false);
    }

    let previous;
    for(const segment of [...rim,rim[0]]){
      const {s,at}=segment,h=s==null?0:height(s);
      const quay=gp?s>=618&&s<=915:s>=530&&s<=830;
      const width=quay?44:r+1.6+noise(at(0).x)*2.8;
      const n=noise(at(0).y,7),shelf=quay?0:3+6*n;
      const point=(lane,y,color,k=1)=>{
        const p=at(lane);
        return [p.x,y,p.y,paint(color,k)];
      };
      const bank=s==null?soil(at(width).x,at(width).y):point(width,h+.02,quay?"#e8c99e":"#bea66c",.91+.14*n);
      const top=bank[1];
      // Flat dressed stone at the quay gives way to tilted limestone
      // layers. Continue the apron underwater for a shallow turquoise rim.
      const row=[
        point(0,-.08,"#87765a"),
        point(r-1,h-.12,quay?"#b69c80":"#84844e"),
        bank,
        point(width+.2,top-.52,"#f1deb3"),
        point(width+shelf*.36,top*(.43+.23*n)-1,"#a18c75",.78+.46*n),
        point(width+shelf,-3.3,"#746e61"),
        point(width+shelf+34+7*n,-30,"#496960"),
      ];
      rock.band(previous,row,false);
      previous=row;
    }

    // Retaining stone on the inland face of both climbs. Use the actual
    // saved weekend's elevation, including old flat layouts.
    for(const [a,,,b] of surface.terrain?.rows||[]){
      let last;
      for(let s=a;s<=b;s+=5){
        const h=height(s),p=surface.at(s,-r+.6),q=surface.at(s,-r-3);
        const row=[[p.x,h-.12,p.y,paint("#d3bd9c")],[q.x,-.14,q.y,paint("#75674c")]];
        rock.band(last,row,false);
        last=row;
      }
    }

    // Four receding, offset headlands leave open vistas between them.
    // Warm slopes and gardens at the waterline fade into blue ridgelines.
    function range(seed,count,locate){
      let last;
      for(let i=0;i<=count;i++){
        const taper=smooth(min(i,count-i),0,4);
        const row=[-38,0,24,57,102,165,252,385].map((d,j)=>{
          const n=noise(i+seed,j),[x,z]=locate(i,d);
          const fold=.78+.23*sin(.45*i+seed+.45*j)+.085*cos(.93*i-j)+.15*n;
          const ridge=[-30,-2.2,9,24,51,88,137,176][j];
          const y=j<2?ridge:-3+(ridge*fold+3)*taper;
          const c=paint(["#517773","#a0a388","#a6ac70","#778955","#557468","#608485","#7e9ca4","#a0bbc5"][j],.84+.24*n);
          return [x,y,z,c];
        });
        shores.band(last,row,false);
        last=row;
      }
    }
    range(1,42,(i,d)=>{const x=-96+i*34;return [x,788+60*sin(x*.016)+d];});
    range(2,34,(i,d)=>[1260+32*cos(.5*i)+d,-217+i*36]);
    range(3,38,(i,d)=>[-83+i*35,-172+45*sin(.38*i)-d]);
    range(4,26,(i,d)=>[-106+36*sin(.66*i)-d,-80+i*35]);
    function add(name,buffer,strata,shadow){
      const geometry=buffer.build();
      heights.include(geometry);
      // Far silhouettes remain visible through the haze beyond the local
      // road fog. The whole outer skyline costs fewer than 2,000 triangles.
      let material;
      if(buffer===shores){
        material=materials.basic("#fff",{vertexColors:true,side:T.DoubleSide});
        material.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace("#include <fog_fragment>",`
            gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,.1+.85*smoothstep(175.,1400.,vFogDepth));`);
        };
      }else material=buffer===land?bank:materials.terrain(false,strata);
      mesh(root,name,geometry,material).castShadow=shadow;
    }
    add("italy-land",land,false,true);
    add("italy-cliffs",rock,true,true);
    add("italy-shores",shores,false,false);
    return {ground:heights.ground,clearance};
  }
  A.ItalyCoast3D={create};
})();
