// Diorama inserts for the eight campaign boards. Coordinates are in road units.
(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  const {noise,batch}=A.Diorama3D;
  const themes={
    bahrain:["#ffe1a0","#eec080","#b57748"],
    canada:["#ffd190","#95703c","#556535"],
    england:["#e3efff","#98b057","#4a773f"],
    france:["#ffdb9c","#ba995d","#879143"],
    italy:["#ffebc1","#eab780","#998256"],
    korea:["#ffeed4","#758948","#3d643c"],
    russia:["#c5deff","#fcfaff","#a2b8cc"],
    japan:["#86b6fe","#354557","#182333"],
  };
  const clamp=x=>Math.max(0,Math.min(1,x));
  const sin=Math.sin,cos=Math.cos;
  // One horizontal plane for every reach, including the shallow ford. The
  // reflector is a pass controller only, never a second visible water mesh.
  function riverSurface(level,sections,owned,occluded=[]){
    const size=128, pixels=new Uint8Array(size*size*4);
    for(let i=0;i<size*size;i++){
      const u=i%size*2*Math.PI/size,v=Math.floor(i/size)*2*Math.PI/size;
      const x=.46*sin(7*u+2*v)+.28*cos(13*u-5*v)+.21*sin(29*u+9*v);
      const z=.38*cos(3*u-8*v)+.31*sin(9*u+17*v)+.23*cos(19*u-21*v);
      const n=127/Math.hypot(x,z,1);
      pixels.set([128+x*n,128+z*n,128+n,255],4*i);
    }
    const waves=new T.DataTexture(pixels,size,size);
    waves.wrapS=waves.wrapT=T.RepeatWrapping;
    waves.generateMipmaps=true;
    waves.minFilter=T.LinearMipmapLinearFilter;
    waves.magFilter=T.LinearFilter;
    waves.needsUpdate=true;
    owned.push(waves);
    const mirror=new T.Reflector(new T.PlaneGeometry(),{textureWidth:256,textureHeight:256,multisample:0,clipBias:.001});
    owned.push(mirror.geometry,mirror);
    mirror.rotation.x=-Math.PI/2;
    mirror.position.y=level;
    mirror.updateMatrixWorld();
    const target=mirror.getRenderTarget(),uniforms=mirror.material.uniforms;
    const reflectionRange={value:0},last=new T.Vector3(),direction=new T.Vector3(),local=new T.Vector3();
    let stamp=-Infinity,lens;
    function reflect(renderer,scene,camera,quality,time,water,player,fleet){
      if(quality==="low"||!renderer.extensions.has("EXT_color_buffer_float")){
        reflectionRange.value=0;
        return;
      }
      camera.updateMatrixWorld();
      const high=quality==="high",eye=camera.position;
      // Distant river glints occupy only a few rows of pixels. Exclude
      // them before testing the channel bounds against the four side planes.
      const range=Math.min(camera.far,scene.fog.far,high?420:240);
      const projection=camera.projectionMatrix.elements;
      const tx=1/projection[0],ty=1/projection[5];
      const rx=Math.hypot(1,tx),ry=Math.hypot(1,ty);
      const active=eye.y>level+1&&sections.some(q=>{
        local.set(q.x,level,q.z).applyMatrix4(camera.matrixWorldInverse);
        const d=-local.z,r=q.radius;
        return d>-r&&local.lengthSq()<(range+r)**2&&
          Math.abs(local.x-d*projection[8]*tx)<d*tx+r*rx&&
          Math.abs(local.y-d*projection[9]*ty)<d*ty+r*ry;
      });
      if(!active){reflectionRange.value=0;return;}
      const width=high?512:256;
      const delta=time-stamp;
      const angle=direction.angleTo(camera.getWorldDirection(local));
      const distance=last.distanceTo(eye);
      if(reflectionRange.value===range&&width===target.width&&lens===camera.aspect&&delta>=0&&angle<.10&&distance<9&&
        (delta<(high?1/30:1/18)||(distance<.08&&angle<.002&&delta<.25)))return;
      target.setSize(width,width);
      // Medium reflects scenery only. Avoid submitting the entire field
      // again and keep stale vehicle silhouettes out of the ford.
      const hidden=[water];
      if(!high){
        for(const item of occluded)if(item.visible)hidden.push(item);
        if(player.visible)hidden.push(player);
        if(fleet?.visible)hidden.push(fleet);
      }
      for(const item of hidden)item.visible=false;
      try{mirror.onBeforeRender(renderer,scene,camera);}
      finally{for(const item of hidden)item.visible=true;}
      reflectionRange.value=range;
      stamp=time;lens=camera.aspect;last.copy(eye);direction.copy(local);
    }
    return {reflect,uniforms:{waveMap:{value:waves},riverMap:uniforms.tDiffuse,riverMatrix:uniforms.textureMatrix,reflectionRange}};
  }
  function create(surface,materials,track,scene,sun){
    const {id,outerRadius:r,g}=surface;
    if(!Object.hasOwn(themes,id))return;
    const night=id==="japan",snow=id==="russia",desert=id==="bahrain",autumn=id==="canada";
    const england=id==="england",italy=id==="italy",vines=id==="france",city=id==="korea";
    const [light,soil,shade]=themes[id],sky=scene.children.find(n=>n.isHemisphereLight);
    const vineyard=surface.fork?.cellar;
    const reserve=(x,z)=>vineyard&&A.France3D.reserved(x,z);
    if(vineyard){
      scene.background.set("#ffe8c8");scene.fog.color.set("#ffe4bb");
      sky.color.set("#d8e8fd");sky.groundColor.set("#f2cfa0");
      sun.intensity=2.86;
    }
    sun.color.set(light);
    if(night){
      sky.color.set("#aac2d0");sky.groundColor.set("#836360");sky.intensity=1.53;
      sun.intensity=1.28;
      scene.background.set("#11172f");scene.fog.color.set("#344452");

    }else if(england)sun.intensity=2.35;
    const root=new T.Group(),owned=[],zones=new Map(),clock={value:0};
    const dome=italy?A.ItalyWater3D.sky(scene,sun,sky,owned):snow?A.Winter3D.evening(scene,sun,sky,owned):null;
    const needles=snow?A.Winter3D.needles(materials):null;
    root.name="landscape-"+id;track.group.add(root);
    const box=new T.BoxGeometry(),leaf=new T.SphereGeometry(.5,surface.ford?12:10,surface.ford?9:7),cone=new T.CylinderGeometry(0,.5,1,5);
    const distantLeaf=surface.ford?new T.SphereGeometry(.5,5,3):new T.SphereGeometry(.5,6,4);
    const trunk=new T.CylinderGeometry(.33,.56,1,surface.ford?9:7,surface.ford?4:2);
    if(surface.ford){
      const a=trunk.attributes.position;
      for(let i=0;i<a.count;i++){
        const y=a.getY(i),k=1+.36*Math.max(0,-y*2)**4;
        a.setXYZ(i,a.getX(i)*k+.31*sin(y*5),y,a.getZ(i)*k+.18*cos(y*6));
      }
      trunk.computeVertexNormals();
    }
    // Chamfered masonry caps share the same instanced stream as near trim.
    const cap=new T.CylinderGeometry(.5,.5,1,8,1,false,Math.PI/8);
    const v=cap.attributes.position;
    for(let i=0;i<v.count;i++){
      const bevel=x=>Math.abs(x)<.01?0:Math.sign(x)*(Math.abs(x)>.3?.50:.404);
      v.setXYZ(i,bevel(v.getX(i)),v.getY(i),bevel(v.getZ(i)));
    }
    cap.computeVertexNormals();
    owned.push(box,leaf,cone,distantLeaf,trunk,cap);
    // Break the spherical outline into irregular clumps, shared by every tree.
    for(const shape of [leaf,distantLeaf]){
      const a=shape.attributes.position;
      for(let i=0;i<a.count;i++){
        const x=a.getX(i),y=a.getY(i),z=a.getZ(i);
        const k=1+.21*sin(x*13+z*21+y*5)+.11*cos(x*18+z*12);
        a.setXYZ(i,x*k+.13*y,y*k,z*k);
      }
      shape.computeVertexNormals();
    }
    const paint=materials.lit("#ffffff"),foliage=materials.lit("#ffffff",null,{specular:"#14170e"});
    // A tile of stippled leaf clusters modulates the diffuse and back lighting.
    const canopy=document.createElement("canvas");
    canopy.width=canopy.height=128;
    const ctx=canopy.getContext("2d");
    ctx.fillStyle="#787878";ctx.fillRect(0,0,128,128);
    for(let i=0;i<3200;i++){
      const c=80+Math.floor(noise(i)*175);
      ctx.fillStyle="rgb("+c+","+c+","+c+")";
      ctx.beginPath();ctx.ellipse(noise(i,1)*128,noise(i,2)*128,1+noise(i,6)*3,1,i,0,Math.PI*2);ctx.fill();
    }
    const leaves=materials.canvasTexture(canopy);
    leaves.wrapS=leaves.wrapT=T.RepeatWrapping;
    foliage.customProgramCacheKey=()=>"leaf-light-v4";
    foliage.onBeforeCompile=shader=>{
      materials.daylight(shader);shader.uniforms.leafSun={value:materials.sun};shader.uniforms.canopy={value:leaves};
      shader.fragmentShader="uniform sampler2D canopy;uniform vec3 leafSun;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 p=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec2 st=vec2(p.x+p.z*.55,p.y+p.z*.32);
        float flecks=texture2D(canopy,st/18.).r+.7*texture2D(canopy,st/43.).r;
        float rim=1.-abs(dot(normal,normalize(vViewPosition)));
        // Cut a broken leaf edge where clusters meet the sky.
        if(rim>.49 && flecks<.14+rim*.39)discard;
        outgoingLight*=.53+.67*flecks;
        outgoingLight+=diffuseColor.rgb*.14*smoothstep(.72,1.15,flecks);
        float backLight=max(0.,-dot(normal,normalize(mat3(viewMatrix)*leafSun)));
        outgoingLight+=diffuseColor.rgb*backLight*vec3(.46,.29,.08);
        #include <opaque_fragment>`);
    };
    if(!snow&&!desert)A.Landscape43.finish(paint,night);
    if(snow||desert){
      const edge=A.Landscape43.edge(surface,materials);
      edge.name="drift-banks";edge.receiveShadow=true;root.add(edge);owned.push(edge.geometry);
    }
    const dummy=new T.Object3D();
    function mesh(parent,name,geometry,material){
      const o=new T.Mesh(geometry,material);o.name=name;o.receiveShadow=true;
      parent.add(o);owned.push(geometry);return o;
    }
    // Cull small cells first, then submit their instances together. The GPU
    // buffers only change when the set of visible cells (or their LOD) changes.
    const counts={solid:0,trunk:0,trim:0,cap:0,leaves:0,crown:0,fir:0,pine:0,farPine:0,forest:0,grove:0,sprigs:0,slats:0,vines:0};
    const cellSize=night||italy||surface.ford?40:64;
    function part(type,x,y,z,w,h,d,c,rot=0,tilt=0,anchorX=x,anchorZ=z){
      if(type==="trim"&&w>2&&d>1)type="cap";
      // Foliage and its trellises must change level together. Smaller lots
      // bound the difference between camera-to-cell and camera-to-vine distance.
      const plot=vineyard&&(type==="vines"||type==="slats");
      const size=plot?24:cellSize;
      const a=Math.floor(anchorX/size),b=Math.floor(anchorZ/size),key=size+":"+a+":"+b;
      if(!zones.has(key))zones.set(key,{
        x:(a+.5)*size,z:(b+.5)*size,plot,parts:{},near:false,fine:false,
        radius:size*.71
      });
      const q=zones.get(key);
      if(plot){
        // High slopes can lie far above the shared board plane. Bound
        // their plots around their true height to avoid submitting the
        // hidden side of the valley merely because its crest is tall.
        const span=.68*Math.hypot(w,h,d);
        q.bottom=Math.min(q.bottom??Infinity,y-span);
        q.top=Math.max(q.top??-Infinity,y+span);
        q.y=(q.top+q.bottom)/2;
        q.extent=Math.max(q.extent||0,Math.hypot(x-q.x,z-q.z)+span);
        q.radius=Math.hypot(q.extent,q.top-q.y);
      }else q.radius=Math.max(q.radius,Math.hypot(x-q.x,y-13,z-q.z)+.68*Math.hypot(w,h,d));
      (q.parts[type]??=[]).push([x,y,z,w,h,d,c,rot,tilt]);
      counts[type]++;
    }
    function pack(list,key){
      const matrices=new Float32Array(list.length*16),colors=new Float32Array(list.length*3);
      list.forEach(([x,y,z,w,h,d,c,rot,tilt],i)=>{
        dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(key==="vines"?0:tilt,rot,key==="vines"?tilt:0,"YXZ");
        dummy.updateMatrix();dummy.matrix.toArray(matrices,16*i);
        new T.Color(c).toArray(colors,3*i);
      });
      return {matrices,colors,count:list.length};
    }
    const streams=[];
    function stream(kind,geometry,capacity,override){
      if(!capacity)return null;
      const m=new T.InstancedMesh(geometry,override||(geometry===leaf||geometry===cone||geometry===distantLeaf?foliage:paint),capacity);
      m.name=id+"-"+kind;m.castShadow=kind!=="trim";m.receiveShadow=true;
      // The visible prefix moves across the board. A cached sphere of the
      // previous frame would incorrectly reject newly visible instances.
      m.frustumCulled=false;
      root.add(m);owned.push(m);
      const active=[];
      let size=0,dirty=false;
      const output={
        include(q,key){
          const list=q.parts[key];
          if(!list)return;
          const data=Array.isArray(list)?(q.parts[key]=pack(list,key)):list;
          if(active[size]!==data)dirty=true;
          active[size++]=data;
        },
        flush(){
          if(dirty||active.length!==size){
            let offset=0;
            for(let i=0;i<size;i++){
              const data=active[i];
              m.instanceMatrix.array.set(data.matrices,offset*16);
              m.instanceColor.array.set(data.colors,offset*3);
              offset+=data.count;
            }
            m.count=offset;
            m.instanceMatrix.needsUpdate=true;m.instanceColor.needsUpdate=true;
          }
          m.visible=size>0;active.length=size;size=0;dirty=false;
        }
      };
      // Allocate the color attribute once, before the first shader compile.
      m.setColorAt(0,new T.Color("#ffffff"));
      streams.push(output);
      return output;
    }
    const center=autumn?(surface.bank?.timber??2700):1050,river=surface.landscape&&(autumn||england);
    const origin=surface.at(center);
    // The channel bends between two opposite straights and broadens into
    // a sheltered pool along the inside of the long return bend.
    const ford=surface.ford,crossing=ford&&surface.at(ford.center);
    // Surveyed cross sections (east, north/south, half span). Narrow the
    // river between the two road envelopes, then fan out at the plunge pool.
    const gorge=[[530,369,32],[575,355,29],[620,321,25],[645,300,21],
      [670,274,17],[690,250,15],[710,223,14],[731,198,16],[763,182,21],
      [818,161,24],[865,133,36],[917,117,43],[960,112,22]];
    function reach(x){
      if(surface.bank&&x>=530){
        const i=Math.max(1,gorge.findIndex(q=>q[0]>x));
        const [a,z,w]=gorge[x>=960?gorge.length-2:i-1],[b,v,h]=gorge[x>=960?gorge.length-1:i];
        const f=clamp((x-a)/(b-a));
        return {z:z+(v-z)*f,half:w+(h-w)*f};
      }
      const blend=clamp((x-origin.x-24)/(crossing.x-origin.x-66));
      const z=origin.y+(crossing.y-origin.y)*blend*blend*(3-2*blend);
      const pool=clamp((x-crossing.x-42)/115);
      return {z:z+pool*(10+7*sin(x/25))+7*sin((x-origin.x)/30)*clamp((origin.x-x)/50),
        half:ford.half+pool*12+sin(x*.07)*clamp(Math.abs(x-crossing.x)/80)*2};
    }
    const mouth=surface.bank?958:604;
    function bankDistance(x,z){
      const c=reach(x);
      return Math.hypot(Math.max(0,x-mouth+29),z-c.z)-c.half;
    }
    const channel=(x,z)=>Math.abs((x-origin.x)*cos(origin.ang)+(z-origin.y)*sin(origin.ang)
      +7*sin((x-origin.x)/40))-15;
    const shore=(x,z)=>ford?bankDistance(x,z):river?channel(x,z):Infinity;
    const elevation=s=>surface.bridge?.heightAt(s)||0;
    const clearance=vineyard&&A.France3D.clearance(surface);
    const field=(x,z)=>{
      const p=vineyard?null:surface.project({x,y:z});
      const gap=vineyard?clearance(x,z):p.distance-r;

      const variation=(england||vines||autumn)?.065*sin(x*.145+cos(z*.073))*cos(z*.18+x*.046):0;
      const grain=.5+.24*sin(x/41+sin(z/18))+.16*cos(z/19)+.1*sin(x/9+z/10)+variation;
      let rise=grain*(desert?23:england?19:autumn?13:vines?27:snow?6:2);
      if(vines){
        const level=(rise+gap*.14)/5;
        rise=5*(Math.floor(level)+.35*(level%1));
      }
      if(vineyard){
        if(x>406&&x<856&&z>576&&z<783)rise=0;
        if(x>830&&z>110&&z<590)rise*=.21;
      }
      if(ford){
        const ridge=clamp((north-z+19)/92)+clamp((x-east+5)/96);
        rise+=ridge*(42+62*grain)+clamp((gap-12)/46)*(9+8*sin(x/22)*cos(z/28));
      }
      const coast=shore(x,z),alpha=clamp((200-gap)/80);
      const y=(ford?1.9*clamp((coast+5)/11)*clamp(gap/12):0)+Math.max(0,rise*clamp((gap-7)/56)*alpha)*clamp(coast/24);
      return {y,gap,grain,coast,alpha,s:p?.s};
    };
    // A continuous skirt runs under the boards. Fade before the room edge.
    const ground=batch(),water=batch(),rock=batch(),architecture=batch(),signs=batch();
    const bounds=g.pts.reduce((b,p)=>[Math.min(b[0],p.x),Math.max(b[1],p.x),Math.min(b[2],p.y),Math.max(b[3],p.y)],[Infinity,-Infinity,Infinity,-Infinity]);
    const [west,east,north,south]=bounds;
    let last,prior;
    // Paved districts and the planted terraces carry fine detail in the
    // architecture and vines. Use a coarser underlying soil mesh there.
    const spacing=vineyard?17:night||vines?24:17;
    if(!italy)for(let z=north-153;z<=south+168;z+=spacing){
      const line=[],sea=[];
      for(let x=west-153;x<=east+168;x+=spacing){
        const {y,gap,grain,coast,alpha,s}=field(x,z);
        const c=new T.Color(vineyard?"#bf994d":soil).lerp(new T.Color(vineyard?"#627438":shade),grain);
        const edge=clamp(Math.min(x-west+153,east+156-x,z-north+153,south+156-z)/39);
        const visible=clamp((gap+2)/12)*edge*alpha;
        line.push([x,.018+y,z,c,visible]);
        sea.push([x,.16,z,new T.Color("#4494a1"),clamp((10-coast)/14)*edge*(river&&Math.abs(s-center)<75?1:clamp(gap/22))]);
      }
      for(let i=1;i<line.length&&last;i++){
        const quad=(b,a,c)=>{if(a[i][4]+a[i-1][4]+c[i][4]+c[i-1][4]>0)b.band([a[i-1],a[i]],[c[i-1],c[i]],false);};
        quad(ground,last,line);
        if(!ford&&river)quad(water,prior,sea);
      }
      last=line;prior=sea;
    }
    const bank=materials.terrain(!italy);
    if(desert)bank.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`
        #include <color_fragment>
        vec3 sand=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        float drift=sand.x*2.7+sin(sand.z*.46)+2.*sin(sand.x*.29+sand.z*.2);
        diffuseColor.rgb*=1.+.118*sin(drift)*(1.-smoothstep(.2,2.,fwidth(drift)));
      `);
    };
    // Paint broad contact occlusion once into the terrain's world-space UVs.
    // Overlapping footprints darken naturally, with a bounded final strength.
    const occlusion=document.createElement("canvas");
    occlusion.width=occlusion.height=768;
    const brush=occlusion.getContext("2d");
    const spanX=east-west+320,spanZ=south-north+320;
    brush.setTransform(768/spanX,0,0,-768/spanZ,(160-west)*768/spanX,(south+160)*768/spanZ);
    const forestShade=snow?A.Winter3D.shadows(brush,needles,materials,west,north,spanX,spanZ):null;
    function contact(x,z,w,d,rotation=0){
      brush.save();brush.translate(x,z);brush.rotate(rotation);brush.scale(w,d);
      const grad=brush.createRadialGradient(0,0,.05,0,0,1);
      grad.addColorStop(0,"#000d");grad.addColorStop(.52,"#0007");grad.addColorStop(1,"#0000");
      brush.fillStyle=grad;brush.fillRect(-1,-1,2,2);brush.restore();
    }
    const reaches=[];
    let spray;
    if(ford){
      const deep=new T.Color("#095f64"),shoal=new T.Color("#75c3a2");
      let previous;
      for(let x=west-153;x<mouth+9;x+=5){
        const c=reach(x),line=[];
        if(!reaches.length||x-reaches.at(-1).x>=15)reaches.push({x,z:c.z,radius:c.half+12});
        for(let j=-5;j<=5;j++){
          const z=c.z+j*c.half*.23,coast=bankDistance(x,z);
          const room=surface.bank&&x>530?clamp((surface.project({x,y:z}).distance-r)/4):1;
          const edge=clamp(-coast*.28)*clamp((x-west+153)/43)*room;
          const color=deep.clone().lerp(shoal,clamp(.65+coast*.03+.15*noise(x,j)));
          line.push([x,ford.level,z,color,edge*(.68+.21*noise(x,j))]);
        }
        water.band(previous,line,false);previous=line;
        // Irregular gravel shelves, reed clumps and glacial erratics.
        for(const side of [-1,1]){
          const z=c.z+side*(c.half+noise(x,side)*5-2),f=field(x,z);
          if(f.gap<6||f.coast>7||x>mouth-14)continue;
          const size=1.5+5*noise(x,17);
          contact(x,z,size*1.35,size);
          part("cap",x,f.y+.15*size,z,size*1.5,size*.84,size,"#93897c",x,.53*sin(x));
          if(x%3!==0)grove("sprigs",x,f.y,z+side*3,3+size,6,"#b19b54",x);
        }
      }
      if(surface.bank){
        // A broken basalt shelf with a notch for the stream. Keep the
        // stepped talus behind the curtain and away from the first sweepers.
        function bluff(x,z,w,h,seed){
          let last;
          for(const [j,t] of [0,.24,.31,.52,.57,.84,1].entries()){
            const ring=[];
            for(let k=0;k<12;k++){
              const a=k*Math.PI/6,scale=w*(.78+.22*noise(seed,k))*(1-.41*t+.06*(j%2));
              const c=new T.Color(j%2?"#8b7963":"#685b50").multiplyScalar((.69+.5*noise(k,seed+j))*(j<2?.58:1));
              ring.push([x+scale*cos(a),-5+(h+5)*t*(.96+.07*noise(k,seed)),z+scale*sin(a),c]);
            }
            rock.band(last,ring);last=ring;
          }
          for(let k=1;k<11;k++)rock.tri(last[0],last[k],last[k+1]);
          contact(x,z,w*1.3,w);
        }
        // Local right and downstream axes. The lip faces the first bend.
        function falls(u,v){
          return [893+.963*u-.27*v,106+.27*u+.963*v];
        }
        bluff(...falls(0,-62),59,87,1);
        for(let i=0;i<10;i++){
          const side=i%2?1:-1;
          bluff(...falls(side*(58+9*i),-35+27*noise(i,5)),32+15*noise(i,7),82+49*noise(i,4),i+2);
          bluff(...falls(side*(33+3*i),8+12*noise(i,3)),8+9*noise(i,2),9+18*noise(i,4),20+i);
        }
        const curtain=batch();
        for(let strand=-3;strand<=3;strand++){
          let prior;
          for(let i=0;i<=24;i++){
            const t=i/24,line=[];
            for(let j=-4;j<=4;j++){
              const u=(strand*8+j)*(1+.17*t)+sin(6*t+strand);
              const [x,z]=falls(u,-39+39*t+4*sin(2*strand)+sin(u*2+t*3));
              const y=(85+3*cos(strand*2))*(1-t*t)+ford.level;
              line.push([x,y,z,new T.Color("#bef2f5"),.91-.28*noise(j,strand),u,t]);
            }
            curtain.band(prior,line,false);prior=line;
          }
        }
        const cascade=materials.lit("#ffffff",null,{vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide});
        cascade.forceSinglePass=true;
        cascade.onBeforeCompile=shader=>{
          shader.uniforms.seconds=clock;
          shader.vertexShader="varying vec2 stream;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nstream=uv;");
          shader.fragmentShader="uniform float seconds;varying vec2 stream;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
            float t=stream.y*48.-seconds*9.;
            float streak=sin(stream.x*3.7+.7*sin(t))+sin(stream.x*1.6+t*.43);
            outgoingLight=vec3(.39,.73,.81)+vec3(.18,.13,.11)*(streak+.7*sin(t+streak));
            #include <opaque_fragment>`);
        };
        mesh(root,"cascade",curtain.build(),cascade).renderOrder=1;
        const mist=new T.ShaderMaterial({
          transparent:true,depthWrite:false,uniforms:{seconds:clock},
          vertexShader:`
            uniform float seconds;
            varying float fade;
            varying vec2 disc;
            void main(){
              float i=float(gl_InstanceID);
              float t=fract(i*.618+seconds*(.5+.25*sin(i)));
              float radius=i<24.?4.+6.*t:.12+.26*t;
              vec3 p=vec3(893.,1.,106.)+vec3(28.*sin(i*7.)-4.*t,14.*t*(1.-t)+6.*t,8.*sin(i*7.)+12.*t);
              vec4 view=modelViewMatrix*vec4(p,1.);
              view.xy+=position.xy*radius;
              gl_Position=projectionMatrix*view;
              disc=uv*2.-1.;
              fade=(i<24.?.31:.85)*sin(3.14159*t);
            }`,
          fragmentShader:`
            varying float fade;
            varying vec2 disc;
            void main(){
              gl_FragColor=vec4(.81,.95,1.,fade*max(0.,1.-dot(disc,disc)));
              #include <colorspace_fragment>
            }`
        });
        spray=new T.InstancedMesh(new T.PlaneGeometry(),mist,100);
        spray.frustumCulled=false;spray.renderOrder=2;
        root.add(spray);owned.push(spray,spray.geometry,mist);
      }
      const pavement=track.group.getObjectByName("unchanged-road").material;
      const compile=pavement.onBeforeCompile;
      pavement.onBeforeCompile=shader=>{
        compile.call(pavement,shader);
        if(surface.bank){
          const [a,b,c,d]=surface.bank.carousel.map(n=>n.toFixed(3));
          shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
            float s=vCourse.x;
            float onBank=smoothstep(${a},${b},s)*(1.-smoothstep(${c},${d},s));
            float slabs=onBank*(1.-smoothstep(8.,8.35,vCourse.y))*smoothstep(-band+1.6,-band+2.,vCourse.y);
            float joint=abs(fract((s-${b})/8.5+.003*vCourse.y+.5)-.5);
            float seam=smoothstep(.011,.026+fwidth(joint),joint);
            float panel=fract(sin(floor((s-${b})/8.5+.003*vCourse.y))*319.);
            vec3 concrete=vec3(.40,.37,.31)*(.93+.14*panel+.42*grit-.10*rubber)*(.38+.62*seam);
            outgoingLight=mix(outgoingLight,outgoingLight*concrete/max(vec3(.07),road),slabs);
            #include <opaque_fragment>`);
        }
        shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
          float damp=1.-smoothstep(${ford.half.toFixed(1)},39.,abs(vCourse.x-${ford.center.toFixed(1)}));
          outgoingLight=mix(outgoingLight,outgoingLight*.54+vec3(.09,.17,.19)*
            pow(1.-abs(dot(normal,normalize(vViewPosition))),3.),damp);
          #include <opaque_fragment>`);
      };
    }
    const contactMap=materials.canvasTexture(occlusion);
    const strength={value:.4},baseBank=bank.onBeforeCompile;
    bank.onBeforeCompile=shader=>{
      baseBank.call(bank,shader);
      shader.uniforms.contactMap={value:contactMap};
      shader.uniforms.contactScale=strength;
      shader.fragmentShader="uniform sampler2D contactMap;uniform float contactScale;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 groundPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        vec2 plot=(groundPos.xz-vec2(${west-160},${north-160}))/vec2(${spanX},${spanZ});
        outgoingLight*=1.-contactScale*texture2D(contactMap,plot).a;
        #include <opaque_fragment>`);
    };
    for(const obj of track.layout?.objects||[])if(obj.at&&obj.w&&obj.d)
      contact(obj.at.x,obj.at.y,obj.w*.85,obj.d*.85,obj.at.ang);
    for(const b of surface.bridge?.specs||[])for(const side of [-1,1]){
      const p=surface.at(b.center+side*b.plateau);
      contact(p.x,p.y,25,r+13,p.ang);
    }
    if(!desert&&!snow){
      bank.aoMapIntensity=.94;
      bank.normalScale.set(.82,.82);
    }
    if(!italy)mesh(root,"blended-ground",ground.build(),bank).renderOrder=-2;
    if(surface.landscape&&!vineyard&&!italy){
      const slopes=surface.terrain.rows.flatMap(([a,b,c,d])=>river&&b===center-40?[[a,b+15],[c-15,d]]:[[a,d]]);
      mesh(root,"hillsides",A.Terrain3D.embankment(surface,slopes,.72),
        materials.lit(shade,materials.maps.wood,{side:T.DoubleSide}));
    }
    // From below the quay the cliff hides the asphalt, kerbs, rails and
    // starting grid. Keep the terrain, port and town in the medium mirror.
    const reflection=italy
      ?riverSurface(A.ItalyWater3D.level,reaches,owned,track.group.children.filter(item=>item!==root))
      :ford&&riverSurface(ford.level,reaches,owned);
    let channelMesh;
    if(river){
      // Flat, top-lit channel. Only one side can be visible from the road.
      const wet=ford?materials.lit("#ffffff",null,{vertexColors:true,transparent:true,
        depthWrite:false,side:T.DoubleSide,shininess:30}):materials.terrain(true);
      if(ford)wet.forceSinglePass=true;
      else wet.roughness=.22;
      wet.onBeforeCompile=shader=>{
        shader.uniforms.seconds=clock;
        if(ford){
          Object.assign(shader.uniforms,reflection.uniforms);
          shader.fragmentShader="uniform sampler2D riverMap,waveMap;uniform mat4 riverMatrix;uniform float reflectionRange;\n"+shader.fragmentShader;
        }
        shader.fragmentShader="uniform float seconds;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
          vec3 pos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          vec2 uv=pos.xz*.44;
          float fringe=pow(1.-abs(dot(normal,normalize(vViewPosition))),4.);
          ${ford?`
          vec2 flow=pos.xz+vec2(seconds*2.7,0.);
          vec2 wave=texture2D(waveMap,flow/38.).rg+texture2D(waveMap,(flow.yx+seconds*.74)/17.).gr-1.;
          float shallows=smoothstep(.22,.62,diffuseColor.g);
          float rough=.22+.45*shallows+.18*length(wave);
          vec3 slope=normalize(vec3(wave.x*rough,1.,wave.y*rough));
          float grazing=pow(1.-abs(dot(slope,normalize(cameraPosition-pos))),3.);
          vec3 sky=vec3(.27,.49,.59)+wave.y*.17;
          if(reflectionRange>0.){
            // Reflector includes its own -90 degree rotation in textureMatrix.
            vec4 st=riverMatrix*vec4(pos.x,-pos.z,0.,1.);
            vec2 q=st.xy/max(.001,st.w)+wave*rough*.046;
            vec2 edge=min(q,1.-q);
            vec2 blur=vec2(.007*rough,0.);
            vec3 reflected=.5*texture2D(riverMap,q).rgb+.25*(texture2D(riverMap,q+blur).rgb+texture2D(riverMap,q-blur).rgb);
            float fade=1.-smoothstep(.75*reflectionRange,reflectionRange,distance(cameraPosition,pos));
            sky=mix(sky,reflected,fade*smoothstep(0.,.04,min(edge.x,edge.y)));
          }
          outgoingLight=mix(outgoingLight*.72+vec3(.004,.064,.057),sky,.29+.57*grazing);
          float turbulence=sin(flow.x*2.+wave.y*4.)+cos(pos.z*2.7+wave.x*5.);
          float foam=shallows*smoothstep(1.2,2.,turbulence);
          ${surface.bank?`
          float fan=length((pos.xz-vec2(890.,112.))*vec2(.57,1.));
          foam=max(foam,1.-smoothstep(8.,25.,fan+5.*turbulence+3.*sin(fan-seconds*6.)));
          `:""}
          outgoingLight=mix(outgoingLight,vec3(.72,.92,.92),foam);
          diffuseColor.a=min(1.,diffuseColor.a*(.92+.32*grazing+foam));
          `:`
          float chop=sin(uv.x+seconds+cos(uv.y))+sin(uv.y*1.7-seconds*.7+sin(uv.x));
          outgoingLight=mix(outgoingLight,vec3(.45,.81,.94),.48*fringe)
             +vec3(.18,.31,.29)*pow(max(0.,1.-abs(chop)),6.);`}
          #include <opaque_fragment>`);
      };
      channelMesh=mesh(root,"shallow-water",water.build(),wet);
    }
    // Track-aligned timber deck or masonry span. The arch is open over water.
    if(river){
      const h=elevation(center);
      for(const side of [-1,1]){
        for(let i=-13;i<=13;i++){
          const p=surface.at(center+i*3,side*(r+.6)),rot=-p.ang;
          const soffit=autumn?h-3:Math.sqrt(Math.max(0,1-(i/8)**2))*(h-2.5);
          part("solid",p.x,(h+soffit)/2,p.y,3.2,h-soffit,2,autumn?"#835736":"#958672",rot);
          if(!autumn||i%3===0)part("solid",p.x,h+1.9,p.y,autumn?1.6:3.1,3.8,1.8,autumn?"#673d23":"#b3a68e",rot);
          part("trim",p.x,h+4,p.y,3.2,.65,2.1,autumn?"#b47a3e":"#d4c3a9",rot);
          if(autumn&&i%3===0){
            part("slats",p.x,h+2.6,p.y,8.9,.45,.6,"#d6a86e",rot);
            part("slats",p.x,h+1.9,p.y,.58,.58,2.1,"#353534",rot);
          }
          if(!autumn&&Math.abs(i)<8)
            part("trim",p.x,soffit+.42,p.y,2.83,1.3,2.64,"#c0b197",rot);
          if(autumn&&Math.abs(i)===7)part("solid",p.x,h/2,p.y,3,h,3,"#58331e",rot);
          if(!autumn)for(let j=soffit+1;j<h;j+=1.8)
            part("trim",p.x,j,p.y,2.9,1.58,2.32,i%3?"#877e6c":"#a39781",rot);
        }
      }
      if(autumn)for(let i=-26;i<=26;i++){
        const p=surface.at(center+i*1.5);
        part("solid",p.x,h-.11,p.y,1.46,.4,2*r,i%3?"#946640":"#ae8358",-p.ang);
      }
    }
    function forest(x,y,z,h,width,i,key="farPine"){
      if(overlooksFalls(x,z))return;
      for(const a of [i,i+Math.PI/2])
        part(key,x,y+h*.5,z,width,h,width,i%3?"#ffffff":"#cadbec",a);
    }
    const palette=autumn?["#c3481f","#e78b19","#a5a139","#f3bd38","#a9341e","#5c7935"]:
      italy?["#78844c","#9f9b59","#708556"]:["#426836","#618831","#83994c","#3e6432"];
    // Clear only the viewing corridor between the spiral and the cascade.
    function overlooksFalls(x,z){
      return surface.bank&&z>75&&z<353&&Math.abs(x-(893-.16*(z-106)))<45+.31*(z-75);
    }
    function grove(key,x,y,z,h,w,color,i){
      if(overlooksFalls(x,z))return;
      for(const a of [i,i+Math.PI/2])part(key,x,y+h*.5,z,w,h,w,color,a);
    }
    function tree(x,y,z,i,h){
      const evergreen=snow||vines&&(!vineyard||i%3===0)||italy&&i%2;
      contact(x,z,h*.39,h*.35);
      if(!snow)contact(x-h*.29,z+h*.39,h*.67,h*.31,2.18);
      part("trunk",x,y+h*.21,z,h*.072,h*.59,h*.067,evergreen?"#544538":"#694328",i);
      if(evergreen){
        if(snow){
          const width=h*(.51+.16*noise(i,9));
          part("pine",x,y+h*.5,z,width,h,width,"#ffffff",i);
          forest(x,y,z,h,width,i);
          forestShade.cast(x,z,h);
          return;
        }
        grove("sprigs",x,y,z,h*1.17,h*.32,"#335b39",i);
        for(let j=0;j<3;j++){
          const w=h*(.215+.05*noise(i,j))*(1-.18*j),top=y+h*(.38+.2*j);
          part("fir",x,top,z,w,h*.51,w,"#285440",i);
        }
      }else{
        const c=palette[i%palette.length];
        grove("grove",x,y,z,h*1.38,h*1.47,c,i);
        if(ford){
          contact(x,z,h*.17,h*.21);
          for(let j=0;j<4;j++){
            const a=i+j*2.4;
            part("slats",x+sin(a)*h*.128,y+h*(.48+j*.046),z+cos(a)*h*.128,h*.023,h*.29,h*.024,"#634128",a,.95,x,z);
          }
        }
        for(const a of [i,i+2.7])
          part("slats",x+sin(a)*h*.09,y+h*.43,z+cos(a)*h*.09,h*.036,h*.37,h*.034,"#5b402a",a,.65);
        // One simplified crown replaces three eight-face diamonds at range.
        // Anchor all three clusters in the trunk cell so the LOD swaps together.
        part("crown",x,y+h*.69,z,h*.73,h*.72,h*.70,c,i,.53*sin(i));
        for(let j=0;j<3;j++){
          const w=h*(.53-.045*j)*(.9+.21*noise(i,j));
          part("leaves",x+sin(i+2*j)*h*.16,y+h*(.56+.105*j+.1*noise(j,i)),z+cos(i+2*j)*h*.16,w,w*(ford?1.06+.47*noise(i,j):1.24),w,ford?new T.Color(c).multiplyScalar(.69+.23*j):c,j,ford?.37*sin(i+j):0,x,z);
        }
      }
    }
    // Continuous roadside planting and drystone walls. Test against the
    // nearest arm, not just the centreline sample used to propose a site.
    if(!italy)for(let i=0;i<g.len/13;i++)for(const side of [-1,1]){
      const s=i*13,n=noise(i,side),dist=r+9+29*n;
      const p=surface.at(s,dist*side),{y,gap,coast}=field(p.x,p.y);
      if(gap<8||coast<7||night||overlooksFalls(p.x,p.y)||reserve(p.x,p.y))continue;
      if(desert){
        if(i%3)continue;
        for(let j=0;j<5;j++)part("trim",p.x+sin(j)*1.7,y+1,p.y+cos(j)*1.6,1,4+4*n,.85,"#bb8d42",j,.55);
      }else if(autumn||england&&i%2===0||snow&&i%3!==0||vines&&i%6===0||
          city&&i%4===0&&s<1550){
        tree(p.x,y,p.y,i,snow?Math.min(gap*2.9,39+41*n):Math.min(gap*1.5,autumn?20+28*n:12+21*n));
      }
      if((autumn||england||city||vines)&&i%2===0&&gap>11){
        const h=4+5*noise(i,5);
        grove("sprigs",p.x,y,p.y,h,1.9*h,palette[(i+1)%palette.length],i);
        contact(p.x,p.y,h,h*.73);
      }
      if(river&&coast<32&&gap>9){
        for(let j=0;j<4;j++){
          const x=p.x+5*cos(j+i),z=p.y+5*sin(j+i),f=field(x,z);
          const size=2+noise(i,j)*5;
          part("cap",x,f.y+.29*size,z,size*1.5,size,size,j%2?"#877d65":"#a19276",j,.28);
        }
      }
      if((autumn||desert||vineyard)&&i%(vineyard?10:4)===0&&gap>18){
        contact(p.x,p.y,21,19);
        const color=new T.Color(desert?"#b8814a":"#796658");
        let prev;
        const facets=ford?12:8;
        for(const [j,t] of [0,.38,.45,.82,1].entries()){
          const ring=[];
          for(let k=0;k<facets;k++){
            const angle=k*2*Math.PI/facets,w=Math.min(gap-3,21)*(1-.62*t)*(.63+.36*noise(k,i+j));
            ring.push([p.x+w*cos(angle),y-6+t*((vineyard?9+14*n:14+30*n)+4*noise(i,k)),p.y+w*sin(angle),color.clone().multiplyScalar([.43,.78,.56,.94,1.19][j])]);
          }
          rock.band(prev,ring);prev=ring;
        }
        for(let k=1;k<facets-1;k++)rock.tri(prev[0],prev[k],prev[k+1]);
      }
      if((england||vines)&&i%18<13&&coast>35){
        const at=surface.at(s,side*(r+3)),h=elevation(s);
        if(surface.project(at).distance<r+1||reserve(at.x,at.y))continue;
        part("solid",at.x,h+1.4,at.y,13.2,3.1,2.5,"#93836a",-at.ang);
        for(let k=-1;k<=1;k++){
          const u=surface.at(s+k*4.3,side*(r+3));
          part("trim",u.x,h+3,u.y,4.14,.84+n,2.76,"#c6b99b",-u.ang);
        }
        if(england)grove("sprigs",at.x,h+1,at.y,8+4*n,17,"#91b44d",i);
        if(i%2===0)for(let k=-1;k<=1;k++){
          const block=surface.at(s+4*k,side*(r+1.79));
          part("slats",block.x,h+1.1+n*.35,block.y,3.89,1.28,.51,k%2?"#baac90":"#807866",-block.ang);
        }
        if(england)for(const type of ["leaves","crown"])part(type,at.x,h+4,at.y,21,5+3*n,6,"#527936",-at.ang);
      }
    }
    if(vineyard)A.France3D.create(surface,materials,{root,part,mesh,contact,field,clock,grove,tree});
    else if(vines){
      for(let j=0;j<24;j++)for(let i=0;i<27;i++){
        const x=590+j*10-i*2.15,z=90+i*18;
        const {y,gap}=field(x,z);
        if(gap<8||gap>128)continue;
        part("solid",x,y+.65,z,2.8,4.3,18.3,j%3?"#55762b":"#738b31",-.117);
        part("trim",x,y+3,z,3.7,1.3,17.6,"#839d3e",-.117);
        for(const offset of [-4,4])
          grove("sprigs",x,y+.2,z+offset,5.3+noise(i,j)*2,9,j%2?"#b8c84b":"#739344",j);
        if(i%2===0)part("trim",x-2,y+1,z,.52,6,.58,"#745236");
      }
    }
    if(italy){
      const env={root,part,mesh,contact,tree,grove,bank};
      const coast=A.ItalyCoast3D.create(surface,materials,env);
      A.ItalyVillage3D.create(surface,materials,{...env,...coast});
      channelMesh=A.ItalyWater3D.create(surface,materials,{root,mesh,clock,owned,reaches,reflection,ground:coast.ground});
    }
    // Eight painted shopfronts share a single texture and a single mesh.
    // The top strip is reserved for vertical light boxes.
    const lanterns=night?["#60dfcf","#fc5467","#ffd16b","#e477ae","#fff1d2"]:["#54fcff","#ff3759","#ffad45","#ff66cf","#fff2c6"];
    const lights=[];
    function facadeAtlas(){
      const canvas=document.createElement("canvas");
      canvas.width=1024;canvas.height=512;
      const ctx=canvas.getContext("2d");
      const fill=(c,...args)=>{ctx.fillStyle=c;ctx.fillRect(...args);};
      for(let i=0;i<8;i++){
        ctx.save();ctx.translate(i*128,0);
        const neon=lanterns[i%5];
        fill(neon,0,0,128,128);fill("#1b1830",8,3,111,122);
        ctx.font="bold 29px sans-serif";ctx.textAlign="center";ctx.fillStyle=neon;
        [...["東京食堂","夜の街","珈琲店","ラーメン","寿司","花火","温泉","星空"][i]].forEach((ch,j)=>{ctx.save();ctx.translate(64,28+j*30);ctx.scale(3.1,1);ctx.fillText(ch,0,0);ctx.restore();});
        const plaster=night?["#1b2533","#263039","#312a31"]:snow?["#a14932","#873933","#aa532f"]:england?["#ede0bf","#c5bd98","#ddceac"]:["#ffd396","#e4916d","#ede2b8","#f3ac85","#ffc979"];
        fill(plaster[i%plaster.length],0,128,128,384);
        for(let j=0;j<64;j++)for(let k=-1;k<9;k++)
          fill(snow?"#49140344":"#35280e16",k*16+(j%2)*8,128+j*6,15,5);
        for(let j=0;j<4;j++){
          const y=140+j*88;
          fill("#1c172535",0,y-6,128,8);fill("#fff2dd88",0,y-9,128,3);
          for(let k=0;k<3;k++){
            const x=12+k*42;
            if(!night)fill(i%2?"#365f51":"#396083",x-8,y+7,36,51);
            if(!night)for(let l=0;l<9;l++)fill("#173c4570",x-7,y+9+l*5,34,2);
            if(night)fill("#162638",x-6,y+5,32,63);
            fill("#10132465",x-5,y+3,31,65);
            fill(night?"#46505a":"#ffeeca",x-2,y+5,24,55);
            fill(night&&noise(k+j*3,i)>.68?"#ffcd85":"#273a4c",x,y+8,20,49);
            fill("#ffe4b933",x+2,y+9,6,46);
            fill("#000c2466",x+1,y+8,18,6);
            fill(night?"#1a2429":"#efdbb3",x+9,y+8,2,49);fill(night?"#1b2128":"#edd3a6",x,y+25,20,2);
            fill(night?"#5b6267":"#fffae1",x-3,y+60,26,4);
          }
        }
        fill("#452c28",44,448,40,64);fill("#d5974f",49,455,30,26);
        if(night){
          fill("#111923",0,402,128,110);
          for(let k=0;k<6;k++){
            fill(noise(k,i)>.25?"#ebae76":"#406069",k*21+2,435,18,65);
            fill("#ffffff42",k*21+4,435,3,56);
            fill("#101921aa",k*21+2,484,18,14);
          }
          fill(neon,3,411,122,3);
          fill("#0b0f16",0,0,128,128);
          ctx.strokeStyle=neon;ctx.lineWidth=5;ctx.strokeRect(4,3,120,122);
          ctx.shadowColor=neon;ctx.shadowBlur=6;ctx.fillStyle=neon;
          const label=["ホテル","夜の街","珈琲","ラーメン","寿司","花火","温泉","星空"][i];
          [...label].forEach((ch,j)=>{
            ctx.save();ctx.translate(64,(j+.75)*118/label.length);
            ctx.scale(3.1,Math.min(1.6,3.5/label.length));ctx.fillText(ch,0,0);ctx.restore();
          });
        }
        ctx.restore();
      }
      return materials.canvasTexture(canvas);
    }
    const lots=[];
    function house(x,z,rot,i,church=false){
      if(reserve(x,z))return;
      const f=field(x,z);
      const w=night?38+i%3:29+i%10,d=night?20:22,h=night?32+noise(i)*57:snow?33+i%15:england?15:19+i%13;
      const radius=Math.hypot(w,d)*.51;
      if(f.gap<radius+3||f.coast<radius||lots.some(p=>Math.hypot(p.x-x,p.z-z)<(night?26:p.radius+radius)))return;
      if(!night&&track.layout?.objects.some(p=>Math.hypot(p.at.x-x,p.at.y-z)<radius+Math.hypot(p.w,p.d)/2))return;
      contact(x,z,w*.94,d*.98,rot);
      lots.push({x,z,radius});
      const y=f.y,roof=y+h,tile=i%8;
      const at=(u,v)=>[x+u*cos(rot)-v*sin(rot),z+u*sin(rot)+v*cos(rot)];
      const detail=(type,u,dy,v,a,b,c,color,tilt=0)=>{
        const [px,pz]=at(u,v);
        part(type,px,dy,pz,a,b,c,color,-rot,tilt);
      };
      const white=new T.Color("#ffffff");
      function panel(b,u,v,a,c,bottom,top,sign=false){
        const p=at(u,v),q=at(a,c);
        const point=([x,z],h,t,j)=>[x,h,z,white,1,(tile+t)/8,sign ? 0.76+j*.23:.006+j*.737];
        b.band([point(p,bottom,.01,0),point(q,bottom,.99,0)],[point(p,top,.01,1),point(q,top,.99,1)],false);
      }
      for(const side of [-1,1]){
        panel(architecture,-w*.5,side*d*.5,w*.5,side*d*.5,y,roof);
        panel(architecture,side*w*.5,-d*.5,side*w*.5,d*.5,y,roof);
        detail("trim",0,roof-.4,side*d*.5,w+1,.84,1.8,"#ddcebc");
        for(let j=-1;j<=1;j++){
          detail("trim",j*w*.328,y+h*.15,side*(d*.5+.35),w*.22,.68,1.45,"#dccfba");
        }
        if(night){
          for(const k of [7,27])detail("slats",side*w*.35,k,side*(d/2+3.5),.55,.63,7.2,"#31384e");
          detail("slats",-w*.37,5,side*(d/2+2),.48,10,.48,"#465069");
          detail("slats",-w*.37,10,side*(d/2+2),1.6,2.3,1.6,lanterns[tile%5]);
          panel(signs,side*w*.35,side*(d/2+1),side*w*.35,side*(d/2+7),6,29,true);
          panel(signs,side*w*.35-3,side*(d/2+1),side*w*.35+3,side*(d/2+1),6,29,true);
          detail("solid",0,6,side*(d/2+1),w,1,4,lanterns[tile%5]);
        }
        if(night)for(let k=1;k<=3;k+=2){
          const level=y+h*k/4;
          detail("trim",0,level,side*(d/2+1),w*.67,.65,3,"#dfd2b3");
          detail("trim",0,level+2,side*(d/2+2.3),w*.67,.35,.4,"#373444");
          for(let j=-3;j<=3;j+=2)detail("trim",j*w*.107,level+1,side*(d/2+2.3),.25,2,.25,"#504856");
        }
        if(!night){
          const clay=england?"#595454":snow?"#f2f4ff":i%2?"#b94c29":"#d97c49";
          if(side===1)detail("slats",0,roof+5.9,0,w+3,1.25,1.65,clay);
          detail("slats",side*w*.44,y+h/2,side*(d*.5+.32),.58,h,.6,"#675d50");
          if(england||vines){
            detail("slats",0,y+4.9,side*(d/2+1),w*.36,.8,3.4,clay,side*.26);
            for(const a of [-1,1])detail("slats",a*w*.15,y+2,side*(d/2+2),.42,4,.42,"#654b33");
          }
          detail("solid",0,roof+2.6,side*d/4,w+3,1.8,d*.68,clay,side*.48);
          const tip=u=>{const [px,pz]=at(side*w/2,u);return [px,roof+(u?-.4:6),pz,new T.Color("#ceb390")];};
          rock.tri(tip(-d/2),tip(0),tip(d/2));
        }
      }
      detail("solid",0,y*.5-1,0,w+3,y+2,d+3,snow?"#afbbb9":"#877665");
      if(night){
        detail("solid",0,roof,0,w+1,1.4,d+1,"#485365");
        detail("solid",0,roof+2,0,w*.5,4,d*.6,"#3d4153");
        const p=surface.at(f.s);lights.push([f.s,tile%5,(z-p.y)*cos(p.ang)-(x-p.x)*sin(p.ang)]);
      }else{
        detail("solid",w*.27,roof+4,0,4,12,4,"#863c26");
        detail("trim",w*.27,roof+10,0,5,1.3,5,"#f8eaca");
        if(church||snow&&i%3===0){
          detail("solid",0,roof+8,0,13,22,13,snow?"#913828":"#f2d5a5");
          detail("fir",0,roof+29,0,18,24,18,snow?"#286153":"#505a62");
          detail("solid",0,roof+41,0,.8,6,.8,"#ffb934");
        }
      }
    }
    if(night||vines||england||snow){
      if(night){
        let index=0;
        const cross=A.JapanWest.crossing(surface);
        A.Tokyo3D.district(surface,root,mesh,materials,part,lights,cross);
        // Adjacent lots share their front corners. Only the junction, portals
        // and the safety envelope of a neighbouring bend interrupt a block.
        const shops=Math.ceil(g.len/23),length=g.len/shops;
        const mist=batch(),walk=batch(),white=new T.Color("#ffffff");
        for(let i=0;i<shops;i++)for(const side of [-1,1]){
          const s=i*length,dist=Math.abs(surface.gap(s,cross));
          if(dist<29||Math.abs(surface.gap(s,surface.tunnel.center))<278)continue;
          const tile=(i+(side>0?3:0))%8,h=57+noise(i,side)*65;
          const at=(d,u)=>surface.at(s+u,side*(r+d));
          const p=at(5,-length/2),q=at(5,length/2),mid=at(5,0);
          const span=Math.hypot(p.x-q.x,p.y-q.y);
          if(span<3||[p,q,mid].some(a=>surface.project(a).distance<r+.25))continue;
          const point=(a,y,u,v)=>[a.x,y,a.y,white,1,(tile+u)/8,v];
          function wall(a,b,base,top,v0,v1){
            const row=(y,v)=>[point(a,y,.01,v),point(b,y,.99,v)];
            architecture.band(row(base,v0),row(top,v1),false);
          }
          // Shop windows below the canopy, then a projecting bay with
          // repeated storeys, returns and a darker recessed roofline.
          wall(p,q,0,13,.006,.22);
          const setback=1+noise(i,7)*2;
          const a=at(5-setback,-length/2),b=at(5-setback,length/2);
          for(let floor=13;floor<h;floor+=36){
            const top=Math.min(floor+36,h);
            wall(a,b,floor,top,.22,.741);
            for(const [end,u] of [[a,-length/2],[b,length/2]])
              wall(end,at(10,u),floor,top,.22,.741);
          }
          const yaw=-Math.atan2(q.y-p.y,q.x-p.x);
          const detail=(type,u,d,y,w,height,depth,color)=>{
            const v=at(d,u);
            part(type,v.x,y,v.y,w,height,depth,color,yaw);
          };
          contact(mid.x,mid.y,span,10,-yaw);
          detail("solid",0,7,h,span+.4,1.1,10,"#192532");
          detail("solid",0,2,10.6,span+.3,1.1,6,"#16202a");
          detail("slats",0,1.7,9.9,span*.92,.28,4,"#ffe4ae");
          detail("slats",0,1,13,span,.65,4,"#465561");
          detail("slats",0,2,31,span,.55,2.4,"#314052");
          for(const k of [-.47,0,.47])detail("slats",k*length,4.7,5,.57,10,.7,"#1b252c");
          for(const k of [-.49,.49])detail("trim",k*length,4-setback,h/2,.72,h,1.2,"#16212b");
          const pavement=(u,d,y,c)=>{const a=at(d,u);return [a.x,y,a.y,new T.Color(c)];};
          const section=u=>[pavement(u,-.2,0,"#29343b"),pavement(u,-.2,.46,"#97a3a1"),
            pavement(u,1,.46,"#52646b"),pavement(u,5,.46,"#17242b")];
          walk.band(section(-length/2),section(length/2),false);
          const signS=s+side*length*.28,low=11+noise(i,9)*6,top=low+15+noise(i,4)*10;
          const blade=y=>[.02,.98].map(t=>{
            const v=surface.at(signS,side*(r-5.8+t*7.3));
            return point(v,y,t,y===low?.757:.995);
          });
          signs.band(blade(low),blade(top),false);
          // Diffusion in rain around each blade and its shop window.
          const veil=(y,opacity)=>[-1,0,1].map(k=>{
            const v=surface.at(signS-.5,side*(r-3+12*k));
            return [v.x,y,v.y,new T.Color(lanterns[tile%5]),k?0:opacity];
          });
          mist.band(veil(.2,0),veil(low,.16),false);
          mist.band(veil(low,.16),veil(top+6,0),false);
          for(const y of [low,top])detail("trim",side*length*.28,-1.7,y,.7,.45,10,"#33434b");
          lights.push([signS,tile%5,side]);
          if(i%3===0){
            detail("trim",0,.45,8,.5,16,.5,"#5a6668");
            detail("trim",0,-1,16,.48,.5,3.8,"#3e5057");
            detail("solid",0,-3,15.6,1.7,.74,2.4,"#ffefcc");
            lights.push([s,4,side]);
          }
        }
        mesh(root,"shop-mist",mist.build(),materials.basic("#ffffff",{side:T.DoubleSide,
          vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
        mesh(root,"wet-pavement",walk.build(),materials.lit("#ffffff",null,
          {side:T.DoubleSide,vertexColors:true,shininess:76,specular:"#a9b5b8"}));
        // A lit glazed footbridge frames the long view through the crossing.
        for(const s of [cross+105,2420]){
          const p=surface.at(s);
          part("solid",p.x,39,p.y,11,11,86,"#1a2631",-p.ang);
          for(let j=-5;j<=5;j++){
            const t=surface.at(s-5.6,j*6.6);
            part("solid",t.x,39,t.y,.36,5,5.9,j%4?"#fbe5b5":"#546271",-p.ang);
          }
        }
        for(let s=0;s<g.len;s+=37)for(const side of [-1,1]){
          if(Math.abs(surface.gap(s,surface.tunnel.center))<292||Math.abs(surface.gap(s,cross))<43)continue;
          const p=surface.at(s,side*(r+32));
          house(p.x,p.y,p.ang,index++);
        }
      }else{
        const [x0,z0]=vines?[400,430]:england?[285,220]:[615,315];
        for(let j=0;j<5;j++)for(let k=0;k<8;k++){
          const i=j*8+k;
          house(x0+k*46+noise(i)*6,z0+j*45,.35*sin(i),i,vines&&lots.length===0);
        }
        for(let i=0;i<g.len/110;i++){
          const p=surface.at(i*110+12,(i%2?-1:1)*(r+46));
          if(!(vines&&p.x>535))house(p.x,p.y,p.ang,i);
        }
      }
      if(lots.length){
        const map=facadeAtlas();
        const facade=materials.lit("#ffffff",map,{side:T.DoubleSide,shininess:night?85:9,
          ...(night?{emissive:"#ffffff",emissiveMap:map,emissiveIntensity:.47,specular:"#6e8fa6"}:{})});
        facade.onBeforeCompile=shader=>{
          materials.daylight(shader);
          shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
            float recess=1.-smoothstep(.0,.13,vMapUv.y);
            outgoingLight*=1.-recess*${snow?".41":".24"};
            ${snow?`float snowLine=smoothstep(.979,.997,vMapUv.y+.012*sin(71.*vMapUv.x));
              outgoingLight=mix(outgoingLight,vec3(.69,.75,.9),snowLine);`:""}
            ${night?`vec3 glow=texture2D(map,vec2(vMapUv.x,.18)).rgb;
              float edgeAO=smoothstep(.0,.075,min(fract(vMapUv.x*8.),1.-fract(vMapUv.x*8.)));
              outgoingLight*=mix(.48,1.,edgeAO);
              outgoingLight+=glow*.15*(1.-smoothstep(.18,.47,vMapUv.y));
              float mist=smoothstep(18.,144.,length(vViewPosition))*(1.-smoothstep(4.,47.,vViewPosition.y*-1.));
              outgoingLight+=vec3(.11,.105,.10)*mist;`:""}
            #include <opaque_fragment>`);
        };
        if(!snow)A.Landscape43.finish(facade,night);
        mesh(root,"masonry-and-glass",architecture.build(),facade).castShadow=true;
        if(night)mesh(root,"lantern-row",signs.build(),materials.basic("#ffffff",{map,vertexColors:true,side:T.DoubleSide})).material.color.multiplyScalar(3.25);
      }
    }
    if(!night&&!city&&!italy)mesh(root,"layered-outcrops",rock.build(),materials.terrain(false,!desert)).castShadow=true;
    if(city)for(const b of surface.bridge?.specs||[])for(const side of [-1,1]){
      for(let d=-b.plateau;d<=b.plateau;d+=6){
        const p=surface.at(b.center+d,side*(r+.3));
        part("solid",p.x,b.height-.44,p.y,6.2,1.2,1.7,"#526072",-p.ang);
        part("trim",p.x,b.height+1.8,p.y,6.2,.39,.61,"#cad7db",-p.ang);
        part("trim",p.x,b.height+.8,p.y,.41,2,.61,"#96a5b4",-p.ang);
      }
    }
    if(snow)for(const b of surface.bridge.specs)for(const side of [-1,1]){
      for(let d=-b.plateau;d<=b.plateau;d+=4){
        const p=surface.at(b.center+d,side*(r+1));
        part("solid",p.x,b.height+11.96,p.y,4.2,.65,3.8,"#f7faff",-p.ang);
      }
    }
    let brushTrees;
    if(autumn||england||city||vines||italy){
      const end=italy?0:city?1480:g.len;
      for(let i=0;i<end/21;i++)for(const side of [-1,1]){
        const p=surface.at(i*21,side*(r+48+86*noise(i,side)));
        const f=field(p.x,p.y);
        if(reserve(p.x,p.y)||f.coast<14||f.gap<29||lots.some(l=>Math.hypot(l.x-p.x,l.z-p.y)<l.radius+12))continue;
        if(!autumn&&i%3!==0)continue;
        if(ford&&i%3===0){
          const q=surface.at(i*21+12,side*(r+68+69*noise(i,side+3))),bed=field(q.x,q.y);
          if(bed.coast>12&&bed.gap>33)grove("grove",q.x,bed.y,q.y,36+24*noise(i,8),39,palette[(i+2)%palette.length],i+4);
        }
        const h=(autumn?28:13)+noise(i,3)*(autumn?25:17);
        grove("grove",p.x,f.y,p.y,h,h*1.14,palette[i%palette.length],i);
        contact(p.x,p.y,h*.4,h*.3);
      }
      const card=new T.PlaneGeometry();owned.push(card);
      brushTrees=stream("thickets",card,counts.grove+counts.sprigs,A.Landscape43.branches(materials));
    }
    const slats=stream("joinery",box,counts.slats);
    let nearTrees,farTrees;
    if(snow){
      for(let i=0;i<g.len/15;i++)for(const side of [-1,1]){
        const p=surface.at(i*15,side*(r+52+106*noise(i,side+9)));
        const {y,gap}=field(p.x,p.y);
        if(gap<32||lots.some(l=>Math.hypot(l.x-p.x,l.z-p.y)<l.radius+14))continue;
        const h=39+44*noise(i,side);
        forest(p.x,y,p.y,h,h*.60,i,"forest");
        contact(p.x,p.y,h*.4,h*.38);
      }
      const close=A.Winter3D.branches(),flat=new T.PlaneGeometry();
      owned.push(close,flat);
      nearTrees=stream("spruce",close,counts.pine,needles);
      farTrees=stream("groves",flat,counts.farPine+counts.forest,needles);
      A.Winter3D.drift(paint);
    }
    const structure=stream("solid",box,counts.solid),trim=stream("trim",box,counts.trim);
    const caps=stream("cap",cap,counts.cap);
    const stems=stream("trunk",trunk,counts.trunk),farStems=stream("far-trunk",box,counts.trunk);
    const conifers=stream("fir",cone,counts.fir),crowns=stream("leaves",leaf,counts.leaves);
    const farCrowns=stream("distant-leaves",distantLeaf,counts.crown);
    let vinesNear,vinesFar;
    if(vineyard){
      const shape=A.France3D.foliage(),row=A.France3D.row();
      owned.push(shape,row);
      // Both levels use the same canopy shading and dark lower foliage.
      const vineLeaves=materials.lit("#ffffff",null,{vertexColors:true,specular:"#14170e"});
      vineLeaves.customProgramCacheKey=foliage.customProgramCacheKey;
      vineLeaves.onBeforeCompile=foliage.onBeforeCompile;
      vinesNear=stream("vines",shape,counts.vines,vineLeaves);
      vinesFar=stream("distant-vines",row,counts.vines,vineLeaves);
    }
    if(surface.snowDrive){
      // Use the physical profile and the road's course coordinates for ruts.
      const bed=batch(),white=new T.Color("#ffffff");
      for(const bank of surface.snowDrive.banks){
        let previous;
        for(let i=0;i<=22;i++){
          const s=bank[0]+(bank[2]+3)*(i/11-1),row=[];
          for(let j=0;j<=14;j++){
            const lane=bank[1]+bank[3]*1.05*(1-j/7),p=surface.at(s,lane);
            const h=surface.snowDrive.snowHeight(bank,s,lane);
            row.push([p.x,.052+h,p.y,white,1,s,lane]);
          }
          bed.band(previous,row,false);
          previous=row;
        }
      }
      const geo=bed.build(),pos=geo.attributes.position,uv=[];
      geo.setAttribute("course",geo.attributes.uv);
      for(let i=0;i<pos.count;i++)uv.push(pos.getX(i)/9,pos.getZ(i)/9);
      geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
      mesh(root,"snow-jumps",geo,track.group.getObjectByName("unchanged-road").material);
    }
    const air=A.WorldWeather?.create(surface,materials,track,root,clock,lights,lanterns);
    if(night)A.Tokyo3D.cut(surface,track);
    if(snow){
      const verge=track.group.getObjectByName("unchanged-offroad-corridor");
      verge.material=materials.lit("#82bad8",null,{shininess:112,specular:"#e6fcff"});
      const frost=verge.material.onBeforeCompile;
      verge.material.onBeforeCompile=shader=>{
        frost(shader);
        shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
          vec3 icePos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
          float streak=sin(icePos.x*1.6+icePos.z*2.7+sin(icePos.z*.4));
          float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          outgoingLight=mix(outgoingLight,vec3(.62,.85,1.),.09+.41*edge+.08*pow(abs(streak),12.));
          #include <opaque_fragment>`);
      };
      for(const b of surface.bridge.specs)forestShade.underpass(surface.at(b.under),r);
      forestShade.apply(verge.material);
      const road=track.group.getObjectByName("unchanged-road").material;
      forestShade.apply(road);
      if(surface.snowDrive){
        // Keep the shared rut uniforms and forest shadows. A cool compressed
        // apron gives way to fresh bright powder on the crown.
        const cap=road.clone();
        owned.push(cap);
        cap.customProgramCacheKey=()=>road.customProgramCacheKey()+"-jump";
        cap.onBeforeCompile=shader=>{
          road.onBeforeCompile(shader);
          shader.vertexShader="varying float bankHeight;\n"+shader.vertexShader.replace(
            "#include <begin_vertex>","$&\nbankHeight=position.y;");
          shader.fragmentShader="varying float bankHeight;\n"+shader.fragmentShader.replace(
            "#include <opaque_fragment>",`
              float toe=smoothstep(.07,.28,bankHeight)*(1.-smoothstep(.3,1.4,bankHeight));
              outgoingLight*=vec3(1.)-vec3(.38,.29,.17)*toe;
              outgoingLight+=vec3(.19,.18,.16)*smoothstep(.7,1.85,bankHeight);
              #include <opaque_fragment>`);
        };
        root.getObjectByName("snow-jumps").material=cap;
      }
    }
    // The rope, road and terrain span the board. Frustum checks on their
    // whole bounding boxes therefore reject almost nothing. Partition the
    // index lists once, keeping the original vertices, UVs and normals.
    // Keep silhouettes watertight at the LOD boundary. Each detailed face
    // shares its three original edges with the lower resolution tile.
    function relief(geometry,stone){
      const attrs=geometry.attributes,pos=attrs.position,n=pos.count;
      for(const [key,attr] of Object.entries(attrs)){
        const k=attr.itemSize,data=new Float32Array((n+n/3)*k);
        data.set(attr.array);
        for(let i=0;i<n;i+=3){
          const j=(n+i/3)*k;
          for(let d=0;d<k;d++){
            const offset=i*k+d;
            data[j+d]=(data[offset]+data[offset+k]+data[offset+2*k])/3;
          }
          if(key==="position"){
            const amount=noise(data[j],data[j+2]);
            if(stone){
              const flake=desert?1.21:1.55+.58*sin(data[j]*.56+data[j+2]*.32);
              for(let d=0;d<3;d++)data[j+d]+=(amount-.36)*flake*attrs.normal.array[i*3+d];
            }else{
              const f=field(data[j],data[j+2]);
              if(f.gap>10&&f.coast>4)data[j+1]+=(f.y+.018-data[j+1])*.7;
            }
          }
        }
        geometry.setAttribute(key,new T.Float32BufferAttribute(data,k));
      }
      // Smooth the joined terrain. Preserve some of the cut facets of stone.
      const normals=attrs.normal,shared=new Map();
      for(let i=0;i<n;i++){
        const key=pos.getX(i)+":"+pos.getY(i)+":"+pos.getZ(i);
        if(!shared.has(key))shared.set(key,new T.Vector3());
        shared.get(key).add(new T.Vector3().fromBufferAttribute(normals,i));
      }
      const normal=new T.Vector3();
      for(let i=0;i<n;i++){
        const sum=shared.get(pos.getX(i)+":"+pos.getY(i)+":"+pos.getZ(i));
        normal.fromBufferAttribute(normals,i).lerp(sum.normalize(),stone?.38:.93).normalize();
        normals.setXYZ(i,normal.x,normal.y,normal.z);
      }
    }
    const sections=[];
    function inValley(pos,i){
      return pos.getX(i)>855&&pos.getZ(i)<535&&pos.getY(i)<70;
    }
    function partition(mesh){
      const geometry=mesh.geometry,pos=geometry.attributes.position;
      const source=geometry.index?.array;
      const length=source?.length??pos.count;
      if(length<600)return;
      const refine=!source&&["layered-outcrops","blended-ground","granite-spine","cliff","sand-banks"].includes(mesh.name);
      if(refine)relief(geometry,mesh.name!=="blended-ground");
      const cells=new Map();
      for(let i=0;i<length;i+=3){
        const a=source?source[i]:i,b=source?source[i+1]:i+1,c=source?source[i+2]:i+2;
        const x=48*(Math.floor(pos.getX(a)/48)+.5);
        const z=48*(Math.floor(pos.getZ(a)/48)+.5);
        // Never clip a whole terrain cell by its centre. Triangles that
        // cross the crest or extend into the skyline stay in the normal set.
        const lower=vineyard&&inValley(pos,a)&&inValley(pos,b)&&inValley(pos,c);
        const key=x+":"+z+(lower?":lower":"");
        if(!cells.has(key))cells.set(key,{x,z,lower,radius:0,indices:[],active:false});
        const cell=cells.get(key);
        if(refine){
          const m=length+i/3;
          (cell.detail??=[]).push(a,b,m,b,c,m,c,a,m);
        }
        for(const v of [a,b,c]){
          cell.indices.push(v);
          cell.radius=Math.max(cell.radius,Math.hypot(pos.getX(v)-x,pos.getY(v)-13,pos.getZ(v)-z));
        }
      }
      if(!source)geometry.setIndex(Array.from({length:refine?length*3:length},(_,i)=>i%geometry.attributes.position.count));
      const groups=Array.from(cells.values());
      for(const cell of groups){
        cell.indices=new geometry.index.array.constructor(cell.indices);
        if(cell.detail)cell.detail=new geometry.index.array.constructor(cell.detail);
      }
      sections.push({geometry,groups,first:true});
    }
    const names=new Set(["shop-mist","wet-pavement","snow-jumps","drift-banks","unchanged-rope","unchanged-offroad-corridor","unchanged-road",
      "lower-road","city-cut","city-light","city-mist","existing-bridge-underside","blended-ground","shallow-water","hillsides",
      "layered-outcrops","lantern-row","masonry-and-glass","cellar-and-terraces","vineyard-and-road","wine-casks",
      "italy-land","italy-cliffs","riviera-facades","riviera-marina"]);
    for(const parent of [track.group,root]){
      for(const item of parent.children)if(item.isMesh&&names.has(item.name))partition(item);
    }
    track.group.traverse(item=>{
      if((city||desert)&&item.isMesh&&["granite-spine","cliff","sand-banks"].includes(item.name))partition(item);
    });
    function submitSections(visible,camera,quality,over){
      for(const section of sections){
        const {geometry,groups}=section;
        let dirty=section.first;
        for(const cell of groups){
          const show=visible(cell);
          const fine=show&&cell.detail&&!over&&quality!=="low"&&
            Math.hypot(cell.x-camera.position.x,cell.z-camera.position.z)<(quality==="high"?195:ford?98:125)+(cell.fine?24:0);
          if(show!==cell.active||fine!==cell.fine)dirty=true;
          cell.fine=fine;
          cell.active=show;
        }
        if(!dirty)continue;
        section.first=false;
        let offset=0;
        for(const cell of groups)if(cell.active){
          const indices=cell.fine?cell.detail:cell.indices;
          geometry.index.array.set(indices,offset);
          offset+=indices.length;
        }
        geometry.setDrawRange(0,offset);
        geometry.index.needsUpdate=true;
      }
    }
    const forward=new T.Vector3();
    let inland=false;
    function update(camera,snapshot,over,quality,time){
      clock.value=time;
      if(dome){dome.position.copy(camera.position);dome.visible=!over;}
      if(italy){
        // The double switchback and start grid look through solid ground
        // towards the bay. Reject their hidden water before the frustum test.
        const s=(snapshot.visual.s%g.len+g.len)%g.len;
        inland=over||s>2260||s<(surface.rivieraGP?405:55);
      }
      if(italy&&!over){
        scene.fog.near=155;
        scene.fog.far=quality==="low"?740:890;
      }
      if(vineyard&&!over){
        scene.fog.near=125;
        scene.fog.far=quality==="low"?680:760;
      }
      if(!over&&(night||snow)){
        scene.fog.near=night?27:68;scene.fog.far=night?278:385;
      }
      camera.getWorldDirection(forward);
      // Conservative horizontal view cone. The margin covers the vertical
      // projection offset, camera pitch and the full bounding sphere.
      const tanHalf=Math.tan(camera.fov*Math.PI/360)*camera.aspect;
      const margin=Math.hypot(1,tanHalf);
      // From the low southern straight the first ridge occludes the
      // cellar and the lower road beyond it. Release the entire pocket
      // before reaching the foot of the climb. Keep all foliage contours.
      const eye=camera.position;
      const behindCrest=vineyard&&eye.x>405&&eye.x<650&&eye.z>664&&eye.z<711&&eye.y<25;
      const visible=q=>{
        if(over||quality==="high")return true; // Include reflected views and static shadow casters.
        if(behindCrest&&q.lower)return false;
        const dx=q.x-camera.position.x,dz=q.z-camera.position.z;
        const depth=dx*forward.x+dz*forward.z+((q.y??13)-camera.position.y)*forward.y;
        const lateral=Math.abs(dx*forward.z-dz*forward.x);
        return depth>=-q.radius && lateral<=depth*tanHalf+q.radius*margin &&
          Math.hypot(dx,dz)<=Math.min(camera.far,scene.fog.far)+q.radius;
      };
      strength.value=snow?(quality==="low"?.44:.59):quality==="low"?.33:night?.57:.51;
      submitSections(visible,camera,quality,over);
      if(spray)spray.visible=visible({x:893,z:106,radius:45});
      for(const item of root.children){
        // A one-time directional shadow bake needs complete, stable geometry.
        // The racks are fully enclosed except at the two portals.
        if(vineyard && ["wine-casks","cellar-dust","cellar-lamps"].includes(item.name)){
          const f=surface.fork,s=f.station(snapshot.visual.s);
          item.visible=!over && s>=f.from-110 && s<=f.to+80;
        }
        if(item.isInstancedMesh||item.name==="layered-outcrops"||item.name==="masonry-and-glass")
          item.castShadow=quality==="high"&&item.name!==id+"-trim";
      }
      for(const q of zones.values()){
        if(!visible(q))continue;
        const dist=Math.hypot(q.x-camera.position.x,q.z-camera.position.z);
        q.near=!over&&dist<(italy?(quality==="low"?125:155):night?(quality==="low"?107:147):quality==="low"?175:vines?192:225)+(q.near?25:0);
        const detail=q.plot ? (quality==="low"?105:quality==="high"?190:130)
          : quality==="low"?67:quality==="high"?(ford?135:190):ford?79:105;
        q.fine=!over&&dist<detail+(q.fine?16:0);
        brushTrees?.include(q,"grove");
        if(q.near)brushTrees?.include(q,"sprigs");
        if(q.fine)slats?.include(q,"slats");
        if(vineyard)(q.fine?vinesNear:vinesFar).include(q,"vines");
        structure?.include(q,"solid");
        if(!snow||q.fine)(q.fine?stems:farStems)?.include(q,"trunk");
        conifers?.include(q,"fir");
        if(snow){
          (q.fine?nearTrees:farTrees)?.include(q,q.fine?"pine":"farPine");
          farTrees?.include(q,"forest");
        }
        (q.fine?crowns:farCrowns)?.include(q,q.fine?"leaves":"crown");
        if(q.near){trim?.include(q,"trim");caps?.include(q,"cap");}
      }
      for(const output of streams)output.flush();
      air?.update(snapshot,quality,over);
    }
    const reflect=reflection?(renderer,camera,quality,time,player,fleet)=>
      reflection.reflect(renderer,scene,camera,inland?"low":quality,time,channelMesh,player,fleet):null;
    return {update,reflect,dispose(){air?.dispose();owned.forEach(item=>item.dispose());}};
  }
  A.Worlds3D={create,supports:id=>Object.hasOwn(themes,id)};
})();
