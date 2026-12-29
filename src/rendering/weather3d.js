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
    ctx.fillStyle="#172329";ctx.fillRect(0,0,2048,2);
    for(const [s,tile,side] of lights){
      const x=s/len*2048;
      const grad=ctx.createLinearGradient(x-9,0,x+9,0);
      grad.addColorStop(0,"transparent");grad.addColorStop(.5,palette[tile]);grad.addColorStop(1,"transparent");
      ctx.fillStyle=grad;ctx.fillRect(x-9,side<0?0:1,18,1);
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
          float film=clamp(.65*ripples+.35*texture2D(aggregate,vRoadPosition*.39).r,0.,1.);
          diffuseColor.rgb*=mix(vec3(.39,.46,.54),vec3(.14,.20,.25),wet);
          normal=normalize(normal+vec3(dFdx(film),dFdy(film),0.)*(.44-.27*wet));
          #include <lights_phong_fragment>
          material.specularShininess=mix(59.+76.*film,156.,wet);
          material.specularColor=vec3(.29+.13*film+.14*wet);
        `).replace("#include <opaque_fragment>",`
          float fresnel=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.);
          float wobble=(film-.24)*6.+sin(pos.x*1.35+pos.y*.72)*.23;
          float lateral=abs(pos.y+wobble);
          vec3 neon=texture2D(shopStrip,vec2((pos.x+15.+wobble*3.+lateral*.85)/roadLength,
            pos.y<0.?.25:.75)).rgb;
          float value=dot(neon,vec3(.2126,.7152,.0722));
          neon=mix(vec3(value),neon,.52);
          float streaks=.1+.44*exp(-abs(lateral-12.)*.46)+.34*exp(-abs(lateral-6.)*.73);
          float sheen=clamp(.47+2.6*(film-.2),.12,1.2);
          vec2 cell=pos/1.82;
          float cycle=fract(seconds*1.72+sin(dot(floor(cell),vec2(3.9,8.2)))*77.);
          float radius=length(fract(cell)-.5);
          float ring=(1.-smoothstep(.01,.048,abs(radius-cycle*.44)))*(1.-cycle);
          outgoingLight+=neon*streaks*sheen*(.46+.47*wet+fresnel*.69)*outside+vec3(.056,.076,.092)*fresnel*sheen
             +wet*(vec3(.019,.046,.062)+ring*.105);
          #include <opaque_fragment>`);
    };
  }
  // Four local world-space rectangles share one alpha atlas. A tyre width
  // occupies about three texels at the default resolution. No per-lap arrays.
  function deformableRoad(surface,track,materials,snow){
    const road=track.group.getObjectByName(snow?"unchanged-road":"unchanged-carpet-road").material;
    const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");

    const zones=snow?[]:[[1525,0,190,0],[625,6,36,14],[2180,-9,24,12],[2970,11,45,11]].map(([s,l,w,h],i)=>{
      const p=surface.at(s,l);
      return {x:p.x,z:p.y,dx:Math.cos(p.ang),dz:Math.sin(p.ang),w,h,i};
    });
    function local(q,x,z){
      const a=x-q.x,b=z-q.z;
      return [a*q.dx+b*q.dz,b*q.dx-a*q.dz];
    }
    function region(s,x,z){
      if(snow)return 0;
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
    if(snow)mask.wrapS=T.RepeatWrapping;
    mask.generateMipmaps=false;mask.minFilter=T.LinearFilter;
    const texel=new T.Vector2();
    function resize(n){
      const height=snow?n/8:n/2;
      if(snow)n=Math.min(4096,4*n);
      if(n===canvas.width&&height===canvas.height)return;
      const copy=document.createElement("canvas");
      copy.width=canvas.width;copy.height=canvas.height;
      copy.getContext("2d").drawImage(canvas,0,0);
      canvas.width=n;canvas.height=height;
      ctx.drawImage(copy,0,0,n,height);
      ctx.lineCap="round";
      mask.dispose();mask.needsUpdate=true;
      texel.set(1/n,1/height);
    }
    resize(1024);
    const base=road.onBeforeCompile;
    road.customProgramCacheKey=()=>snow?"snow-relief":"sand-relief";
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
      // The alpha channel records cumulative pressure. A broad, compacted
      // floor is flanked by soft ridges where loose material was displaced.
      shader.uniforms.powderSun={value:materials.sun};
      shader.fragmentShader=`
        uniform sampler2D ruts;
        uniform vec2 stepUV;
        uniform vec3 powderSun;
        float bedHeight(float pressure){
          float shoulder=smoothstep(.0,.085,pressure)*(1.-smoothstep(.085,.245,pressure));
          return shoulder*.062-.14*smoothstep(.05,.52,pressure)-.056*pressure;
        }
        float randomCell(vec2 a){
          vec3 q=fract(vec3(a.xyx)*vec3(.1031,.103,.0973));
          q+=dot(q,q.yzx+33.33);
          return fract((q.x+q.y)*q.z);
        }
        float powderNoise(vec2 p){
          vec2 a=floor(p),u=fract(p);
          u=u*u*(3.-2.*u);
          return .48*mix(mix(randomCell(a),randomCell(a+vec2(1.,0.)),u.x),
                         mix(randomCell(a+vec2(0.,1.)),randomCell(a+1.),u.x),u.y);
        }
      `+shader.fragmentShader.replace("#include <lights_phong_fragment>",`
        ${snow?`float sand=1.;vec2 stamp=vec2(vCourse.x/${surface.g.len},.5+vCourse.y/48.);`:
          "float sand=0.;vec2 stamp=vec2(0.);"+patches}
        float fade=1.-smoothstep(42.,130.,length(vViewPosition));
        float pressure=texture2D(ruts,stamp).a*sand;
        float drift=powderNoise(vRoadPosition*.33);
        float micro=texture2D(aggregate,vRoadPosition*.17).r;
        float wind=vRoadPosition.x*2.7+sin(vRoadPosition.y*.66)+fleck*2.+drift*4.;
        float ripple=sin(wind)*(1.-smoothstep(.8,2.8,fwidth(wind)));
        float ice=${snow?"smoothstep(.31,.44,drift+fleck*.32)*smoothstep(.05,.4,pressure+.12)":"0."};
        float rough=clamp(.97-micro*.13-pressure*.17-ice*.33,.36,1.);
        vec3 grain=${snow?
          "mix(vec3(.62,.75,.91),vec3(.98,.99,1.),clamp(.46+fleck+grit+drift,0.,1.))":
          "mix(vec3(.54,.30,.095),vec3(.91,.67,.34),clamp(.42+fleck*1.35+grit+drift*.55,0.,1.))"};
        grain*=1.+ripple*${snow?".013":".048"}+grit*.32;
        grain*=.76+.24*smoothstep(.0,2.,rim);
        diffuseColor.rgb=mix(diffuseColor.rgb,grain,sand);

        // Central differences give a dynamic normal map. Transform its
        // gradient through the actual road UV Jacobian, including ramps.
        vec2 du=dFdx(stamp),dv=dFdy(stamp);
        vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
        vec3 rx=cross(dy,normal),ry=cross(normal,dx);
        float det=dot(dx,rx);
        float detail=(micro*.029+ripple*${snow?".004":".019"}+drift*.06)*(1.-pressure*.76);
        vec3 bedNormal=normal;
        vec2 gradient=vec2(dFdx(detail),dFdy(detail));
        if(fade*sand>.001){
          vec2 u=vec2(stepUV.x,0.),v=vec2(0.,stepUV.y);
          vec2 slope=.5*vec2(
            bedHeight(texture2D(ruts,stamp+u).a)-bedHeight(texture2D(ruts,stamp-u).a),
            bedHeight(texture2D(ruts,stamp+v).a)-bedHeight(texture2D(ruts,stamp-v).a))/stepUV;
          gradient+=vec2(dot(slope,du),dot(slope,dv));
          normal=normalize(normal-sand*fade*sign(det)*(gradient.x*rx+gradient.y*ry)/max(abs(det),.00001));
        }
        #include <lights_phong_fragment>
        material.specularShininess=mix(material.specularShininess,8.+90.*pow(1.-rough,2.),sand);
        material.specularColor=mix(material.specularColor,vec3(.012+.026*(1.-rough)+ice*.12),sand);
      `).replace("#include <opaque_fragment>",`
        vec3 sunDir=normalize(mat3(viewMatrix)*powderSun);
        // The mobile lighting path interpolates diffuse irradiance from
        // vertices. Restore the light difference across the rut in pixels.
        float relief=dot(normal-bedNormal,sunDir);
        outgoingLight*=1.+sand*(clamp(relief*1.65,-.48,.5)-.085*pressure);
        float wrapLight=clamp((dot(normal,sunDir)+.32)/1.32,0.,1.);
        float scatter=.038+.064*pow(max(0.,dot(-sunDir,normalize(vViewPosition))),4.);
        outgoingLight+=${snow?"vec3(.80,.91,1.)":"vec3(1.,.62,.24)"}*sand*wrapLight*scatter*(1.-pressure*.4);
        #include <opaque_fragment>`);
    };
    // Chart the snow by arc length and signed lane, not X/Z. The same
    // coordinates on and below a viaduct occupy different atlas columns.
    function chart(x,z,hint){
      const p=surface.project({x,y:z},hint);
      const lane=(z-p.y)*Math.cos(p.ang)-(x-p.x)*Math.sin(p.ang);
      return [p.s/surface.g.len,.5+lane/48];
    }
    function stamp(zone,x,z,hint,old){
      const q=zones[zone];
      const [a,b]=snow?chart(x,z,hint):uv(q,...local(q,x,z));
      const [u,v]=snow?chart(old.x,old.z,old.hint):uv(q,...local(q,old.x,old.z));
      const w=canvas.width,h=canvas.height;
      ctx.beginPath();
      if(snow){
        const delta=a-u-Math.round(a-u);
        if(Math.abs(delta)>.012)return;
        const start=u-Math.floor(u),end=start+delta;
        const segment=shift=>{
          ctx.moveTo((start+shift)*w,(1-v)*h);ctx.lineTo((end+shift)*w,(1-b)*h);
        };
        segment(0);
        if(Math.min(start,end)<.002)segment(1);
        if(Math.max(start,end)>.998)segment(-1);
      }else{
        ctx.moveTo(u*w,(1-v)*h);ctx.lineTo(a*w,(1-b)*h);
      }
      ctx.strokeStyle="rgba(255,255,255,.21)";
      ctx.lineWidth=snow?h*1.16/48:w/390;
      ctx.stroke();
    }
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
        if(v.snow?.air){previous.delete(entry.id);continue;}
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
              stamp(zone,x,z,v.s+axle,old);
              dirty=true;
            }
          }
          old.x=x;old.z=z;old.zone=zone;old.hint=v.s+axle;
        }
      }
      if(dirty)mask.needsUpdate=true;
    }
    return {region,update};
  }
  function create(surface,materials,track,group,clock,lights,palette){
    const rain=surface.id==="japan",dust=surface.id==="bahrain",snow=surface.id==="russia";
    if(!rain&&!dust&&!snow&&surface.id!=="canada")return;
    if(rain)wetRoad(surface,track,materials,clock,lights,palette);
    const bed=dust||snow?deformableRoad(surface,track,materials,snow):null;
    const geo=surface.ford?new T.CylinderGeometry(.28,.55,1,6):new T.BoxGeometry(),marker=new T.Object3D();
    function particles(name,n,color,opacity){
      const mat=materials.basic(color,{transparent:true,opacity,depthWrite:false});
      const mesh=new T.InstancedMesh(geo,mat,n);
      mesh.name=name;mesh.frustumCulled=false;group.add(mesh);
      return mesh;
    }
    const fall=particles(rain?"rain":"leaves",rain?530:44,rain?"#befaff":"#ff8b12",rain ? 0.58:.92);
    // Camera-facing pooled quads, two triangles per particle. Z scale
    // stores opacity so dense spray stays translucent behind the player.
    const droplet=new T.PlaneGeometry(),shade=new T.Color(),white=new T.Color("#ffffff");
    const spray=particles(dust?"dust":snow?"powder":"spray",13*72,"#ffffff",1);
    spray.geometry=droplet;
    spray.material.onBeforeCompile=shader=>{
      shader.vertexShader="varying vec3 plume;\n"+shader.vertexShader.replace("#include <project_vertex>",`
        vec4 mvPosition=modelViewMatrix*instanceMatrix[3];
        mvPosition.xy+=position.xy*vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        gl_Position=projectionMatrix*mvPosition;
        plume=vec3(position.xy*2.,length(instanceMatrix[2].xyz));
        ${bed?`// Let large clouds dissolve before they cross the chase camera.
          plume.z*=smoothstep(8.,23.,-mvPosition.z);
          if(mvPosition.z>-8.)gl_Position=vec4(2.,2.,2.,1.);`:""}`);
      shader.fragmentShader="varying vec3 plume;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
        diffuseColor.a*=plume.z*(1.-smoothstep(.0,1.,dot(plume.xy,plume.xy)));
        #include <opaque_fragment>`);
    };
    function put(mesh,i,x,y,z,w,h,d,angle,tilt){
      marker.position.set(x,y,z);marker.rotation.set(tilt,angle,.12,"YXZ");
      marker.scale.set(w,h,d);marker.updateMatrix();mesh.setMatrixAt(i,marker.matrix);
    }
    // Analytic drag and gravity, three interleaved populations in one draw.
    // Once emitted, particles stay in world space even if the driver turns.
    const wakes=bed?Array.from({length:13},()=>({
      slots:Array.from({length:72},()=>({})),last:-1,speed:0
    })):null;
    function powder(v,wake,range,time,quality){
      const speed=Math.abs(v.speed||0),f=Math.min(1.38,speed/165);
      const dx=Math.cos(v.heading),dz=Math.sin(v.heading);
      const angle=v.vx||v.vy?Math.atan2(v.vy,v.vx):v.heading;
      const ux=Math.cos(angle),uz=Math.sin(angle),slip=uz*dx-ux*dz;
      const dt=time-wake.last;
      if(dt<0||dt>.7||wake.x!==undefined&&Math.hypot(wake.x-v.x,wake.z-v.y)>55)for(const slot of wake.slots)slot.life=0;
      const load=dt>0&&dt<.2?Math.min(1,Math.abs(speed-wake.speed)/dt/80):0;
      const turn=Math.min(1,Math.abs(v.steering||0)+Math.abs(slip)*3+load*.4);
      const impulse=v.snow?Math.min(.5,Math.abs(slip)*1.6)+v.snow.landing*1.6+(v.snow.vz>2?.24:0):0;
      const kick=(v.equipment?.active>0?1.23:1)*(1+impulse);
      const count=Math.min(72,2*Math.ceil((quality==="low"?8:quality==="high"?18:14)*
        (.54+f+turn*.28)*kick*(range>95?.35:range>50?.65:1)));
      const rear=v.s-4.03;
      function touchesPowder(side){
        const x=v.x-4.03*dx-side*2.1*dz,z=v.y-4.03*dz+side*2.1*dx;
        return snow||bed.region(rear,x,z)>=0||A.Landscape43?.lipAt(surface,rear,x,z)||
          (v.offroad&&surface.project({x,y:z},rear).distance>surface.roadRadius);
      }
      const left=touchesPowder(-1),right=touchesPowder(1);
      for(let i=0;i<72;i++){
        const slot=wake.slots[i],side=i%2?1:-1;
        const cloud=i%6<2,heavy=i%6>=4;
        const duration=heavy?.34:cloud?(snow?.55:.42):.47;
        // Airborne dust survives a short exit but cannot be reattached
        // to the tyres by a stale interpolated offroad flag.
        if(!snow&&!(side===1?right:left)&&time-slot.start>.18)slot.life=0;
        const drag=heavy?1.3:cloud?4.1:2.6;
        if(!slot.life||time-slot.start>=duration){
          if(v.snow?.air||i>=count||speed<7||!(side===1?right:left))continue;
          const seed=i+Math.floor(time/duration)*73;
          const age=slot.life&&dt<.2?(time-slot.start)%duration:noise(seed,2)*duration;
          slot.life=duration;slot.start=time-age;
          const spread=(side*(2+noise(seed,4)*10)+slip*(v.snow?35:18))*(1+turn*.53);
          const throwSpeed=(5+f*(heavy?19:cloud?12:15))*kick;
          // Reconstruct the birth position when filling a cold pool.
          slot.x=v.x-dx*4.03-dz*side*2.1-ux*speed*age;
          slot.z=v.y-dz*4.03+dx*side*2.1-uz*speed*age;
          slot.y=(v.elevation||0)+.38-(4+speed*age)*Math.sin(v.pitch||0);
          const forward=speed-throwSpeed;
          slot.vx=ux*forward-uz*spread;slot.vz=uz*forward+ux*spread;
          slot.vy=(3+f*(cloud?30:heavy?8:13))*(.65+noise(seed,1)*.71)*kick+
            Math.sin(v.pitch||0)*speed;
          slot.size=(cloud?(snow?9.4:6.6):heavy?(snow?.48:.33):.19)*(.52+f)*(.62+noise(seed,5)*.8)*kick;
          slot.opacity=(cloud?(snow?.29:quality==="high"?.26:.48)/kick:heavy?.94:.72)*Math.min(1,f*2.4);
          slot.tone=noise(seed,6);
        }
        const age=time-slot.start,t=age/duration;
        const distance=(1-Math.exp(-drag*age))/drag;
        const gravity=heavy?66:cloud?5:21;
        const height=slot.y+slot.vy*distance-gravity*(age-distance)/drag;
        const w=slot.size*(cloud?.60+1.32*t:1);
        put(spray,used++,slot.x+slot.vx*distance,height,slot.z+slot.vz*distance,
          w,w*(cloud?(snow?1.13:.92):heavy?.77:1.55),slot.opacity*(1-t*t),0,0);
        shade.set(snow?"#d3edff":heavy?"#bf8037":"#da9945").lerp(white,slot.tone*(snow?.87:.48));
        if(snow)shade.multiplyScalar(heavy?1.55:1.28);
        spray.setColorAt(used-1,shade);
      }
      wake.last=time;wake.speed=speed;wake.x=v.x;wake.z=v.y;
    }
    // Sample earlier tire contacts along the short, straight ford. Analytic
    // flight keeps splashes stable when paused and needs no particle history.
    const ford=surface.ford;
    const rings=ford&&particles("ford-rings",52,"#c6ffff",.55);
    if(rings){
      // Water is transparent too. Composite foam and drops above it.
      rings.renderOrder=2;
      spray.renderOrder=3;
      const points=[],indices=[];
      for(let i=0;i<18;i++){
        const a=i*Math.PI/9,j=i*2,b=(j+2)%36;
        for(const r of [.88,1])points.push(r*Math.cos(a),r*Math.sin(a),0);
        indices.push(j,j+1,b,b,j+1,b+1);
      }
      rings.geometry=new T.BufferGeometry();
      rings.geometry.setAttribute("position",new T.Float32BufferAttribute(points,3));
      rings.geometry.setIndex(indices);
      rings.material.side=T.DoubleSide;
    }
    let ringCount=0;
    function splash(v,range,time,quality){
      const speed=Math.hypot(v.vx,v.vy);
      if(speed<2||Math.abs(surface.gap(ford.center,v.s))>ford.half+6+speed*.43)return;
      const ux=v.vx/speed,uz=v.vy/speed,x=Math.cos(v.heading),z=Math.sin(v.heading);
      const forward=x*ux+z*uz,k=Math.min(1.4,speed/120);
      const count=range>78?20:quality==="low"?40:quality==="high"?72:64;
      for(let i=0;i<count;i++){
        const side=i%2?1:-1,axle=i%4<2?3.7:-4;
        const t=((time*2.35+i/count+noise(i,5)/count)%1)*.42;
        const depth=ford.depth(v.s+axle-speed*forward*t);
        if(!depth)continue;
        const mist=i%6<2,force=(.38+.72*k)*Math.sqrt(depth);
        const vy=force*(16+noise(i,7)*26),h=t*(vy-61*t);
        if(h<0)continue;
        const spread=side*(2.15+force*t*(19+39*noise(i,2)));
        const d=t*speed*(.67+.26*noise(i,3));
        const w=mist?(1.8+6*t)*force:(.44+.62*noise(i,8))*force;
        put(spray,used,v.x+x*axle-ux*d-z*spread,ford.level+.16+h,v.y+z*axle-uz*d+x*spread,
          w,w*(mist?1.12:1.75),(mist?.82:1)*(1-t*1.62),0,0);
        spray.setColorAt(used++,shade.set("#96d9ed").lerp(white,noise(i,4)));
      }
      for(let i=0;i<4;i++){
        const t=(time*2.9+Math.floor(i/2)*.5)%1,side=i%2?1:-1;
        const d=speed*t*.31+3;
        if(!ford.depth(v.s-d*forward))continue;
        marker.position.set(v.x-d*ux-side*3*z,ford.level+.07,v.y-d*uz+side*3*x);
        marker.rotation.set(-Math.PI/2,0,0);
        marker.scale.set(1+t*7,1+t*5,1);
        marker.updateMatrix();
        rings.setMatrixAt(ringCount++,marker.matrix);
      }
    }
    let used=0;
    const tunnel=surface.tunnel;
    const inside=s=>tunnel&&Math.abs(surface.gap(s,tunnel.center))<=tunnel.half;
    function update(snapshot,quality,over){
      bed?.update(snapshot,quality);
      const car=snapshot.visual,time=clock.value,low=quality==="low";
      const speed=Math.min(1,Math.abs(car.speed||0)/180);
      fall.visible=!over&&!bed&&!inside(car.s)&&!(surface.fork?.lower(car)&&car.elevation<-28);
      if(fall.visible){
        fall.count=rain?(low?205:530):low?15:44;
        const a=car.heading,dx=Math.cos(a),dz=Math.sin(a);
        for(let i=0;i<fall.count;i++){
          const side=(noise(i,5)-.5)*93+Math.sin(time+i)*1.3;
          const depth=((noise(i,8)*118+118-(car.s%118))%118)-19;
          const y=(noise(i)*57+57-(time*(rain?74:5)%57))%57;
          const w=rain ? 0.073:.64;
          put(fall,i,car.x+depth*dx-side*dz,y+(car.elevation||0),car.y+depth*dz+side*dx,
            w,rain?1.95+speed*2.65:.16,w,-a-Math.PI/2,rain ? 0.08+speed*.42:time*3+i);
        }
        fall.instanceMatrix.needsUpdate=true;
      }
      if(ford){
        used=ringCount=0;
        if(!over){
          splash(car,0,time,quality);
          for(const e of snapshot.visibleEntries||snapshot.entries||[]){
            if(e.player||!e.visual)continue;
            const distance=Math.hypot(e.visual.x-car.x,e.visual.y-car.y);
            if(distance<155)splash(e.visual,distance,time,quality);
          }
        }
        rings.count=ringCount;rings.visible=ringCount>0;
        if(ringCount)rings.instanceMatrix.needsUpdate=true;
        spray.count=used;spray.visible=used>0;
        if(used)spray.instanceColor.needsUpdate=spray.instanceMatrix.needsUpdate=true;
        return;
      }
      if(bed){
        used=0;
        if(!over){
          const elapsed=snapshot.race?.elapsed||0;
          powder(car,wakes[0],0,elapsed,quality);
          // Standings can reorder between frames. Keep airborne powder
          // attached to the original emitter's pool when cars swap places.
          let i=1;
          for(const e of snapshot.visibleEntries||snapshot.entries||[]){
            if(e.player||!e.visual||i>=13)continue;
            const distance=Math.hypot(e.visual.x-car.x,e.visual.y-car.y);
            let wake=wakes.find(w=>w.id===e.id);
            if(!wake){
              wake=wakes.slice(1).find(w=>w.id===undefined);
              if(!wake)continue;
              wake.id=e.id;
            }
            if(distance<155)powder(e.visual,wake,distance,elapsed,quality);
            i++;
          }
        }
        spray.count=used;spray.visible=used>0;
        if(used)spray.instanceColor.needsUpdate=spray.instanceMatrix.needsUpdate=true;
        return;
      }
      let n=0;
      function wheels(v){
        if(!v||v.speed<8||!rain)return;
        const distance=Math.hypot(v.x-car.x,v.y-car.y);
        if(distance>170)return;
        const s=(v.s%surface.g.len+surface.g.len)%surface.g.len;
        const tile=Math.floor(s/34),p=surface.at(s);
        const lane=(v.y-p.y)*Math.cos(p.ang)-(v.x-p.x)*Math.sin(p.ang);
        const pool=(tile%2===0?-1:1)*(4+5*Math.sin(tile*8));
        const splash=rain&&!inside(s)&&!surface.fork?.lower(v)&&Math.hypot((s%34-17)/12,Math.max(0,Math.abs(lane-pool)-2)/5)<1;
        const a=v.heading,dx=Math.cos(a),dz=Math.sin(a);
        const heading=Math.atan2(v.vy||0,v.vx||0);
        const drift=v.vx||v.vy?heading:a;
        const f=Math.min(1.34,v.speed/165),far=distance>76;
        const count=2*Math.ceil((low?7:quality==="high"?20:15)*(.45+f)*(far?.46:1));
        let tint="#92cded",nearest=40;
        if(rain&&!inside(s))for(const [at,tile] of lights){
          const delta=Math.abs(surface.gap(s,at));
          if(delta<nearest){nearest=delta;tint=palette[tile];}
        }
        for(let i=0;i<count;i++){
          const side=i%2?1:-1;
          const x=v.x-4.03*dx-side*2.1*dz,z=v.y-4.03*dz+side*2.1*dx;

          // Stratified ages keep a continuous plume even at low frame rates.
          const t=((time*2.65+i/count+noise(i,3)/count)%1);
          const mist=i%4<2,spread=t*(1+f*(splash&&!mist?7.4:2.25))*(.36+noise(i,7));
          const d=t*(3+f*(mist?9:6));
          const w=(mist?2.67:splash?.31:.21)*(.55+f)*(.45+t);
          const height=.43+Math.sin(t*2.93)*(.37+f*(splash?3.7:2.15))*(.36+noise(i,8));
          put(spray,n,x-d*Math.cos(drift)-side*spread*dz,
              (v.elevation||0)+height-(4+d)*Math.sin(v.pitch||0),
              z-d*Math.sin(drift)+side*spread*dx,w,w*(mist?.89:1.75),(mist?.36:.87)*(1-t)*Math.min(1,f*2.4),0,0);
          shade.set(tint).lerp(white,mist?.47:.79);
          shade.multiplyScalar(mist?1:1.35);
          spray.setColorAt(n++,shade);
        }
      }
      if(!over&&rain){
        wheels(car);
        for(const e of snapshot.visibleEntries||snapshot.entries||[])if(!e.player)wheels(e.visual);
      }
      if(n)spray.instanceColor.needsUpdate=true;
      spray.count=n;spray.visible=n>0;spray.instanceMatrix.needsUpdate=true;
    }
    return {update,dispose(){if(rings){rings.geometry.dispose();rings.dispose();}geo.dispose();droplet.dispose();fall.dispose();spray.dispose();}};
  }
  A.WorldWeather={create};
})();
