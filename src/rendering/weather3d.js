(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  const {noise}=A.Diorama3D;
  // Share one longitudinal light strip between all wet patches. Each band is
  // painted from the actual light boxes along this circuit at construction.
  function wetRoad(surface,track,materials,clock,lights,palette){
    const len=surface.g.len,canvas=document.createElement("canvas");
    canvas.width=2048;canvas.height=2;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle="#182033";ctx.fillRect(0,0,2048,2);
    for(const [s,tile,side] of lights){
      const x=s/len*2048;
      const grad=ctx.createLinearGradient(x-13,0,x+13,0);
      grad.addColorStop(0,"transparent");grad.addColorStop(.5,palette[tile]);grad.addColorStop(1,"transparent");
      ctx.fillStyle=grad;ctx.fillRect(x-13,side<0?0:1,26,1);
    }
    const strip=materials.canvasTexture(canvas);
    strip.wrapS=T.RepeatWrapping;strip.generateMipmaps=false;strip.minFilter=T.LinearFilter;
    const road=track.group.getObjectByName("unchanged-road").material;
    const base=road.onBeforeCompile;
    road.customProgramCacheKey=()=>"wet-neon-road";
    road.onBeforeCompile=shader=>{
      base(shader);
      Object.assign(shader.uniforms,{seconds:clock,shopStrip:{value:strip},roadLength:{value:len},
        tunnelGate:{value:new T.Vector2(surface.tunnel?.center??-500,surface.tunnel?.half||0)}});
      shader.fragmentShader=`uniform float seconds,roadLength;
        uniform sampler2D shopStrip;
        uniform vec2 tunnelGate;
        `+shader.fragmentShader.replace("#include <lights_phong_fragment>",`
          vec2 pos=vCourse;
          float outside=smoothstep(tunnelGate.y,tunnelGate.y+88.,abs(pos.x-tunnelGate.x));
          float bank=mod(floor(pos.x/34.),2.)<.5?-1.:1.;
          vec2 pool=vec2(mod(pos.x,34.)-17.,pos.y-bank*(4.+5.*sin(floor(pos.x/34.)*8.)));
          float ripples=texture2D(aggregate,vRoadPosition*.089+seconds*.009).r;
          float wet=(1.-smoothstep(.7,1.01,length(pool/vec2(10.+2.*sin(pos.x*.4),4.+sin(pos.x*.7)))+(.23-ripples)*1.25+.14*sin(pos.y*2.+pos.x*.4)))*outside;
          diffuseColor.rgb*=mix(vec3(.68,.77,.94),vec3(.21,.32,.49),wet);
          #include <lights_phong_fragment>
          material.specularShininess=mix(38.,124.,wet);
          material.specularColor=mix(vec3(.09),vec3(.52),wet);
        `).replace("#include <opaque_fragment>",`
          float fresnel=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
          vec3 neon=texture2D(shopStrip,vec2((pos.x+13.+(ripples-.22)*7.)/roadLength,smoothstep(-9.,9.,pos.y))).rgb;
          vec2 cell=pos/1.82;
          float cycle=fract(seconds*1.72+sin(dot(floor(cell),vec2(3.9,8.2)))*77.);
          float radius=length(fract(cell)-.5);
          float ring=(1.-smoothstep(.01,.048,abs(radius-cycle*.44)))*(1.-cycle);
          outgoingLight+=neon*(.034+.73*wet+fresnel*.2)*outside*(.69+ripples)
             +wet*(vec3(.019,.046,.062)+ring*.23);
          #include <opaque_fragment>`);
    };
  }
  function create(surface,materials,track,group,clock,lights,palette){
    const rain=surface.id==="japan",dust=surface.id==="bahrain";
    if(!rain&&!dust&&surface.id!=="canada")return;
    if(rain)wetRoad(surface,track,materials,clock,lights,palette);
    const geo=new T.BoxGeometry(),marker=new T.Object3D();
    function particles(name,n,color,opacity){
      const mat=materials.basic(color,{transparent:true,opacity,depthWrite:false});
      const mesh=new T.InstancedMesh(geo,mat,n);
      mesh.name=name;mesh.frustumCulled=false;group.add(mesh);
      return mesh;
    }
    const fall=particles(rain?"rain":"leaves",rain?530:44,rain?"#befaff":"#ff8b12",rain ? 0.43:.92);
    const droplet=new T.SphereGeometry(.48,4,3);
    const spray=particles(dust?"dust":"spray",156,dust?"#edb967":"#c3eeff",.28);
    spray.geometry=droplet;
    function put(mesh,i,x,y,z,w,h,d,angle,tilt){
      marker.position.set(x,y,z);marker.rotation.set(tilt,angle,.12,"YXZ");
      marker.scale.set(w,h,d);marker.updateMatrix();mesh.setMatrixAt(i,marker.matrix);
    }
    const tunnel=surface.tunnel;
    const inside=s=>tunnel&&Math.abs(surface.gap(s,tunnel.center))<=tunnel.half;
    function update(snapshot,quality,over){
      const car=snapshot.visual,time=clock.value,low=quality==="low";
      const speed=Math.min(1,Math.abs(car.speed||0)/180);
      fall.visible=!over&&!dust&&!inside(car.s);
      if(fall.visible){
        fall.count=rain?(low?205:530):low?15:44;
        const a=car.heading,dx=Math.cos(a),dz=Math.sin(a);
        for(let i=0;i<fall.count;i++){
          const side=(noise(i,5)-.5)*93+Math.sin(time+i)*1.3;
          const depth=((noise(i,8)*118+118-(car.s%118))%118)-19;
          const y=(noise(i)*57+57-(time*(rain?74:5)%57))%57;
          const w=rain ? 0.058:.64;
          put(fall,i,car.x+depth*dx-side*dz,y+(car.elevation||0),car.y+depth*dz+side*dx,
            w,rain?1.44+speed*2.35:.16,w,-a-Math.PI/2,rain ? 0.08+speed*.42:time*3+i);
        }
        fall.instanceMatrix.needsUpdate=true;
      }
      let n=0;
      function wheels(v){
        if(!v||v.speed<8||inside(v.s)||(!rain&&(!dust||!v.offroad))||
           Math.hypot(v.x-car.x,v.y-car.y)>120)return;
        const a=v.heading,s=v.s,dx=Math.cos(a),dz=Math.sin(a);
        const tile=Math.floor(s/34),p=surface.at(s);
        const lane=(v.y-p.y)*Math.cos(p.ang)-(v.x-p.x)*Math.sin(p.ang);
        const pool=(tile%2===0?-1:1)*(4+5*Math.sin(tile*8));
        const splash=rain&&Math.hypot(((s%34+34)%34-17)/12,Math.max(0,Math.abs(lane-pool)-2)/5)<1;
        const count=low?4:splash||dust?12:6;
        for(let i=0;i<count&&n<156;i++){
          const t=(time*2.85+noise(i))%1,side=(i%2?-1:1)*(2+t*(splash?6:1.9));
          const d=3+t*Math.min(15,v.speed*.09),w=(dust?1.58:splash ? 0.36:.19)*(.6+t);
          put(spray,n++,v.x-d*dx-side*dz,(v.elevation||0)+.4+Math.sin(t*2.6)*(splash?3:1.15),
            v.y-d*dz+side*dx,w,w*.65,w*1.8,-a,i);
        }
      }
      if(!over&&(rain||dust)){
        wheels(car);
        for(const e of snapshot.visibleEntries||snapshot.entries||[])if(!e.player)wheels(e.visual);
      }
      spray.count=n;spray.visible=n>0;spray.instanceMatrix.needsUpdate=true;
    }
    return {update,dispose(){geo.dispose();droplet.dispose();fall.dispose();spray.dispose();}};
  }
  A.WorldWeather={create};
})();
