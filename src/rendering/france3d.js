// France V3. Road stations and grades come from the same fork as the cars.
// All positions below are in board units. No second scene or lighting pass.
(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  const {noise,batch}=A.Diorama3D;
  const {sin,cos,PI}=Math;
  const color=(c,k=1)=>new T.Color(c).multiplyScalar(k);
  const clamp=x=>Math.max(0,Math.min(1,x));

  // Broken joints, pale upper lips and dark mortar in one repeating albedo
  // tile. The terrain material supplies the project's roughness, AO and normals.
  function limestone(materials){
    const canvas=document.createElement("canvas");
    canvas.width=canvas.height=512;
    const c=canvas.getContext("2d");
    c.fillStyle="#68584a";c.fillRect(0,0,512,512);
    for(let i=0;i<16;i++){
      const n=6+i%3,w=512/n;
      for(let j=-1;j<n;j++){
        const seed=i*11+(j+n)%n,x=(j+noise(i))*w,y=i*32;
        c.fillStyle="#ffe9c2";c.beginPath();c.roundRect(x+1,y+1,w-2,30,4);c.fill();
        c.fillStyle=["#cfbca3","#ead5b4","#dfcdb1","#b5a494","#ebdbc5"][Math.floor(noise(seed)*5)];
        c.beginPath();c.roundRect(x+1,y+2,w-2,29,3);c.fill();
      }
    }
    for(let i=0;i<17000;i++){
      c.fillStyle=i%2?"#4d392221":"#fffae92b";
      c.fillRect(noise(i,1)*512,noise(i,2)*512,1+noise(i,3)*5,1.8);
    }
    const m=materials.terrain();
    m.map=materials.canvasTexture(canvas);
    m.map.wrapS=m.map.wrapT=T.RepeatWrapping;
    return m;
  }

  // Reserve the wine estate, start stands and the complete cellar cutting
  // before the generic village, rock and hedgerow placement passes run.
  function clearance(surface){
    // Ground construction samples many points far from either ribbon.
    // Measure against the dense course vertices, keeping a three-unit
    // planting margin (half of the maximum six-unit control interval).
    const {fork:f,g,outerRadius:r}=surface;
    const branch=[];
    for(let s=f.from;s<f.to;s+=5)branch.push(f.at(s));
    branch.push(f.at(f.to));
    function distance(x,z,points){
      let best=Infinity;
      for(let i=0;i<points.length;i++){
        const dx=x-points[i].x,dz=z-points[i].y,d=dx*dx+dz*dz;
        if(d<best)best=d;
      }
      return Math.sqrt(best);
    }
    return (x,z)=>Math.min(distance(x,z,g.pts)-r,distance(x,z,branch)-f.half)-3;
  }
  function reserved(x,z){
    return x>768 || x>605&&z<579 || x>485&&z>=565&&z<780;
  }
  function create(surface,materials,{root,part,mesh,contact,field,clock,grove,tree}){
    const {fork:f,outerRadius:r}=surface;
    const stone=batch(),earth=batch(),wood=batch(),lamps=batch(),dust=batch(),sign=batch();
    const stoneWhite="#fff5df",brick="#a74124",oak="#693f25",iron="#352a25";
    const arch=15.3,spring=15.2,rise=11.6;
    const bays=Math.max(2,Math.round((f.leave-f.enter)/28));
    const step=(f.leave-f.enter)/bays;
    const point=(s,lane,h,c,u=s/28,v=h/28)=>{
      const p=f.at(s,lane);
      return [p.x,f.height(s)+h,p.y,c,1,u,v];
    };
    function block(s,lane,h,w,d,b,c,type="solid"){
      const p=f.at(s,lane);
      part(type,p.x,f.height(s)+h,p.y,w,b,d,c,-p.ang);
    }
    // Warm pools are baked into the tunnel's vertices. Side illumination
    // increases towards each sconce, fading into the skylight at the mouths.
    function light(s,lane,y,paint){
      const inCellar=clamp(Math.min(s-f.enter,f.leave-s)/19);
      const phase=2*PI*(s-f.enter)/step;
      const d=(Math.abs(lane)-14)**2+(y-11)**2+38*(1-cos(phase));
      const lit=color(paint).multiply(new T.Color(.36,.25,.19))
        .add(new T.Color(1,.46,.115).multiplyScalar(15/(d+13)));
      return color(paint).lerp(lit,inCellar);
    }
    const strips=Math.ceil((f.to-f.from)/2.5);
    let lastRoad,lastVault;
    for(let i=0;i<=strips;i++){
      const s=f.from+(f.to-f.from)*i/strips,w=f.halfAt(s);
      // The central strip overlays the branch at the two shared seams.
      // Shoulders outside the driveable width carry the barrel racks.
      const inside=s>=f.enter&&s<=f.leave;
      const row=[-w-7,-w,-w+.55,-w+1,-w+1.25,-w*.53,0,w*.53,w-1.25,w-1,w-.55,w,w+7].map(x=>{
        const inset=w-Math.abs(x);
        const c=inset<0?"#664939":inset>=.55&&inset<=1?"#ffdfa0":"#68666a";
        return point(s,inside?x:Math.min(w,Math.max(-w,x)),.115,light(s,x,0,c),s/13,x/13);
      });
      earth.band(lastRoad,row,false);lastRoad=row;
      for(const side of [-1,1]){
        const end=s+(f.to-f.from)/strips;
        if(i===strips)continue;
        const wall=t=>{
          const lane=f.halfAt(t)*side;
          return [point(t,lane,-f.height(t)-.1,color("#62462f")),point(t,lane,.11,color(stoneWhite))];
        };
        stone.band(wall(s),wall(end),false);
        if(inside)continue;
        // A low parapet follows the true limiting line. Leave the merge
        // noses open until the two carriageways have physically separated.
        if(side<0&&surface.project(f.at(s,-w)).distance<r+2)continue;
        block(s,side*(w+.87),1,3.2,1.7,2.1,"#b59470");
        block(s,side*(w+.87),2.2,3.1,1.9,.45,stoneWhite,"trim");
      }
    }

    // Extrude the stone barrel vault along the actual bend. The outer
    // shell is closed down to the board and doubles as the top terrace.
    const rib=(s,k,out=0)=>{
      const a=PI*k/20;
      const lane=(arch+out)*cos(a),y=spring+(rise+out)*sin(a);
      return point(s,lane,y,light(s,lane,y,"#e7c7a6"),s/29,(15+k*2.15)/29);
    };
    for(let i=0;i<=bays*8;i++){
      const s=f.enter+i*step/8;
      const wall=(side,h,c)=>point(s,side*20,h,light(s,side*20,h,c),s/29,h/29);
      const outline=[wall(1,-.3,"#514439"),wall(1,7,"#efd1a5"),wall(1,spring,"#ead1a8"),
        ...Array.from({length:21},(_,j)=>rib(s,j)),
        wall(-1,spring,"#ead1a8"),wall(-1,7,"#efd1a5"),wall(-1,-.3,"#514439")];
      stone.band(lastVault,outline,false);
      lastVault=outline;
      if(!i)continue;
      const shell=t=>[-1,1].flatMap(side=>{
        const row=[-f.height(t)-1,28.5].map(h=>point(t,side*21,h,color(h<0?"#655037":stoneWhite)));
        return side===1?row.reverse():row;
      });
      stone.band(shell(s-step/8),shell(s),false);
    }

    // Staved casks with a bulging silhouette, iron hoops, recessed oak
    // heads and bungs. The axis is transverse to the racing line.
    function barrel(s,side,y){
      const n=12,mid=f.at(s,side*15.25),height=f.height(s)+y;
      const vertex=(x,h,d,c)=>[mid.x+x*cos(mid.ang)-side*d*sin(mid.ang),height+h,
        mid.y+x*sin(mid.ang)+side*d*cos(mid.ang),c,1,x/8,h/8];
      const ring=(d,r,j,c)=>vertex(r*cos(j*2*PI/n),r*sin(j*2*PI/n),d,c);
      const profile=[[0,2.83],[.3,2.92],[.6,2.94],[2.5,3.27],[2.9,3.27],[5.3,2.85]];
      for(let k=0;k<n;k++){
        const stave=color("#bd743c",.62+.49*noise(k,s));
        const face=color("#cb8748",.73+.24*noise(k,s));
        wood.tri(vertex(0,0,0,face),ring(0,2.82,k,face),ring(0,2.82,k+1,face));
        for(let i=1;i<profile.length;i++){
          const c=i%2?stave:color(iron);
          const edge=([d,r])=>[ring(d,r,k,c),ring(d,r,k+1,c)];
          wood.band(edge(profile[i-1]),edge(profile[i]),false);
        }
      }
      block(s,side*15.1,y-.7,.45,.27,.39,iron,"slats");
      for(const yy of [-1.25,1.25])block(s,side*15.19,y+yy,4.96,.14,.08,oak,"slats");
    }
    for(let i=0;i<=bays;i++){
      const s=f.enter+i*step;
      for(const side of [-1,1]){
        block(s,side*16.1,7.6,2.4,3.1,15.2,oak);
        block(s,side*16.1,1.2,3.4,3.4,2.4,"#65513f");
        block(s,side*16.1,14.4,3.5,3.7,1.6,"#a16a38");
        block(s,side*14.35,11.3,.96,1.32,2.8,iron);
        const lamp=(h,d)=>[-.65,.65].map(x=>point(s+x,side*d,h,color("#ffde8a",2)));
        lamps.band(lamp(10.47,13.63),lamp(12.12,13.63),false);
        for(let j=0;j<20;j++){
          const a=noise(i,j)*PI*2,d=1+noise(j,i)*5;
          const lane=side*(11+d*cos(a)),y=10+sin(a)*d;
          const v=(x,h)=>point(s+noise(i+j)*5,lane+x,y+h,color("#ffdd93"),0,0);
          dust.tri(v(-.067,0),v(.067,0),v(0,.15));
        }
        if(i===bays)continue;
        for(const y of [.6,7.34])block(s+step*.5,side*17,y,step*.79,4,.72,oak);
        for(const t of [.34,.66])for(const y of [4.1,10.82])barrel(s+step*t,side,y);
      }
      // Individual voussoirs, including a slightly deeper keystone.
      for(let j=0;j<20;j++){
        const depth=j===9||j===10?-1.5:-.91;
        const edge=(t,d)=>[j+.03,j+.97].map(k=>{
          const p=rib(t,k,d);
          p[3]=color(stoneWhite,(i===0||i===bays?1:.56)*(.69+noise(j,i)*.32));
          return p;
        });
        const outside=i===0||i===bays?1.83:0;
        wood.band(edge(s-1,depth),edge(s+1,depth),false);
        for(const t of [s-1,s+1])wood.band(edge(t,depth),edge(t,outside),false);
      }
    }

    // Two recessed portals, roof tiles, cornices and a painted winery sign.
    const label=document.createElement("canvas");
    label.width=1024;label.height=160;
    const ctx=label.getContext("2d");
    ctx.fillStyle="#501d2b";ctx.fillRect(0,0,1024,160);
    ctx.strokeStyle=ctx.fillStyle="#ffdda1";ctx.lineWidth=5;ctx.strokeRect(10,10,1004,140);
    ctx.font="bold 103px Georgia, serif";ctx.textAlign="center";
    ctx.fillText("CAVES DU COTEAU",512,116,949);
    for(const dir of [1,-1]){
      const s=dir===1?f.enter:f.leave;
      for(const side of [-1,1]){
        // Recess the jamb behind the doors to clear the first barrel rack.
        block(s+dir*1.6,side*20.8,15.2,3.2,10.6,35,stoneWhite);
        block(s+dir*7.6,side*23.6,15.2,9,5,35,stoneWhite);
        block(s,side*20.8,7.3,2.7,10.2,14.6,"#8b4e2c");
        for(let j=0;j<7;j++)block(s-dir*1.35,side*(16.4+j*1.44),7.3,.24,1.31,14.45,
          j%2?"#aa663b":"#824526","trim");
        for(const y of [2.4,11.9,14.8])block(s-dir*1.55,side*20.8,y,.4,10.5,.65,iron);
        block(s-dir*1.45,side*25.8,15.8,2,2.8,34,stoneWhite);
        for(let j=0;j<13;j++)
          block(s-dir*2,side*25.8,1.15+j*2.52,1.3,3.2,2.36,j%3?"#d8b992":"#e7d5b8","trim");
        block(s+dir*6,side*19,34.3,16,16,3,brick);
        block(s+dir*6,side*19,36.3,12,12,2,"#b85029");
      }
      const top=k=>point(s,arch*cos(k*PI/20),33,color(stoneWhite),k*.08,33/28);
      for(let j=0;j<20;j++){
        const span=k=>{
          const p=rib(s,k);
          p[3]=color(stoneWhite);p[5]=k*.08;p[6]=(p[1]-f.height(s))/28;
          return [p,top(k)];
        };
        stone.band(span(j),span(j+1),false);
      }
      block(s+dir*5.7,0,31.1,13,35,5,"#dbbd8d");
      block(s+dir*5.7,0,33.6,15,37,1.1,stoneWhite);
      block(s+dir*5.7,0,34.8,15,36,1.7,brick);
      const text=(h,v)=>[-1,1].map(side=>point(s-dir*1.8,dir*side*15.3,h,color("#ffffff"),(1+side)/2,v));
      sign.band(text(28.6,0),text(33.4,1),false);
    }

    // Each shelf shares the foliage LOD with its trellis posts.
    function vine(p,q,index,side){
      const x=(p[0]+q[0])/2,y=(p[1]+q[1])/2,z=(p[2]+q[2])/2;
      const dx=q[0]-p[0],dz=q[2]-p[2],dy=q[1]-p[1],d=Math.hypot(dx,dz);
      if(d<1.6)return;
      const rot=-Math.atan2(dz,dx),slope=Math.atan2(dy,d);
      const size=5.1+noise(x,z)*1.3,length=Math.hypot(d,dy)*1.09;
      const green=["#87a533","#648329","#a1af35","#567621","#829326"][index%5];
      part("vines",x,y+size*.54,z,length,size,5.3,color(green,.8+.32*noise(x,z)),rot,slope);
      // Stakes and fruit face the aisle, including around the tight return.
      const ax=x-side*2.35*sin(rot),az=z-side*2.35*cos(rot);
      part("slats",ax,y+3,az,.53,7.3,.52,oak,rot,0,x,z);
      if(index%2===0)part("slats",ax+1.6*cos(rot),y+2.6,az-1.6*sin(rot),
        1,1.52,1.12,"#4d2849",rot,.28,x,z);
      contact(x,z,length*.72,3.5,-rot);
    }
    // Main route foundations stop precisely at its changing right edge.
    // The branch has its own stonework, including the thin splitter noses.
    const heights=surface.bridge.heightAt;
    for(const [from,,,to] of surface.terrain.rows)for(const side of [-1,1]){
      let previous;
      const count=Math.ceil((to-from)/4);
      for(let i=0;i<=count;i++){
        const s=from+(to-from)*i/count,h=heights(s);
        const limit=side===1&&s>=f.from&&s<=f.to?f.limitAt(s):r;
        const p=surface.at(s,side*(limit-.28));
        const q=surface.at(s,side*(limit+(side===1?0:h*.54)));
        const line=[[p.x,h,p.y,color("#dfc69e"),1,s/28,h/28],[q.x,-.3,q.y,color("#746754"),1,s/28,0]];
        stone.band(previous,line,false);previous=line;
      }
    }
    // The two crest guides follow the back of each vineyard parcel. Straight
    // offsets of the driving line would fold over on the inside of a bend.
    // Survey stations, crest x/z and height above the road, in board units.
    const west=[
      [118,767,552,32],[215,806,549,56],[340,842,529,72],[425,838,482,78],
      [560,769,431,68],[680,672,314,93],[790,758,194,81],[911,825,163,74],
      [979,827,155,72],[1025,820,151,68],[1150,770,147,61],
      [1310,708,151,73],[1390,687,173,56],[1460,681,213,21]
    ];
    const east=[
      [118,769,871,38],[230,960,891,81],[345,1139,788,104],[415,1210,680,101],
      [535,1310,520,127],[656,1350,327,145],[812,1238,206,117],[910,1216,117,86],
      [980,1173,-61,89],[1060,995,-141,88],[1245,732,-136,75],
      [1350,590,-134,72],[1410,517,-94,56],[1460,499,-56,18]
    ];
    const mix=(a,b,t)=>a+(b-a)*t;
    const ease=k=>.5-.5*cos(PI*clamp(k));
    // Keep the terrace edges, vine axes and shading on one continuous loft.
    // A convex profile makes room for a narrow verge next to the kerb.
    function parcel(guide,side){
      const rows=9, count=112, anchors=[];
      const cypresses=side>0?[14,15,37,57,58,76,92,93]:[22,42,43,61,83,98,99];
      let previous;
      for(let j=0;j<=count;j++){
        const s=mix(guide[0][0],guide.at(-1)[0],j/count);
        const k=guide.findIndex(p=>p[0]>=s);
        const a=guide[Math.max(0,k-1)],b=guide[k],t=k?(s-a[0])/(b[0]-a[0]):0;
        const x=mix(a[1],b[1],t),z=mix(a[2],b[2],t);
        const branch=side>0&&s>=f.from&&s<=f.to;
        const depth=branch?Math.min(s-f.enter,f.leave-s):0;
        const cover=branch?ease(depth/55):0;
        const edge=branch?f.at(s,15.6+ease((depth+24)/24)*5.4):surface.at(s,side*(r+.18));
        const footing=heights(s)+cover*29;
        const width=Math.hypot(x-edge.x,z-edge.y);
        const extent=ease(j/10)*ease((count-j)/10);
        const rise=(mix(a[3],b[3],t)+6*sin(s*.035+side)-cover*29)*extent;
        const line=[],plants=[];
        function point(u,y,c){
          const d=u*(.56+.44*u)+.011*sin(s*.042+side)*sin(PI*u);
          return [mix(edge.x,x,d),y,mix(edge.y,z,d),color(c),1,s/19,u*width/19];
        }
        // Pin the seams to the actual shoulder. Small risers at the foot
        // give way to a succession of broad planted shelves and grass banks.
        let base=footing-.4;
        for(let i=0;i<rows;i++){
          const u=i/rows,v=(i+1)/rows;
          const h=footing+rise*(.5-.5*cos(PI*v))+extent*(1.15*sin(8*v+s*.034)+.42*noise(i,j));
          const dark=point(u,base,"#594c29");
          const lip=point(u+(i<2?.21:.58)/rows,mix(base,h,.86),
            i<2?"#dfbf93":"#abb94d");
          const top=point(v,h,"#856831");
          line.push({dark,lip,top});
          const plant=point(u+.72/rows,mix(lip[1],h,.48),"#7e882f");
          plants.push(plant);
          // At the crest the rows are broader curves and can share longer
          // segments. Only the terrain needs a sample at every station.
          if(i<4||j%2===0){
            if(anchors[i]&&j>i*.6&&j<count-i*.6)vine(anchors[i],plant,i,side);
            anchors[i]=plant;
          }
          if(previous){
            const last=previous.line[i];
            (i<2?stone:earth).band([last.dark,last.lip],[dark,lip],false);
            earth.band([last.lip,last.top],[lip,top],false);
          }
          base=h;
        }
        const crest=line.at(-1).top;
        const bank=[crest,point(1.2,base*.69,"#84813c"),point(1.48,-1,"#827132")];
        if(previous)earth.band(previous.bank,bank,false);
        // Small groups break up the skyline. Leave the first three rows
        // unobstructed so the apex and the portal remain visible.
        if(cypresses.includes(j)||j%9===6){
          const p=plants[cypresses.includes(j)?3:7];
          tree(p[0],p[1]-2,p[2],j*3,18+noise(j,side)*15);
        }
        previous={line,bank};
      }
    }
    parcel(west,-1);
    parcel(east,1);

    // At the portals, offset curves would all converge at one point. Cut
    // planting contours across the mound instead. The elevation relative
    // to the grade stays constant along each row, even as the plot narrows.
    function contour(corners){
      for(let level=4;level<=56;level+=8){
        const cuts=[];
        for(let i=0;i<4;i++){
          const a=corners[i],b=corners[(i+1)%4];
          if((a.rise<level)===(b.rise<level))continue;
          const t=(level-a.rise)/(b.rise-a.rise);
          cuts.push([0,1,2].map(j=>mix(a.vertex[j],b.vertex[j],t)));
        }
        if(cuts.length===2)vine(cuts[0],cuts[1],(level-4)/8,1);
      }
    }
    let previous,roof;
    for(let j=0;j<=32;j++){
      // End on the broad shoulder, before the splitter noses begin.
      const s=mix(f.from+84,f.to-99,j/32);
      const a=surface.at(s,r+.4),b=f.at(s,-21);
      const depth=Math.min(s-f.enter,f.leave-s);
      const cover=ease((depth+25)/78);
      const grade=f.height(s),line=[];
      const crown=41*ease(Math.min(j,32-j)/14);
      for(let i=0;i<=12;i++){
        const v=i/12;
        const rise=cover*29*ease(v)+crown*sin(PI*v)**2;
        const tint=.87+.1*sin(rise*PI/4)+.09*noise(i,j);
        const vertex=[mix(a.x,b.x,v),grade+rise-.3,mix(a.y,b.y,v),color("#a5a143",tint)];
        const sample={vertex,rise};
        if(previous&&i){
          const p=previous[i-1],q=previous[i],left=line[i-1];
          earth.band([p.vertex,q.vertex],[left.vertex,vertex],false);
          contour([p,q,sample,left]);
        }
        line.push(sample);
      }
      previous=line;
      if(depth>=0){
        const top=[point(s,-21,29,color("#9c963e")),point(s,21,29,color("#9c963e"))];
        earth.band(roof,top,false);roof=top;
      }
    }
    // Low-frequency silhouettes beyond the modelled farmland, with a
    // warm haze between ridgelines. Keep the centre free of extra surfaces.
    const base=x=>[-126,884].map(z=>[x,-1,z,color("#8a823e")]);
    earth.band(base(33),base(1260),false);
    let last;
    for(let j=0;j<=100;j++){
      const a=j*2*PI/100;
      const ridge=[0,1,2,3,4,5].map(i=>{
        const t=i/5,range=1/Math.max(Math.abs(cos(a))/545,Math.abs(sin(a))/440);
        const d=range+t*355;
        const y=i===0?-6:7+t*(85+32*sin(7*a+t*3)+14*cos(17*a)+24*noise(j%100,i));
        return [647+cos(a)*d,y,378+sin(a)*d,
          color(["#82733a","#9b934c","#677239","#878948","#707641","#565d40"][i],.78+.22*noise(i,j%100))];
      });
      earth.band(last,ridge,false);last=ridge;
    }

    // Southern winery. Ochre walls, slate shutters, deep terracotta eaves,
    // a bell tower and a pair of tall cypresses bracket the start straight.
    function manor(x,z,y,w,h,d){
      part("solid",x,(y+h)/2,z,w,y+h,d,"#f2cd96");
      part("solid",x,y+h-.75,z,w+1.4,1.4,d+1.4,"#ffe7ba");
      const tilt=Math.atan2(7,d*.5);
      for(const dir of [-1,1]){
        part("solid",x,y+h+3.1,z+dir*d/4,w+3,1.6,Math.hypot(d*.5,7)+2,brick,0,dir*tilt);
        for(let j=0;j<Math.floor(w/9);j++){
          const a=x+(j-(Math.floor(w/9)-1)*.5)*9;
          part("solid",a,y+h-5,z+dir*d*.5,3.3,6,.87,"#3e312b");
          for(const side of [-1,1])
            part("trim",a+side*2.34,y+h-5,z+dir*(d*.5+.5),1.25,6.1,.48,"#3e615b");
          part("trim",a,y+h-8,z+dir*(d*.5+.44),4,.5,1.7,stoneWhite);
          part("slats",a,y+h-5,z+dir*(d*.5+.53),.23,6,.2,stoneWhite);
        }
      }
      part("solid",x,y+h+6.85,z,w+4,1.3,1.4,"#dd7e4f");
      part("solid",x+w*.31,y+h+5,z+3,3.5,10,3.5,"#f7d5a5");
      for(let i=-1;i<=1;i++){
        part("solid",x+i*w*.32,y+4.6,z+d*.5,6.2,9.3,.85,oak);
        part("trim",x+i*w*.32,y+9.4,z+d*.5,7.5,1.4,1.6,stoneWhite);
      }
      contact(x,z,w,d);
    }
    manor(729,633,2,67,21,30);
    manor(632,778,0,66,14,24);
    manor(563,778,0,63,14,24);
    for(const x of [542,558,574,590,610,626,642,658]){
      part("solid",x,4.6,765,11,9.2,1.3,"#422e25");
      part("solid",x,9.6,764,12.5,.9,4,"#e8c486");
    }
    manor(702,634,2,18,35,22);
    tree(683,field(683,645).y,645,683,32+noise(683)*10);
    for(const x of [571,627]){
      for(let row=0;row<3;row++){
        const y=2.5+row*3.35,z=651-row*5.6;
        part("solid",x,y/2,z,53,y,5.75,"#854b32");
        part("solid",x,y,z,53,.54,5.84,"#eab479");
        for(let j=-5;j<=5;j++){
          const px=x+j*4.45+noise(j,row),c=["#ce2728","#103f74","#faf3df","#f2aa3c","#185952"];
          const jersey=c[Math.floor(noise(j+x,row)*5)];
          part("cap",px,y+2.2,z,2.94,3.3,2.22,jersey);
          part("cap",px,y+4.39,z,2.07,2.06,2,"#e6ad7a");
          part("trim",px,y+5.23,z,2.2,.86,2.24,j%3?oak:jersey);
          for(const side of [-1,1])
            part("slats",px+side*1.5,y+2.66,z+.73,.68,2.4,.74,jersey,0,side*(.45+noise(j,row)));
        }
      }
      for(const side of [-1,1])part("solid",x+side*25,10,637,1.1,20,1.1,oak);
      for(let i=-4;i<=4;i++)part("solid",x+i*6,19,644,6.1,.91,18,
        ["#1d4e84","#fff6da","#c83930"][(i+4)%3],0,.14);
      contact(x,642,34,17);
    }
    for(let i=0;i<13;i++)grove("sprigs",549+i*18,1,657,3.6,8,"#4f7830",i);
    for(const m of [mesh(root,"cellar-and-terraces",stone.build(),limestone(materials)),
      mesh(root,"vineyard-and-road",earth.build(),materials.terrain()),
      mesh(root,"wine-casks",wood.build(),materials.terrain())])m.castShadow=true;
    mesh(root,"cellar-label",sign.build(),materials.lit("#ffffff",materials.canvasTexture(label),{side:T.DoubleSide}));
    mesh(root,"cellar-lamps",lamps.build(),materials.basic("#ffffff",{side:T.DoubleSide,vertexColors:true}));
    const motes=materials.basic("#fff0b0",{transparent:true,opacity:.61,depthWrite:false,side:T.DoubleSide});
    motes.onBeforeCompile=shader=>{
      shader.uniforms.cellarTime=clock;
      shader.vertexShader="uniform float cellarTime;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
        #include <begin_vertex>
        transformed.y+=.49*sin(cellarTime*.82+position.z);
        transformed.x+=.39*cos(cellarTime*.61+position.z);`);
    };
    mesh(root,"cellar-dust",dust.build(),motes);
  }
  // Both levels share closed ends and a ridged crown. The long axis is
  // local X. The closer mesh adds irregular shoots along the same silhouette.
  function row(detail=false){
    const leaves=batch(),count=detail?4:1;
    let last;
    for(let i=0;i<=count;i++){
      const x=i/count-.5;
      const rough=k=>detail&&i>0&&i<count?(noise(i,k)-.5)*.4:0;
      const profile=[[-.39,-.39,.42],[.39,-.46,1.08],[.39,.46,1.08],[-.39,.39,.42]];
      if(detail)profile.splice(2,0,[.51,.02,1.22]);
      const vertices=profile.map(([y,z,k],j)=>
        [x,y+rough(j),z+rough(j+5),color("#ffffff",k+rough(j+9))]);
      if(last)leaves.band(vertices,last,false);
      if(i===0||i===count){
        const cap=i===0?vertices.slice().reverse():vertices;
        for(let j=1;j<cap.length-1;j++)leaves.tri(cap[0],cap[j],cap[j+1]);
      }
      last=vertices;
    }
    return leaves.build();
  }
  const foliage=()=>row(true);
  A.France3D={create,reserved,foliage,row,clearance};
})();
