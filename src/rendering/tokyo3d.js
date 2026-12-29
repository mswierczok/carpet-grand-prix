// The road, shoulder, mat and bridge underside must all have the same two
// openings. Fit each mouth to a quadratic through three road samples.
(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  function cut(surface,track){
    const f=surface.fork;
    if(!f)return;
    const pavement=track.group.getObjectByName("unchanged-road").material;
    const lower=track.group.getObjectByName("lower-road").material;
    lower.copy(pavement);
    lower.onBeforeCompile=pavement.onBeforeCompile;
    lower.customProgramCacheKey=()=>"wet-underground";
    const openings=f.at?[[f.from,f.enter],[f.leave,f.to]]:[[f.from,f.from+f.ramp],[f.to-f.ramp,f.to]];
    const holes=openings.map(([start,end])=>{
      const [a,b,c]=[0,.5,1].map(k=>f.at?f.at(start+k*(end-start)):surface.at(start+k*(end-start),f.split+f.half));
      const vertical=Math.abs(c.y-a.y)>Math.abs(c.x-a.x);
      const u=vertical?"y":"x",v=vertical?"x":"y";
      const literal=x=>x.toFixed(6);
      const width=f.twin?`mix(${literal(-f.offset+.38)},${literal(f.half+.38)},.5-.5*cos(3.141593*clamp((${start===f.from?"t":"(1.-t)"}*${literal(end-start)}-28.)/100.,0.,1.)))`:literal(f.half+.38);
      return `{
        float t=(cutXZ.${u}-${literal(a[u])})/${literal(c[u]-a[u])};
        float mid=mix(${literal(a[v])},${literal(c[v])},t)+${literal(4*(b[v]-(a[v]+c[v])/2))}*t*(1.-t);
        if(t>-.006 && t<1.006 && abs(cutXZ.${v}-mid)<${width})discard;
      }`;
    }).join("\n");
    for(const name of ["unchanged-road","unchanged-offroad-corridor","theme-playing-surface","existing-bridge-underside","blended-ground"]){
      const mat=track.group.getObjectByName(name).material;
      const base=mat.onBeforeCompile,key=mat.customProgramCacheKey();
      mat.customProgramCacheKey=()=>key+"-south-cut";
      mat.onBeforeCompile=shader=>{
        base.call(mat,shader);
        shader.vertexShader="varying vec2 cutXZ;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\ncutXZ=position.xz;");
        shader.fragmentShader="varying vec2 cutXZ;\n"+shader.fragmentShader.replace("#include <clipping_planes_fragment>","#include <clipping_planes_fragment>\n"+holes);
      };
    }
  }
  function district(surface,root,mesh,materials,part,lights,cross){
    const f=surface.fork;
    const stone=A.Diorama3D.batch(),lamps=A.Diorama3D.batch(),haze=A.Diorama3D.batch();
    let onLoop=false;
    function vertex(s,l,y,color,a=1){
      const p=onLoop?f.at(s,l):surface.at(s,l);
      return [p.x,y,p.y,new T.Color(color),a];
    }
    function strip(batch,start,end,l1,l2,h,c){
      batch.band([vertex(start,l1,h,c),vertex(start,l2,h,c)],
        [vertex(end,l1,h,c),vertex(end,l2,h,c)],false);
    }
    function fixture(s,l,y,w,h,d,c){
      const p=onLoop?f.at(s,l):surface.at(s,l);
      part("solid",p.x,y,p.y,w,h,d,c,-p.ang);
    }
    if(f){
      if(!f.at)for(const [a,b] of [[1930,f.from],[f.to,2595]]){
        for(let s=a;s<b;s+=5)strip(stone,s,Math.min(s+5,b),18,33,.091,"#374467");
      }
      const deck=A.Diorama3D.batch();
      const enter=f.enter??f.from+f.ramp,leave=f.leave??f.to-f.ramp;
      const axis=f.at?()=>0:f.axis;
      const width=f.halfAt||(()=>f.half);
      onLoop=!!f.at;
      let last;
      for(let s=f.from-4;s<=f.to+4;s+=4){
        const y=f.height(s)+.095,l=axis(s),w=width(s);
        const row=[1,-1].map(side=>[...vertex(s,l+side*w,y,"#ffffff"),s,side*(f.twin?surface.roadRadius:w)]);
        if(last)deck.band(last,row,false);
        last=row;
        if(s>=f.to)continue;
        if((s-f.from)%16===0)lights.push([s,0,1]);
        if(!f.at&&s>=f.from){
          const parapet=u=>[vertex(u,f.split,.09,"#20385b"),vertex(u,f.split,1.42,"#81b5cf")];
          stone.band(parapet(s),parapet(s+4),false);
          strip(lamps,s,s+4,f.split-.23,f.split+.23,1.45,s%12?"#ff7844":"#fff6b8");
        }
        for(const side of [-1,1]){
          const edge=l+side*w;
          const rail=(u,dy,c)=>vertex(u,axis(u)+side*width(u),f.height(u)+dy,c);
          const wall=u=>[rail(u,0,"#202d4d"),rail(u,1.1,"#697695"),
            rail(u,1.8,"#434b68"),vertex(u,axis(u)+side*width(u),u>enter&&u<leave?-2:1.3,"#647ba0")];
          stone.band(wall(s),wall(s+4),false);
          if(f.at&&(s<enter||s>leave)){
            strip(lamps,s,s+4,edge-.28,edge+.28,1.35,side===1?"#ff7744":"#5fffff");
          }
          const glow=u=>[2.2,2.65].map(k=>vertex(u,axis(u)+side*(width(u)-.12),f.height(u)+k,"#15eaff"));
          lamps.band(glow(s),glow(s+4),false);
          if((s-f.from)%16===0&&y<-28)fixture(s,edge-side*.5,-12,1.4,18,1,"#172745");
          if((s-f.from)%16===0){
            const stripe=u=>[vertex(u,axis(u)+side*(width(u)-2),f.height(u)+.13,"#fff3c8"),
              vertex(u,axis(u)+side*(width(u)-2.45),f.height(u)+.13,"#fff3c8")];
            lamps.band(stripe(s),stripe(s+4),false);
          }
        }
        if(s>=enter && s<=leave){
          strip(stone,s,s+4,l-f.half-1,l+f.half+1,-2,"#283753");
          if((s-f.from)%16===0)strip(lamps,s,s+1,l-8,l+8,-2.16,"#94feff");
        }
      }
      const geo=deck.build();
      geo.setAttribute("course",geo.attributes.uv);
      const uv=geo.attributes.position;
      const coords=[];
      for(let i=0;i<uv.count;i++)coords.push(uv.getX(i)/32,uv.getZ(i)/32);
      geo.setAttribute("uv",new T.Float32BufferAttribute(coords,2));
      mesh(root,"lower-road",geo,materials.lit("#ffffff"));
      onLoop=false;
      if(f.twin)for(let i=8;i<70;i+=13){
        strip(lamps,f.from-i-6,f.from-i,-.34,.34,.14,"#f9efce");
        strip(lamps,f.to+i,f.to+i+6,-.34,.34,.14,"#f9efce");
      }
      const arrow=f.offset??20;
      for(const s of [f.from-62,f.from-31,f.to+32]){
        const direction=s>f.to?-1:1;
        for(const sign of [-1,1]){
          if(f.twin)lamps.tri(vertex(s+7,-arrow,.14,"#fff4cb"),vertex(s,-arrow+sign*4,.14,"#fff4cb"),vertex(s,-arrow+sign*2,.14,"#fff4cb"));
          const tip=vertex(s+7,arrow,.14,"#85faff");
          lamps.tri(tip,vertex(s,arrow+sign*4,.14,"#85faff"),vertex(s,arrow+sign*2,.14,"#85faff"));
        }
        lights.push([s,0,direction]);
      }
      for(const side of [-1,1]){
        onLoop=!!f.at;
        const s=side<0?enter:leave,l=axis(s);
        fixture(s,l,2,2,4,2*width(s)+1,"#202639");
        strip(lamps,s-1.1,s+1.1,l-width(s),l+width(s),4.1,"#30eeee");
        onLoop=false;
      }
    }
    for(const side of [-1,1]){
      const l=side*37;
      strip(stone,cross-21,cross+21,side*20,side*84,.11,"#334360");
      for(let i=-5;i<=5;i++)
        strip(stone,cross+side*25-4,cross+side*25+4,i*3.4-1,i*3.4+1,.15,"#bed5ee");
      for(const dir of [-1,1]){
        const s=cross+dir*27;
        fixture(s,l,9,1,18,1,"#344460");
        fixture(s,l-side*8,17,1,1,17,"#526281");
        fixture(s,l-side*16,15,2,5,2.4,"#131c34");
        for(let i=0;i<3;i++){
          const color=i===2?"#29ffc3":"#472033";
          fixture(s,l-side*16,16.5-i*1.52,2.3,1.12,1.3,color);
          if(i===2)strip(lamps,s-1,s+1,l-side*9,l-side*14,16.45,"#ffdba2");
        }
        const lens=(y,w,c,a=1)=>[-1,0,1].map(k=>vertex(s-1.21,l-side*16+w*k,y,c,k?0:a));
        const green="#46ffcb";
        lamps.band(lens(12.8,1.6,green),lens(14.1,1.6,green),false);
        haze.band(lens(8,5,green,0),lens(13.45,5,green,.48),false);
        haze.band(lens(13.45,5,green,.48),lens(19,5,green,0),false);
        lights.push([s,0,side],[s+7,4,side]);
        // Soft additive shaft with opacity fading towards the wet kerb.
        const ray=(t,y,width,alpha)=>[-1,0,1].map(k=>
          vertex(s+k*width,l-side*t,y,"#80cfff",k?0:alpha));
        haze.band(ray(11,16,2,.31),ray(19,.2,9,.015),false);
        if(dir===1)for(let i=0;i<4;i++)strip(stone,cross-14,cross+14,side*(36+i*3),side*(37+i*3),.15,"#bccae0");
        fixture(s+dir*4,l+side*14,.36,16,.68,30,"#70839b");
      }
    }
    const options={vertexColors:true,side:T.DoubleSide};
    const tile=materials.lit("#ffffff",null,{...options,shininess:85,specular:"#99cee9"});
    const base=tile.onBeforeCompile;
    tile.onBeforeCompile=shader=>{
      base(shader);
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 panel=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec2 seam=abs(fract(panel.xy*vec2(.17,.43))-.5);
        float grout=smoothstep(.43,.5,max(seam.x,seam.y));
        outgoingLight*=1.-.19*grout;
        outgoingLight+=diffuseColor.rgb*.24+vec3(.02,.18,.28)*exp(-abs(panel.y+28.6)*.55);
        #include <opaque_fragment>`);
    };
    mesh(root,"city-cut",stone.build(),tile);
    mesh(root,"city-light",lamps.build(),materials.basic("#ffffff",options)).material.color.multiplyScalar(2.6);
    mesh(root,"city-mist",haze.build(),materials.basic("#ffffff",{...options,transparent:true,depthWrite:false}));
  }
  A.Tokyo3D={district,cut};
})();
