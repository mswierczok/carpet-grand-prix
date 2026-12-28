// Geometry in course coordinates. Rendering only, never expand the corridor.
(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  const {batch,noise}=A.Diorama3D;
  // Station, side, half length and crest height. The toes overlap the three
  // sand patches in WorldWeather; the high point stays outside the racing line.
  const lips=[[625,1,29,1.05],[2180,-1,22,.86],[2970,1,37,1.22],
    [1390,-1,42,1.48],[1453,1,55,1.23],[1500,-1,61,1.74],
    [1555,1,44,1.51],[1610,-1,47,1.33],[1653,1,48,1.8]];
  function wind(s,side){
    return .5+.24*Math.sin(s*.13+side)+.17*Math.cos(s*.26)+.09*Math.sin(.63*s);
  }
  function lipAt(surface,s,x,z){
    for(const [center,side,radius] of lips){
      if(Math.abs(surface.gap(s,center))>=radius)continue;
      const p=surface.at(s);
      const lane=((z-p.y)*Math.cos(p.ang)-(x-p.x)*Math.sin(p.ang))*side;
      return lane>surface.roadRadius-5-3*wind(p.s,side)&&lane<=surface.outerRadius;
    }
    return false;
  }
  function edge(surface,materials){
    const snow=surface.id==="russia",radius=surface.outerRadius;
    const geometry=batch(),length=surface.g.len;
    const tint=new T.Color(snow?"#deecff":"#e6b76c");
    function ridge(start,end,side,peak){
      let last;
      const count=Math.ceil((end-start)/(snow?9:2));
      for(let j=0;j<=count;j++){
        const s=start+(end-start)*j/count;
        const h=surface.bridge?.heightAt(s)||0;
        const wave=wind(s,side);
        const fade=snow?Math.min(1,j/2,(count-j)/2):Math.sin(Math.PI*j/count)**1.4;
        let mound=peak;
        if(!snow&&start===1330)for(const [at,sign,span,top] of lips){
          const t=Math.abs(s-at)/span;
          if(side===sign&&t<1)mound+=top*(.5+.5*Math.cos(t*Math.PI));
        }
        const height=mound*fade*(.54+.81*wave);
        const toe=snow?radius-6-wave*3:surface.roadRadius-5-wave*3;
        const crest=snow?radius-.5:radius-3.4;
        const row=[];
        for(const [t,k,shade] of [[0,0,.7],[.38,.19,.91],[.78,.86,1.02],[1,1,1.09],[1.24,.79,.92],[1.7,0,.63]]){
          const p=surface.at(s,side*(toe+(crest-toe)*t));
          const base=snow?-.1:-.1+.23*Math.min(1,fade*6)*Math.min(1,t*3);
          const y=h+base+k*height;
          row.push([p.x,y,p.y,tint.clone().multiplyScalar(shade*(.91+.14*wave))]);
        }
        geometry.band(last,row,false);last=row;
      }
    }
    for(const side of [-1,1]){
      if(snow){
        let start=0;
        for(const b of surface.bridge.specs){
          const span=b.plateau+b.ramp+8;
          ridge(start,b.center-span,side,3.8);
          start=b.center+span;
        }
        ridge(start,length,side,3.8);
      }else {
        ridge(1330,1710,side,.56);
        for(const [s,sign,d,h] of lips)if(side===sign&&(s<1330||s>1710))ridge(s-d,s+d,side,h);
      }
    }
    const mat=materials.terrain();
    mat.roughness=.97;
    mat.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`
        #include <color_fragment>
        vec3 driftPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        float strata=driftPos.x*2.7+sin(driftPos.z*.66)+1.4*sin(driftPos.x*.27+driftPos.z*.51);
        float fines=texture2D(roughnessMap,driftPos.xz/19.).b;
        diffuseColor.rgb*=.91+.18*fines+.045*sin(strata)*(1.-smoothstep(.2,2.,fwidth(strata)));
      `);
    };
    return new T.Mesh(geometry.build(),mat);
  }

  // Branchlets over a solid crown in the nearest cells. Crossed copies
  // of this same atlas fill the distant tree line at four triangles per tree.
  function branches(materials){
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=256;
    const c=canvas.getContext("2d");
    function limb(x,y,angle,length,level,seed){
      const u=x+Math.sin(angle)*length,v=y-Math.cos(angle)*length;
      c.strokeStyle="#a58a69";c.lineWidth=level*1.65+.6;
      c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
      if(level){
        for(let i=-1;i<=1;i++)limb(u,v,angle*.82+i*(.48+.6*noise(seed,i)),length*(.6+.24*noise(i,seed)),level-1,seed*3+i);
      }else for(let j=0;j<21;j++){
        const dx=noise(seed,j)*40-20,dy=noise(j,seed)*36-18;
        const value=Math.min(255,Math.floor(214-dy*2+noise(seed+1,j)*24));
        c.fillStyle='rgb('+value+','+value+','+value+')';
        c.beginPath();c.ellipse(u+dx,v+dy,4+noise(j)*5,3+noise(j,seed)*4,j,0,Math.PI*2);c.fill();
      }
    }
    limb(128,256,.03,66,4,43);
    return materials.lit("#ffffff",materials.canvasTexture(canvas),{side:T.DoubleSide,alphaTest:.39,shininess:3});
  }
  function finish(mat,night){
    const base=mat.onBeforeCompile;
    mat.onBeforeCompile=shader=>{
      base.call(mat,shader);
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 wallPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        float up=abs(dot(normal,mat3(viewMatrix)*vec3(0.,1.,0.)));
        vec2 st=vec2(wallPos.x+.73*wallPos.z,wallPos.y+.21*wallPos.z*up);
        float relief=texture2D(detailAtlas,st*.074).b;
        float seams=abs(fract(st.y*.74+relief*.12)-.5);
        float course=smoothstep(.42,.49,seams)*(1.-smoothstep(.18,.7,fwidth(st.y)));
        float occlusion=1.-smoothstep(.15,3.6,wallPos.y);
        outgoingLight*=.92+relief*.21-.13*course-.23*occlusion;
        ${night?"outgoingLight+=vec3(.045,.12,.17)*pow(1.-saturate(dot(normal,normalize(vViewPosition))),3.)*(.25+relief);":""}
        #include <opaque_fragment>`);
    };
  }
  A.Landscape43={edge,lipAt,branches,finish};
})();
