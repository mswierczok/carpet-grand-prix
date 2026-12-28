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
  // Four local world-space rectangles share one alpha atlas. A tyre width
  // occupies about three texels at the default resolution. No per-lap arrays.
  function sandRoad(surface,track,materials){
    const road=track.group.getObjectByName("unchanged-carpet-road").material;
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");

    const zones=[[1525,0,190,0],[625,6,36,14],[2180,-9,24,12],[2970,11,45,11]].map(([s,l,w,h],i)=>{
      const p=surface.at(s,l);
      return {x:p.x,z:p.y,dx:Math.cos(p.ang),dz:Math.sin(p.ang),w,h,i};
    });
    function local(q,x,z){
      const a=x-q.x,b=z-q.z;
      return [a*q.dx+b*q.dz,b*q.dx-a*q.dz];
    }
    function region(s,x,z){
      const d=Math.abs(surface.gap(s,1525));
      if(d<169)return 0;
      for(let i=1;i<4;i++){
        const q=zones[i],[a,b]=local(q,x,z);
        const t=b+1.6*Math.sin(a*.32)+1.2*Math.sin(a*.63+b*.24);
        if((a/q.w)**2+(t/q.h)**2<1)return i;
      }
      return -1;
    }
    // Fit the whole curved dune sector, including the shoulders.
    function uv(q,a,b){
      return q.i===0?[.5+a/400,.3+b/200]:[(q.i-.5+a/130)/3,.8+b/135];
    }
    const mask=materials.canvasTexture(canvas);
    mask.generateMipmaps=false;mask.minFilter=T.LinearFilter;
    const texel=new T.Vector2();
    function resize(n){
      if(n===canvas.width)return;
      const copy=document.createElement("canvas");
      copy.width=canvas.width;copy.height=canvas.height;
      copy.getContext("2d").drawImage(canvas,0,0);
      canvas.width=n;canvas.height=n/2;
      ctx.drawImage(copy,0,0,n,n/2);
      ctx.lineCap="round";
      mask.dispose();mask.needsUpdate=true;
      texel.set(1/n,2/n);
    }
    resize(1024);
    const base=road.onBeforeCompile;
    road.customProgramCacheKey=()=>"drift-and-ruts";
    road.onBeforeCompile=shader=>{
      base(shader);
      Object.assign(shader.uniforms,{ruts:{value:mask},stepUV:{value:texel}});
      const patches=zones.map((q,i)=>{
        const [u,v]=uv(q,0,0);
        return `{
          vec2 offset=vRoadPosition-vec2(${q.x},${q.z});
          vec2 a=mat2(${q.dx},${-q.dz},${q.dz},${q.dx})*offset;
          float b=a.y+1.6*sin(a.x*.32)+1.2*sin(a.x*.63+a.y*.24);
          float cover=${i?`1.-smoothstep(.76,1.19,length(vec2(a.x,b)/vec2(${q.w}.,${q.h}.))+grit*.5+fleck*.7)`
            :"1.-smoothstep(148.,189.,abs(vCourse.x-1525.)+5.*sin(a.y*.48)+fleck*12.)"};
          if(cover>sand){sand=cover;stamp=vec2(${u},${v})+a/vec2(${i?"390.,135.":"400.,200."});}
        }`;
      }).join("\n");
      shader.fragmentShader="uniform sampler2D ruts; uniform vec2 stepUV;\n"+shader.fragmentShader.replace(
        "#include <lights_phong_fragment>",`
        float sand=0.;vec2 stamp=vec2(0.);
        ${patches}
        if(sand>0.){
          float rut=texture2D(ruts,stamp).a;
          float lip=texture2D(ruts,stamp+stepUV).a-texture2D(ruts,stamp-stepUV).a;
          float wave=sin(vRoadPosition.x*2.7+sin(vRoadPosition.y*.66)+fleck*2.);
          vec3 grain=mix(vec3(.58,.32,.115),vec3(.92,.67,.34),clamp(.47+fleck*1.6+grit,0.,1.));
          grain*=1.+wave*.067+grit*.45-rut*.53+lip*.46;
          grain*=.76+.24*smoothstep(0.,2.,rim);
          diffuseColor.rgb=mix(diffuseColor.rgb,grain,sand);
        }
        #include <lights_phong_fragment>`);
    };
    const previous=new Map();
    let last=-1;
    function update(snapshot,quality){
      const time=snapshot.race?.elapsed??0;
      if(time<last){
        previous.clear();ctx.clearRect(0,0,canvas.width,canvas.height);mask.needsUpdate=true;
      }
      if(snapshot.paused||time===last)return;
      last=time;
      resize(quality==="low"?512:quality==="high"?2048:1024);
      let dirty=false;
      for(const entry of snapshot.visibleEntries||snapshot.entries||[]){
        const v=entry.player?snapshot.visual:entry.visual;
        if(!v)continue;
        let points=previous.get(entry.id);
        if(!points){points=Array.from({length:4},()=>({zone:-1}));previous.set(entry.id,points);}
        const dx=Math.cos(v.heading),dz=Math.sin(v.heading);
        for(let i=0;i<4;i++){
          const axle=(i<2?-4.03:3.14)*Math.cos(v.pitch||0),side=i%2?2.1:-2.1;
          const x=v.x+dx*axle-dz*side,z=v.y+dz*axle+dx*side;
          const zone=region(v.s+axle,x,z),old=points[i];
          if(zone>=0&&old.zone===zone){
            const distance=Math.hypot(x-old.x,z-old.z);
            if(distance>.01&&distance<35){
              const q=zones[zone],[a,b]=uv(q,...local(q,x,z)),[u,vv]=uv(q,...local(q,old.x,old.z));
              ctx.beginPath();ctx.moveTo(u*canvas.width,(1-vv)*canvas.height);
              ctx.lineTo(a*canvas.width,(1-b)*canvas.height);
              ctx.strokeStyle="rgba(255,255,255,.21)";ctx.lineWidth=canvas.width/390;ctx.stroke();
              dirty=true;
            }
          }
          old.x=x;old.z=z;old.zone=zone;
        }
      }
      if(dirty)mask.needsUpdate=true;
    }
    return {region,update};
  }
  function create(surface,materials,track,group,clock,lights,palette){
    const rain=surface.id==="japan",dust=surface.id==="bahrain";
    if(!rain&&!dust&&surface.id!=="canada")return;
    if(rain)wetRoad(surface,track,materials,clock,lights,palette);
    const sand=dust?sandRoad(surface,track,materials):null;
    const geo=new T.BoxGeometry(),marker=new T.Object3D();
    function particles(name,n,color,opacity){
      const mat=materials.basic(color,{transparent:true,opacity,depthWrite:false});
      const mesh=new T.InstancedMesh(geo,mat,n);
      mesh.name=name;mesh.frustumCulled=false;group.add(mesh);
      return mesh;
    }
    const fall=particles(rain?"rain":"leaves",rain?530:44,rain?"#befaff":"#ff8b12",rain ? 0.43:.92);
    // Camera-facing pooled quads, two triangles per particle. Z scale
    // stores opacity so dense spray stays translucent behind the player.
    const droplet=new T.PlaneGeometry(),shade=new T.Color(),white=new T.Color("#ffffff");
    const spray=particles(dust?"dust":"spray",13*72,"#ffffff",1);
    spray.geometry=droplet;
    spray.material.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 plume;\n"+shader.vertexShader.replace("#include <project_vertex>",`
        vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
        mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        gl_Position=projectionMatrix*mvPosition;
        plume=vec3(position.xy*2.,length(instanceMatrix[2].xyz));`);
      shader.fragmentShader="varying vec3 plume;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
        diffuseColor.a*=plume.z*(1.-smoothstep(.0,1.,dot(plume.xy,plume.xy)));
        #include <opaque_fragment>`);
    };
    function put(mesh,i,x,y,z,w,h,d,angle,tilt){
      marker.position.set(x,y,z);marker.rotation.set(tilt,angle,.12,"YXZ");
      marker.scale.set(w,h,d);marker.updateMatrix();mesh.setMatrixAt(i,marker.matrix);
    }
    const tunnel=surface.tunnel;
    const inside=s=>tunnel&&Math.abs(surface.gap(s,tunnel.center))<=tunnel.half;
    function update(snapshot,quality,over){
      sand?.update(snapshot,quality);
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
        if(!v||v.speed<8||(!rain&&!dust))return;
        const distance=Math.hypot(v.x-car.x,v.y-car.y);
        if(distance>170)return;
        const s=(v.s%surface.g.len+surface.g.len)%surface.g.len;
        const tile=Math.floor(s/34),p=surface.at(s);
        const lane=(v.y-p.y)*Math.cos(p.ang)-(v.x-p.x)*Math.sin(p.ang);
        const pool=(tile%2===0?-1:1)*(4+5*Math.sin(tile*8));
        const splash=rain&&!inside(s)&&Math.hypot((s%34-17)/12,Math.max(0,Math.abs(lane-pool)-2)/5)<1;
        const a=v.heading,dx=Math.cos(a),dz=Math.sin(a);
        const heading=Math.atan2(v.vy||0,v.vx||0);
        const drift=v.vx||v.vy?heading:a;
        const f=Math.min(1.34,v.speed/165),far=distance>76;
        const count=2*Math.ceil((low?7:quality==="high"?20:15)*(.45+f)*(far?.46:1));
        let tint=dust?"#efbd71":"#92cded",nearest=40;
        if(rain&&!inside(s))for(const [at,tile] of lights){
          const delta=Math.abs(surface.gap(s,at));
          if(delta<nearest){nearest=delta;tint=palette[tile];}
        }
        for(let i=0;i<count;i++){
          const side=i%2?1:-1;
          const x=v.x-4.03*dx-side*2.1*dz,z=v.y-4.03*dz+side*2.1*dx;
          if(dust&&!v.offroad&&sand.region(s-4,x,z)<0)continue;
          // Stratified ages keep a continuous plume even at low frame rates.
          const t=((time*(dust?1.86:2.65)+i/count+noise(i,3)/count)%1);
          const mist=i%4<2,spread=t*(1+f*(splash&&!mist?7.4:2.25))*(.36+noise(i,7));
          const d=t*(3+f*(mist?9:6));
          const w=(mist?(dust?2.55:2.67):splash?.31:.21)*(.55+f)*(.45+t);
          const height=.43+Math.sin(t*2.93)*(.37+f*(splash?3.7:2.15))*(.36+noise(i,8));
          put(spray,n,x-d*Math.cos(drift)-side*spread*dz,
              (v.elevation||0)+height-(4+d)*Math.sin(v.pitch||0),
              z-d*Math.sin(drift)+side*spread*dx,w,w*(mist?.89:1.75),(mist?.36:.87)*(1-t)*Math.min(1,f*2.4),0,0);
          shade.set(tint).lerp(white,dust?.16:mist?.47:.79);
          shade.multiplyScalar(mist?1:1.35);
          spray.setColorAt(n++,shade);
        }
      }
      if(!over&&(rain||dust)){
        wheels(car);
        for(const e of snapshot.visibleEntries||snapshot.entries||[])if(!e.player)wheels(e.visual);
      }
      if(n)spray.instanceColor.needsUpdate=true;
      spray.count=n;spray.visible=n>0;spray.instanceMatrix.needsUpdate=true;
    }
    return {update,dispose(){geo.dispose();droplet.dispose();fall.dispose();spray.dispose();}};
  }
  A.WorldWeather={create};
})();
