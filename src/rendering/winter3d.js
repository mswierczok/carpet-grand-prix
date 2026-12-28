// Russia only. Linear radiance encoded as RGBM, so the sky also works
// without float texture filtering or an additional environment-map pass.
(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  const {noise}=A.Diorama3D;
  function evening(scene,sun,sky,owned){
    const w=384,h=192,data=new Uint8Array(w*h*4);
    const heading=Math.atan2(sun.position.z-sun.target.position.z,sun.position.x-sun.target.position.x);
    const twilight=new T.Color(),zenith=new T.Color("#34467d"),horizon=new T.Color("#f7b8ac");
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const azimuth=(x/w-.5)*Math.PI*2,elevation=(y/h-.5)*Math.PI;
      const arc=1-Math.cos(azimuth-heading),dy=elevation-.13;
      const solar=9*Math.exp(-900*(arc+dy*dy))+.95*Math.exp(-7*arc-19*dy*dy);
      twilight.copy(horizon).lerp(zenith,Math.min(1,Math.max(0,elevation)*1.57+.26*arc));
      const haze=.035*Math.cos(23*elevation+Math.sin(azimuth*6))+.032*noise(x>>3,y>>2);
      const r=twilight.r+solar+haze,g=twilight.g+solar*.6+haze,b=twilight.b+solar*.32+haze;
      const m=Math.ceil(Math.max(r,g,b)*255/12);
      data.set([r*255*255/(12*m),g*255*255/(12*m),b*255*255/(12*m),m],4*(x+y*w));
    }
    const hdr=new T.DataTexture(data,w,h);
    hdr.wrapS=T.RepeatWrapping;hdr.magFilter=hdr.minFilter=T.LinearFilter;hdr.needsUpdate=true;
    const material=new T.ShaderMaterial({
      uniforms:{radiance:{value:hdr}},side:T.BackSide,depthWrite:true,
      vertexShader:`varying vec3 ray;
        void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:`varying vec3 ray;uniform sampler2D radiance;
        void main(){
          vec3 d=normalize(ray);
          vec2 uv=vec2(atan(d.z,d.x)*.15915494,asin(d.y)*.31830989)+.5;
          vec4 sky=texture2D(radiance,uv);
          gl_FragColor=vec4(mix(vec3(.32,.4,.59),sky.rgb*sky.a*12.,smoothstep(-.02,.12,d.y)),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const dome=new T.Mesh(new T.SphereGeometry(425,24,12),material);
    dome.name="winter-evening";dome.renderOrder=-5;
    scene.add(dome);owned.push(dome.geometry,material,hdr);
    sky.color.set("#aecbff");sky.groundColor.set("#98acdc");sky.intensity=1.69;
    sun.color.set("#ffc596");sun.intensity=2.27;
    scene.fog.color.set("#a3b0d0");
    scene.background.set("#525f92");
    return dome;
  }

  // A cutout painted from branch segments. Shared by background trees and
  // the radial boughs of the close model. No alpha-sorted transparent forest.
  function needles(materials){
    const canvas=document.createElement("canvas");
    canvas.width=192;canvas.height=384;
    const ctx=canvas.getContext("2d");
    function stroke(x,y,u,v,width,color){
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
    }
    stroke(96,384,96,10,7,"#483c43");
    for(let i=0;i<60;i++){
      const t=1-i/61,y=8+322*t;
      for(const side of [-1,1]){
        const span=side*(4+82*t**.74)*(.68+.32*noise(i,side));
        const sag=6+14*t+noise(i)*8;
        stroke(96,y,96+span,y+sag,6,"#263e4c");
        for(let j=0;j<20;j++){
          const a=j/20,x=96+span*a,z=y+sag*a+noise(i,j)*7;
          const u=x+side*(5+noise(i,j)*6),v=z+noise(j,i)*16-9;
          stroke(x,z,u,v,5,j%2?"#264652":"#466574");
          if(noise(j,i+side)>.18)stroke(x,z-4,u,v-5,3+noise(i,j)*4,j%3?"#dce8f6":"#a8c0d8");
        }
      }
    }
    return materials.lit("#ffffff",materials.canvasTexture(canvas),{side:T.DoubleSide,alphaTest:.40,shininess:4});
  }

  function branches(){
    // Fold six drooping fans around the stem. Vary the reach of each tier.
    const pos=[],uv=[];
    function point(angle,t,edge){
      const r=edge*(.17+.37*(1-t))*(1+.11*Math.sin(angle*5+t*13));
      pos.push(r*Math.cos(angle),t-.5-(edge?.035:0),r*Math.sin(angle));
      uv.push(edge?.99:.5,t);
    }
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3;
      for(let layer=0;layer<3;layer++){
        const lo=layer/3,hi=lo+1/3;
        point(a,lo,0);point(a,lo,1);point(a,hi,0);
        point(a,hi,0);point(a,lo,1);point(a,hi,1);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(pos,3));
    geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geo.computeVertexNormals();
    return geo;
  }
  // Project the same crowns once along the key light. Also available when
  // mobile quality disables the live shadow map.
  function shadows(brush,needles,materials,west,north,width,height){
    const sheet=document.createElement("canvas");
    sheet.width=sheet.height=768;
    const c=sheet.getContext("2d"),sun=materials.sun;
    c.setTransform(brush.getTransform());
    const texture=materials.canvasTexture(sheet);
    function cast(x,z,h){
      c.save();c.translate(x,z);c.rotate(Math.atan2(-sun.z,-sun.x)+Math.PI/2);
      const len=h*Math.hypot(sun.x,sun.z)/sun.y;
      c.drawImage(needles.map.image,-.31*h,-len,.62*h,len);
      c.restore();
    }
    function apply(mat){
      const base=mat.onBeforeCompile,key=mat.customProgramCacheKey();
      mat.customProgramCacheKey=()=>key+"-grove";
      mat.onBeforeCompile=shader=>{
        base.call(mat,shader);
        shader.uniforms.grove={value:texture};
        shader.fragmentShader="uniform sampler2D grove;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
          vec3 pos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          vec2 uvTree=(pos.xz-vec2(${west-160},${north-160}))/vec2(${width},${height});
          outgoingLight*=1.-vec3(.46,.39,.29)*texture2D(grove,uvTree).a*(1.-smoothstep(3.,16.,pos.y));
          #include <opaque_fragment>`);
      };
    }
    function underpass(p,r){
      c.save();c.translate(p.x,p.y);c.rotate(p.ang);
      const gradient=c.createLinearGradient(-r*1.6,0,r*1.6,0);
      for(const [t,a] of [[0,"00"],[.25,"ef"],[.75,"ef"],[1,"00"]])
        gradient.addColorStop(t,"#000000"+a);
      c.fillStyle=gradient;c.fillRect(-r*1.6,-r,r*3.2,2*r);
      c.restore();
    }
    return {cast,apply,underpass};
  }
  function drift(mat){
    const base=mat.onBeforeCompile;
    mat.onBeforeCompile=shader=>{
      base.call(mat,shader);
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        float cap=smoothstep(.33,.86,dot(normal,mat3(viewMatrix)*vec3(0.,1.,0.)));
        float dust=.77+.10*sin(p.x*3.+sin(p.z))+.1*cos(p.z*2.+sin(p.x*4.));
        outgoingLight=mix(outgoingLight,vec3(.68,.76,.9)*dust,cap*.91);
        #include <opaque_fragment>`);
    };
  }
  A.Winter3D={shadows,drift,evening,needles,branches};
})();
