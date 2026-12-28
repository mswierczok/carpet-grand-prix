(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  const noise=(i,j=0)=>{const a=Math.sin(i*37.19+j*91.43)*43758.54;return a-Math.floor(a);};
  const earth=["#776553","#9c866e","#b79872","#766e68","#c0aa8c"];
  const colors={canada:"#648254",england:"#75974b",sweden:"#78815d",france:"#a9aa65",japan:"#957984",russia:"#bb9266"};
  // Packed world-space geometry. The fourth vertex channel fades the skirts
  // into the model room's own material. All samples are construction-time.
  function batch(){
    const pos=[],rgb=[],uv=[];
    function tri(...vertices){
      for(const [x,y,z,c,a=1,u=x/14,v=(z+y)/14] of vertices){
        pos.push(x,y,z);rgb.push(c.r,c.g,c.b,a);uv.push(u,v);
      }
    }
    function band(lo,hi,loop=true){
      if(!lo)return;
      for(let i=0;i<lo.length-(loop?0:1);i++){
        const j=(i+1)%lo.length;
        tri(lo[i],hi[i],lo[j]);tri(lo[j],hi[i],hi[j]);
      }
    }
    function build(){
      const g=new T.BufferGeometry();
      for(const [key,data,n] of [["position",pos,3],["color",rgb,4],["uv",uv,2]])
        g.setAttribute(key,new T.Float32BufferAttribute(data,n));
      g.computeVertexNormals();
      return g;
    }
    return {tri,band,build};
  }
  function create(surface,materials,group,layout,bounds){
    const {id,outerRadius:r}=surface,owned=[],cells=[],sites=[],blocks=[];
    const rock=materials.terrain(false,id==="korea"),fringe=materials.terrain(true);
    function add(parent,name,g,m,shadow=true){
      const node=new T.Mesh(g,m);
      node.name=name;node.castShadow=shadow;node.receiveShadow=true;
      parent.add(node);owned.push(g);
      return node;
    }
    const box=new T.BoxGeometry(),stone=new T.SphereGeometry(.5,4,2);
    const brush=new T.CylinderGeometry(.035,.48,1,5,1,true);
    owned.push(box,stone,brush);
    // Only the two close mountain/desert sets switch away from the small
    // distant proxies. Smaller off-calendar dioramas keep their old meshes.
    let boulder,tuft;
    if(id==="bahrain"||id==="korea"){
      boulder=new T.SphereGeometry(.5,8,5);
      tuft=new T.CylinderGeometry(.065,.48,1,7,2,true);
      for(const shape of [boulder,tuft]){
        const v=shape.attributes.position;
        for(let i=0;i<v.count;i++){
          const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
          const f=1+.22*Math.sin(13*x+7*y+5*z)+.08*Math.sin(29*z);
          v.setXYZ(i,x*f+(shape===tuft?.22*y:.09*y),y*(.95+.09*f),z*f);
        }
        shape.computeVertexNormals();
      }
      owned.push(boulder,tuft);
    }
    const paint=materials.lit("#ffffff"),dummy=new T.Object3D();
    function instances(parent,name,geo,parts){
      if(!parts.length)return;
      if(parent.userData.pending){
        parent.userData.pending.push(()=>instances(parent,name,geo,parts));
        return;
      }
      const mesh=new T.InstancedMesh(geo,paint,parts.length);
      parts.forEach(([x,y,z,w,h,d,c,rot=0],i)=>{
        dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=rot;
        dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(c));
      });
      mesh.name=name;mesh.receiveShadow=true;
      if(boulder&&(geo===stone||geo===brush))mesh.userData.proxy=geo;
      mesh.computeBoundingSphere();parent.add(mesh);owned.push(mesh);
    }
    function cell(x,z){
      const main=new T.Group(),mid=new T.Group(),near=new T.Group();
      mid.userData.pending=[];near.userData.pending=[];
      main.add(mid,near);group.add(main);
      const entry={main,mid,near,x,z,level:0};
      cells.push(entry);return entry;
    }
    const clearance=(x,z)=>surface.project({x,y:z}).distance-r;
    function mound(b,x,z,rx,rz,h,tint,seed){
      const n=8;
      let prev;
      for(const t of (h<1?[0,1]:[0,.51,1])){
        const row=[];
        for(let i=0;i<n;i++){
          const a=2*Math.PI*i/n,k=t*(.8+.21*noise(i,seed));
          const u=x+rx*k*Math.cos(a),v=z+rz*k*Math.sin(a);
          const safe=t===1?0:Math.max(0,Math.min(1,(clearance(u,v)-4)/12));
          const y=.019+h*(1-t*t)*(.86+.18*noise(seed,i))*safe;
          row.push([u,y,v,new T.Color(tint).multiplyScalar(.82+.35*noise(i+9,seed)),t===1?0:safe]);
        }
        if(prev&&prev[0][0]===x){
          for(let j=0;j<n;j++)b.tri(prev[0],row[j],row[(j+1)%n]);
        }else b.band(prev,row);
        prev=row;
      }
    }
    // Real folded rock strata. Related columns share a tilted spine and
    // weathering direction. Shadowed seams alternate with pale ledges.
    function crag(b,x,z,rx,rz,h,seed){
      let last;
      const n=8;
      for(const [layer,t] of [0,.22,.48,.54,.82,1].entries()){
        const row=[],radius=[1,.89,.69,.8,.58,.38][layer];
        for(let i=0;i<n;i++){
          const a=i*2*Math.PI/n,k=radius*(.60+.25*noise(i,seed)+.15*noise(i+layer,seed));
          const px=x+rx*(Math.cos(a)*k+.17*t),pz=z+rz*(Math.sin(a)*k-.1*t);
          const y=t*h*(.8+.13*Math.cos(a+seed)+.12*noise(i+layer,seed));
          const c=new T.Color(earth[(seed+i%2)%earth.length]).lerp(new T.Color("#bab9b4"),t*.62);
          c.multiplyScalar([.36,.74,.54,.96,1,1.14][layer]*(.84+.3*noise(i+seed,layer)));
          row.push([px,y,pz,c]);
        }
        b.band(last,row);last=row;
      }
      for(let i=1;i<n-1;i++)b.tri(last[0],last[i+1],last[i]);
    }
    function ridge(){
      const south=bounds.minY+30;
      for(let sector=0;sector<2;sector++){
        const {main,mid,near}=cell(250+sector*432,south),b=batch(),outcrops=batch(),soil=batch(),stones=[],trees=[];
        for(let k=0;k<12;k++){
          const i=sector*12+k,x=52+i*36,z=south+8*Math.sin(i);
          const depth=Math.min(60,clearance(x,z)*.71);
          if(depth<22)continue;
          const h=65+68*Math.sin(i*.48)**2+noise(i)*40;
          crag(b,x,z,32,depth,h,i);
          mound(soil,x,z+depth*.45,54,depth,16,"#577052",i);
          // A second eroded saddle joins the freestanding granite peaks.
          mound(soil,x+15,z-8,43,depth*.8,h*.47,"#777c56",i+36);
          // Broken outcrops in front of the ridge cast across the seams.
          for(let j=0;j<3;j++){
            const px=x-15+14*j,pz=z+depth*(.65+.36*noise(i,j));
            const width=Math.min(19,clearance(px,pz)*.81);
            if(width>8)crag(outcrops,px,pz,width,width*.92,h*(.24+.32*noise(j,i)),i*3+j+7);
          }
          for(let j=0;j<7;j++){
            const px=x+noise(i,j)*38-19,pz=z+depth*(.51+noise(j,i));
            if(clearance(px,pz)<12)continue;
            const size=10+noise(i+1,j)*13;
            stones.push([px,5,pz,size,size*1.35,size,earth[j%5],i+j]);
            trees.push([px+3,10,pz+3,8,19+noise(i,j)*21,8,j%2?"#48684a":"#325d54"]);
          }
        }
        add(main,"granite-spine",b.build(),rock);add(main,"forest-skirt",soil.build(),fringe,false);
        add(near,"foothills",outcrops.build(),rock,false);
        instances(near,"talus",stone,stones);instances(mid,"cedars",brush,trees);
      }
    }
    function cut(){
      const sand=id==="bahrain",step=sand?5:10;
      const [start]=surface.terrain.rows[0],end=surface.terrain.rows.at(-1)[3];
      const b=batch(),soil=batch(),rocks=[],trees=[];
      const center=surface.at((start+end)/2);
      const {main,mid}=cell(center.x,center.y);
      for(const side of [-1,1]){
        let last;
        const steps=Math.ceil((end-start)/step);
        for(let i=0;i<=steps;i++){
          const s=start+(end-start)*i/steps,h=surface.bridge.heightAt(s),row=[];
          const n=noise(i,side);
          for(const [j,t] of [0,.34,.63,1].entries()){
            const d=(sand?3.9:1.04)*h*t*(.77+.22*noise(i,j));
            const p=surface.at(s,side*(r-.55+d));
            const y=h*(1-t)*(j===0?1:.86+.14*n);
            const c=new T.Color(sand?"#ebbe78":earth[(i%3+j)%5]).multiplyScalar((sand?1:.78)*(.72+.38*n)*(j===2?.75:1));
            row.push([p.x,y,p.y,c]);
          }
          b.band(last,row,false);last=row;
          if(i%2!==0)continue;
          const at=surface.at(s,side*(r+10+n*10));
          if(clearance(at.x,at.y)<7)continue;
          mound(soil,at.x,at.y,29,30,sand?2+6*n:4,sand?"#e9b86f":"#857462",i);
          if(sand&&i%6===0){
            const rim=surface.at(s,side*(r+43+12*n));
            const width=Math.min(48,clearance(rim.x,rim.y)-3);
            if(width>17){
              mound(soil,rim.x,rim.y,width,width*.82,7+7*n,i%4?"#f3c885":"#dfa765",i+72);
              if(i%4===0)rocks.push([rim.x,6,rim.y,18,16+7*n,14,"#ac8057",i]);
              for(let j=0;j<4;j++)trees.push([rim.x+width*.62,3,rim.y+j,4,6+6*n,4,"#9f823b",j]);
            }
          }
          if(!sand&&h>8&&i%4===0){
            const toe=surface.at(s,side*(r+Math.min(h*.78,15)));
            const width=Math.min(11,clearance(toe.x,toe.y)*.86);
            if(width>4)crag(b,toe.x,toe.y,width,width,h*(.46+.33*n),i);
          }
          if(!sand||i%4===0){
            const size=sand?6+7*n:6+9*n;
            rocks.push([at.x,size*.33,at.y,size*1.2,size,size,earth[i%5],i]);
          }
          for(let j=0;j<2;j++)trees.push([at.x+2*j,2.1,at.y+j,3,4+4*n,3,sand?"#a89147":"#5f733c",j]);
        }
      }
      add(main,sand?"sand-banks":"cliff",b.build(),rock,false);
      add(main,"wind-blended-shoulder",soil.build(),fringe,false);
      instances(mid,"scree",stone,rocks);instances(mid,"scrub",brush,trees);
    }
    function downtown(){
      // One local atlas: glazed curtain wall, champagne fins, ribbon windows,
      // and the midnight-blue mullions of the beacon.
      const canvas=document.createElement("canvas");
      canvas.width=512;canvas.height=512;
      const ctx=canvas.getContext("2d");
      for(let f=0;f<4;f++){
        ctx.fillStyle=["#477391","#a89580","#536780","#305782"][f];
        ctx.fillRect(f*128,0,128,512);
        for(let j=0;j<32;j++)for(let i=0;i<8;i++){
          const tint=noise(i+f*10,j);
          ctx.fillStyle=tint>.93?"#ffdb93":tint>.8?"#8fc6d7":["#305776","#4d5a69","#32445f","#234366"][f];
          const x=f*128+i*16,y=j*16;
          ctx.fillRect(x+1,y+1,f===1?11:15,f===2?9:13);
          ctx.fillStyle="rgba(13,25,48,.42)";
          ctx.fillRect(x+1,y+1,14,3);
          ctx.fillStyle=f===2?"#bba380":"#a5cfdb";
          ctx.fillRect(x+5+(f%2)*4,y+2,1,13);
          ctx.fillStyle=j%6===0?"#ffe0ab":"#b9dbe6";
          ctx.fillRect(x,y,16,j%6===0?2:1);
          if(f!==2)ctx.fillRect(x,y,f===1?3:1,16);
        }
      }
      const atlas=materials.canvasTexture(canvas);
      atlas.wrapT=T.RepeatWrapping;
      const glass=materials.lacquer("#ffffff",atlas,{vertexColors:true,side:T.DoubleSide});
      const zones=new Map(), reserved=[...layout.objects,...layout.passages];
      function tower(x,z,i,w,d,h,beacon){
        const key=Math.floor(x/190)+":"+Math.floor(z/180);
        if(!zones.has(key))zones.set(key,{...cell(x,z),walls:batch(),trim:[],street:[],trees:[],ground:batch(),lots:[]});
        const zone=zones.get(key),{walls,street,trim,ground,trees,lots}=zone;
        const family=beacon?3:i%3;
        const shape=family===0||beacon?10:4;
        const body=new T.Color(["#b1d6ef","#e9dcc6","#b7cfda","#b7e5ff"][family]);
        const color=new T.Color("#90abb8");
        // Preserve the silhouette at all distances. Small fittings are separate.
        const ring=(y,scale)=>Array.from({length:shape+1},(_,j)=>{
          const a=j*2*Math.PI/shape+Math.PI/4;
          const k=scale*(shape===4?.7071:.5);
          return [x+w*k*Math.cos(a),y,z+d*k*Math.sin(a),body.clone().multiplyScalar(.61+.55*y/h),1,
            (family+.012+.976*(j%2))*.25,y/105];
        });
        let lower=ring(0,1);
        for(const [t,k] of (beacon?[[.68,.78],[.92,.46],[1,.14]]:family===1?[[.8,1],[.81,.74],[1,.74]]:[[1,1]])){
          const upper=ring(h*t,k);walls.band(lower,upper,false);lower=upper;
        }
        for(let j=0;j<shape;j++)walls.tri([x,h,z,color],lower[j+1],lower[j]);
        const ivory="#e3e3da",silver="#8ba9ba";
        trim.push([x,1,z,w+5,2,d+5,silver],[x,h+1,z,w*.45,3,d*.4,ivory]);
        if(family===2)for(const side of [-1,1])
          street.push([x+w*.43*side,h*.5,z+d*.5,.64,h,1.3,ivory]);
        if(beacon)trim.push([x,h+9,z,1.3,25,1.3,"#ffd48b"]);
        for(const sign of [-1,1]){
          trim.push([x,7,z+sign*d*.5,w+1,1.4,2,ivory]);
          street.push([x,5,z+sign*(d*.5+.4),w*.63,2.4,.8,i%2?"#f59948":"#5be7f9"]);
        }
        street.push([x-w*.5,5,z-d*.5,.48,10,.48,"#45505b"],
          [x-w*.5,10,z-d*.5,2.4,1.1,1.4,"#ffe7ab"]);
        trees.push([x+w*.48,4,z+d*.52,6,9,6,"#528662"]);
        mound(ground,x,z,w*1.35,d*1.45,.29,"#6e8596",i);
        // Link neighbouring podiums within a single validated block.
        const adjacent=lots.find(p=>p.z===z&&x-p.x===40);
        if(adjacent&&clearance(x-20,z)>12){
          trim.push([x-20,.15,z,40,.34,9,"#627281"]);
          if(i%4===0){
            trim.push([x-20,21,z,40,4,5,"#7ab6c9"],[x-20,24,z,40,1,6,ivory]);
            for(let j=0;j<5;j++)street.push([x-28+j*4,21,z,.39,5,5.25,silver]);
          }
        }
        // Terraces, projecting balcony slabs and planted courtyards between towers.
        if(family===1)for(let y=14;y<h*.8;y+=11)
          street.push([x,y,z+d*.5,w*.8,.85,3.1,ivory],[x,y+1.8,z+d*.5+1,w*.8,1.4,.4,silver]);
        if(i%3===0&&clearance(x-w*.5,z+d*.55)>7){
          trim.push([x-w*.5,.53,z+d*.55,11,.88,7,"#76a660"]);
          for(let j=0;j<3;j++)trees.push([x-w*.5-3+j*3,3,z+d*.55,4,8+j,5,"#5a924c"]);
        }
        lots.push({x,z});
        sites.push({at:{x,y:z,ang:0},w:w+6,d:d+6});
        blocks.push({x,z,h,r:Math.min(w,d)*.32});
      }
      const candidates=[],shops=[];
      for(let z=296;z<bounds.maxY-20;z+=40)
        for(let x=352;x<bounds.maxX-20;x+=40){
          if(x<500&&z<440||x>850&&z<360||z>805&&x<470)continue;
          const i=candidates.length+Math.round(noise(x,z)*69);
          const w=20+i%12,d=20+(i*7)%12;
          const room=clearance(x,z);
          const free=radius=>reserved.every(s=>Math.hypot(s.at.x-x,s.at.y-z)>=Math.hypot(s.w,s.d)/2+radius);
          if(room>=Math.hypot(w+6,d+6)/2+4&&free(24))candidates.push({x,z,i,w,d});
          else if(z>380&&room>=19&&free(15))shops.push({x,z,i,w:13,d:14});
        }
      const landmark=candidates.reduce((a,b)=>Math.hypot(a.x-753,a.z-412)<Math.hypot(b.x-753,b.z-412)?a:b);
      for(const lot of [...candidates,...shops]){
        const {x,z,i,w,d}=lot;
        const beacon=lot===landmark;
        const h=beacon?201:w<20?16+noise(x,z)*32:25+noise(x,z)*95+(z<460?18:0);
        tower(x,z,i,w,d,h,beacon);
      }
      for(const zone of zones.values()){
        add(zone.main,"downtown",zone.walls.build(),glass);
        add(zone.main,"pavements",zone.ground.build(),fringe,false);
        instances(zone.mid,"podiums",box,zone.trim);
        instances(zone.near,"street-lights",box,zone.street);
        instances(zone.near,"planters",brush,zone.trees);
      }
    }
    function surroundings(){
      const soil=batch(),boulders=[],trees=[];
      const around=group.getObjectByName("country-details")?.userData.sites||[];
      const patches=[...around.map(s=>s.at),...layout.objects.map(s=>s.at)];
      for(const [i,p] of patches.entries()){
        const x=p.x,z=p.y,span=Math.min(60,clearance(x,z)-2);
        if(span<11)continue;
        mound(soil,x,z,span,span*.88,.34,colors[id],i);
        if(id==="russia")continue;
        const dx=span*.59;
        mound(soil,x+dx,z,span*.4,span*.36,span*.15,colors[id],i+10);
        for(let j=0;j<3;j++){
          const h=6+noise(j,i)*9;
          boulders.push([x+dx,2,z+j*2,7,h*.46,5,earth[(j+i)%5],i]);
          trees.push([x+dx+j*2,h*.5,z-j*2,6,h,6,j%2?"#5b8147":"#3f674b",i]);
        }
      }
      if(patches.length){
        add(group,"meadow",soil.build(),fringe,false);
        instances(group,"outcrops",stone,boulders);
        instances(group,"grove",brush,trees);
      }
    }
    if(surface.terrain&&!surface.landscape){
      cut();
      if(id==="korea"){ridge();downtown();}
    }else if(colors[id])surroundings();
    let quality="auto",culled=0;
    // A conservative proxy inside the lower, solid storeys. Only suppress a
    // batch if rays to its entire bounding sphere cross the inscribed box.
    function hidden(p,sphere){
      const {center:q,radius:r}=sphere;
      const dx=q.x-p.x,dz=q.z-p.z,len=Math.hypot(dx,dz);
      if(len<r+10)return false;
      for(const b of blocks){
        const t=((b.x-p.x)*dx+(b.z-p.z)*dz)/(len*len);
        if(t<=0||t>=1-r/len)continue;
        const y=p.y+t*(q.y-p.y),margin=t*r;
        if(y>margin&&y+margin<b.h*.64&&Math.hypot(p.x+t*dx-b.x,p.z+t*dz-b.z)+margin<b.r)return true;
      }
      return false;
    }
    function activate(group,active,p,close){
      group.visible=active;
      if(!active)return;
      const queue=group.userData.pending;
      if(queue){
        delete group.userData.pending;
        queue.forEach(load=>load());
      }
      for(const mesh of group.children){
        const proxy=mesh.userData.proxy;
        if(proxy)mesh.geometry=close&&quality!=="low"?(proxy===stone?boulder:tuft):proxy;
        mesh.visible=!mesh.isInstancedMesh||!hidden(p,mesh.boundingSphere);
        if(!mesh.visible)culled++;
      }
    }
    function update(camera,overview){
      const p=camera.position;culled=0;
      for(const c of cells){
        const dx=c.x-p.x,dz=c.z-p.z,dist=Math.hypot(dx,dz);
        const scale=quality==="low"?.65:quality==="high"?1.24:1;
        const near=dist<(c.level===2?265:240)*scale;
        const mid=dist<(c.level?475:440)*scale;
        c.level=overview?0:near?2:mid?1:0;
        activate(c.mid,c.level>0,p,near);
        activate(c.near,c.level===2,p,near);
      }
    }
    return {sites,update,setQuality(value){quality=value;},
      stats(){return {chunks:cells.length,loaded:cells.filter(c=>!c.mid.userData.pending).length,culled,lod:[0,1,2].map(n=>cells.filter(c=>c.level===n).length),towers:blocks.length};},
      dispose(){owned.forEach(item=>item.dispose());}};
  }
  A.Diorama3D={create,batch,noise};
})();
