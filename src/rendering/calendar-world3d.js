(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    T = globalThis.CGPThree;
  const sizes = {
    woodTown: [125, 70, 65],
    brickTown: [125, 70, 65],
    bookLandscape: [114, 70, 78],
    stationery: [140, 62, 20],
    paperStand: [116, 66, 50],
    pillows: [104, 68, 22],
    blockMountains: [126, 74, 85],
    awningTown: [140, 74, 70],
    plants: [110, 90, 95],
    safari: [128, 76, 92],
    neonSkyline: [126, 70, 100],
    toyCrates: [116, 74, 66],
    futureCity: [146, 74, 90],
    rampPark: [138, 90, 40],
    plush: [100, 74, 82],
    trainViaduct: [190, 80, 90],
    technicalDesk: [146, 80, 65],
    stackedBridges: [128, 74, 95],
    grandstand: [140, 80, 60],
    sailStand: [180, 80, 60],
    threadTowers: [100, 80, 65],
    pit: [132, 72, 30],
  };
  const passageTypes = new Set([
    "woodBridge",
    "toyBridge",
    "plasticTube",
    "bedPassage",
    "dollhouse",
    "cushionTunnel",
  ]);
  function floorMap(materials, maps, config) {
    if (["carpet", "underbed", "living"].includes(config.area))
      return { map: maps.carpet, tile: 32 };
    if (config.area === "wood" || config.area === "desk")
      return { map: maps.laminate, tile: 150 };
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const c = canvas.getContext("2d");
    c.fillStyle = "#f3ead6";
    c.fillRect(0, 0, 512, 512);
    if (config.area === "bed") {
      c.strokeStyle = "#c9c4ba";
      c.lineWidth = 2;
      c.setLineDash([5, 5]);
      for (let i = 0; i <= 512; i += 128) {
        c.beginPath();
        c.moveTo(i, 0);
        c.lineTo(i, 512);
        c.moveTo(0, i);
        c.lineTo(512, i);
        c.stroke();
      }
      c.setLineDash([]);
      if (config.id === "china")
        for (let x = 64; x < 512; x += 128)
          for (let y = 64; y < 512; y += 128) {
            c.fillStyle = ((x + y) / 128) % 2 ? "#d4b6a0" : "#b5c2b0";
            c.beginPath();
            c.moveTo(x, y - 37);
            c.lineTo(x + 37, y);
            c.lineTo(x, y + 37);
            c.lineTo(x - 37, y);
            c.closePath();
            c.fill();
          }
      for (let i = 12; i < 512; i += 16) {
        c.strokeStyle = "#ddd7c922";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(0, i);
        c.lineTo(512, i);
        c.stroke();
      }
    } else if (config.area === "mat") {
      c.strokeStyle = "#b7c3b2";
      c.lineWidth = 62;
      c.beginPath();
      c.moveTo(-50, 120);
      c.bezierCurveTo(170, 80, 220, 390, 560, 340);
      c.stroke();
      c.strokeStyle = "#f5edcf";
      c.lineWidth = 2;
      c.setLineDash([14, 18]);
      c.stroke();
      c.setLineDash([]);
      for (let i = 0; i < 6; i++) {
        const x = 40 + (i % 3) * 170,
          y = 40 + Math.floor(i / 3) * 300;
        c.fillStyle = i % 2 ? "#d1a58b" : "#a1b9bf";
        c.fillRect(x, y, 65, 46);
        c.fillStyle = "#f8efdb";
        c.fillRect(x + 8, y + 8, 15, 15);
        c.fillRect(x + 38, y + 8, 15, 15);
      }
    } else {
      c.strokeStyle = "#b3a48f";
      c.lineWidth = 5;
      for (const n of [0, 256, 512]) {
        c.beginPath();
        c.moveTo(n, 0);
        c.lineTo(n, 512);
        c.moveTo(0, n);
        c.lineTo(512, n);
        c.stroke();
      }
      c.strokeStyle = "#fff8e6";
      c.lineWidth = 2;
      for (let i = 0; i < 8; i++) {
        c.beginPath();
        c.moveTo(i * 67, 30);
        c.lineTo(i * 67 + 37, 40);
        c.stroke();
      }
    }
    const map = materials.canvasTexture(canvas);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 1;
    return {
      map,
      tile: config.area === "mat" ? 220 : config.area === "bed" ? 180 : 160,
    };
  }
  // Brick gatehouses stand beyond the deck. Check both crossing roads before
  // placing a plinth. Everything is batched into the existing static scenery.
  // Octagonal masonry courses share the same tessellation as the windows.
  // Omit caps buried in adjacent courses and batch the faces with the facade.
  function course(o,at,top,base,h,color,open=false){
    const geometry=new T.CylinderGeometry(top,base,h,8,1,open);
    o.part(geometry,color,at);
    geometry.dispose();
  }
  function cathedral(o){
    const white="#ffe5bc",red="#c24328",gold="#ffc24a",ink="#392943";
    const block=(x,h,z,w,t,d,c)=>o.block([x,h,z],[w,t,d],c,[0,0,0],"plain");
    block(0,4,0,128,8,112,"#765858");
    block(0,9,0,124,3,109,white);
    block(0,23,0,116,26,102,red);
    for(const sign of [-1,1])for(let i=-4;i<=4;i++){
      const x=i*12;
      block(x,21,sign*51,7,18,1,white);
      block(x,20,sign*52,5,16,1,ink);
      block(sign*58,21,x,1,18,6,white);
      block(sign*59,20,x,1,16,4,ink);
    }
    block(0,37,0,122,4,108,white);
    for(const [x,z,r,h,color] of [[0,0,25,100,red],[-40,-32,15,73,"#20715a"],
      [40,-32,16,68,"#2680ca"],[-40,32,16,63,"#275aa3"],[40,32,14,76,"#1c8973"],
      [0,38,10,57,"#e09a25"],[0,-38,10,57,"#e09a25"]]){
      const ring=(y,a,b,length,c)=>course(o,[x,y,z],a*r,b*r,length,c,length>5);
      ring((h+38)/2,.87,.94,h-38,red);
      ring(42,1,1,3,white);
      ring(h-3,1,.86,5,white);
      ring(h,.98,.98,2,gold);
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4;
        o.block([x+r*.89*Math.sin(a),h-12,z+r*.89*Math.cos(a)],[r*.3,10,1.3],ink,[0,a,0],"plain");
      }
      const crown=x===0&&z===0?[[.6,1],[1.5,.42],[2,0]]:[[.5,1.1],[1,1],[1.55,.34],[1.9,0]];
      let prev=0,w=.72;
      for(const [y,next] of crown){
        ring(h+(prev+y)*r/2,next,w,(y-prev)*r,color);
        ring(h+y*r,next+.025,next+.025,1.4,next===1?white:gold);
        prev=y;w=next;
      }
      block(x,h+prev*r+3,z,1.1,8,1.1,gold);
      block(x,h+prev*r+4,z,5,1,1,gold);
    }
  }

  function skyline(o,layout,bounds){
    const sites=[];
    const free=(x,y,w)=>x+w/2<bounds.maxX&&y+w/2<bounds.maxY&&
      layout.clearance({x,y},w,w)>6 && [...layout.objects,...layout.passages].every(s=>
        Math.hypot(s.at.x-x,s.at.y-y)>Math.hypot(s.w,s.d)/2+w*.72);
    let count=0;
    for(const [x,z] of [[562,330],[605,345],[562,390],[605,405],[777,375],[820,390],[863,375],
      [906,405],[777,421],[863,444],[906,465],[906,510],[433,510],[433,555],
      [734,600],[777,600],[734,645],[777,645],[906,735],[863,780],[820,790],[433,780],[476,792],[580,819],[630,819],[680,819],[730,819]]){
      if(!free(x,z,29))continue;
      sites.push({at:{x,y:z,ang:0},w:29,d:29});
      const i=count++,h=55+(i*37)%95,c=["#346087","#487fa7","#41557c","#467989"][i%4];
      const box=(dx,y,dz,w,t,d,color)=>o.block([x+dx,y,z+dz],[w,t,d],color,[0,0,0],"plain");
      box(0,3,0,28,6,28,"#365065");
      box(0,h/2,0,22,h,21,c);
      box(5,h+3,0,12,8,19,"#9ccde2");
      for(const side of [-1,1]){
        box(side*9,h/2,0,2,h,22,"#aed9ea");
        box(0,h/2,side*7,23,h,1.4,"#76bbd2");
      }
      for(let j=12;j<h;j+=11)box(0,j,0,22.6,1.8,21.6,j%3?"#8fc5e4":"#ffd28c");
    }
    // A continuous row of folded rock spires, each with a sloping crown.
    for(let i=0;i<31;i++){
      const x=48+i*28,z=bounds.minY+30+(i%3)*6,h=50+(i*53)%61+36*Math.sin(i*.34)**2;
      if(!free(x,z,52)||layout.clearance({x,y:z+8},50,50)<6)continue;
      sites.push({at:{x,y:z+4,ang:0},w:52,d:60});
      const rock=new T.CylinderGeometry(5,25,h,7,3);
      const points=rock.attributes.position;
      for(let j=0;j<points.count;j++){
        const u=points.getY(j)/h+.5, dx=points.getX(j), dz=points.getZ(j);
        const fold=1+u*.36*Math.sin(i+dx*.42+dz*.13);
        points.setXYZ(j,dx*fold+u*7*Math.cos(i),u*(h+dx*.65),dz*fold);
      }
      const faces=rock.toNonIndexed();
      faces.computeVertexNormals();
      o.part(faces,["#776d61","#90817c","#b69c81","#786f71"][i%4],[x,0,z]);
      rock.dispose();faces.dispose();
      course(o,[x,10,z+8],19,25,22,i%2?"#547459":"#45614c");
    }
    return sites;
  }
  function viaduct(o,surface,layout,b){
    const brick="#bc502c", clay="#ed8245", shade="#813621", stone="#9b8168",
      trim="#ffcf90", slate="#423532", copper="#387267";
    const radius=surface.outerRadius, span=b.plateau+b.ramp;
    for(const side of [-1,1]){
      const edge=side*(radius+1);
      const rib=(d,h,size,color,tilt=0)=>{
        const at=surface.at(b.center+d,edge);
        o.block([at.x,h,at.y],size,color,[0,-at.ang,tilt],"plain");
      };
      for(const end of [-1,1]){
        const d=end*(b.plateau+17), scale=2;
        const foot=surface.at(b.center+d,edge+side*20);
        if(layout.clearance(foot,11*scale,11*scale)<1)continue;
        const ring=(y,top,base,height,color)=>course(o,
          [foot.x,y,foot.y],top*scale,base*scale,height,color,height>=4);
        const cap=b.height+(end<0?22:12);
        ring(2,5.4,5.5,4,slate);
        ring(9,4.7,5.3,10,stone);
        ring(14,5.1,5.1,1,trim);
        ring((cap+14)/2,4.6,4.6,cap-14,brick);
        rib(d,b.height-5,[13,4,31],shade);
        rib(d,b.height/2-2,[18,b.height-4,4],brick);
        ring(cap-1,5.7,4.6,2,clay);
        ring(cap+.3,5.9,5.9,.7,trim);
        ring(cap+2,5.3,5.3,3,brick);
        ring(cap+3.7,5.7,5.7,.6,slate);
        ring(cap+7,4,4,6.2,clay);
        for(let i=0;i<8;i++){
          const a=i*Math.PI/4;
          const slot=(r,y,w,h)=>o.block([foot.x+r*scale*Math.sin(a),y,foot.y+r*scale*Math.cos(a)],
            [w*scale,h,.65],slate,[0,a,0],"plain");
          if(i%2===0)slot(5.24,cap+2,1.3,1.8);
          slot(3.96,cap+7,.8,3.8);
          slot(4.55,cap-5,1.45,5);
        }
        ring(cap+10,4.6,4.6,.6,shade);
        ring(cap+15,.25,4.5,10,brick);
        ring(cap+14,1.95,2.4,1,clay);
        ring(cap+20.5,0,.7,3,copper);
      }
      // Shallow segmental span above the lower road. Keep the centre clear.
      const rise=6, half=b.plateau+9;
      for(let i=-12;i<12;i++){
        const u=(i+.5)/12, dy=rise*u*u, slope=-2*rise*u/half;
        rib(u*half,b.height-1.6-dy/2,[half/12+.2,2.6+dy,3],brick);
        rib(u*half,b.height-3-dy,[half/12+.18,1.25,3.6],i%2?stone:trim,Math.atan(slope));
      }
      // Small open arcades on the upper road, with a low parapet on each ramp.
      const bay=2*b.plateau/10;
      for(let i=-5;i<=5;i++){
        const d=i*bay;
        rib(d,b.height+5,[2,10,2.4],brick);
        rib(d,b.height+6,[2.6,.6,2.8],trim);
        if(i===5)break;
        for(let j=-1;j<=1;j++){
          const x=j*bay/3, slope=-.31*x;
          rib(d+bay/2+x,b.height+10-.078*x*x,
            [bay/3+.1,2.6+.156*x*x,2.5],brick);
          rib(d+bay/2+x,b.height+8.7-.156*x*x,
            [Math.hypot(1,slope)*bay/3+.12,.72,2.8],clay,Math.atan(slope));
        }
        rib(d+bay/2,b.height+11.5,[bay+.06,.6,3],trim);
        for(const x of [.25,.75])rib(d+bay*x,b.height+12.6,[2.6,1.7,2.4],brick);
      }
      const count=Math.ceil(span/8);
      for(let i=-count;i<count;i++){
        const s=b.center+span*i/count,t=b.center+span*(i+1)/count;
        const a=surface.at(s,edge),c=surface.at(t,edge);
        const h=surface.bridge.heightAt(s),k=surface.bridge.heightAt(t);
        const angle=Math.atan2(c.y-a.y,c.x-a.x),length=Math.hypot(c.x-a.x,c.y-a.y);
        const strip=(y,height,width,color)=>o.block(
          [(a.x+c.x)/2,(h+k)/2+y,(a.y+c.y)/2],
          [Math.hypot(length,k-h)+.35,height,width],color,
          [0,-angle,Math.atan2(k-h,length)],"plain");
        strip(-1.25,2.7,3,shade);
        strip(1.45,3,2.8,brick);
        strip(3,.6,3,trim);
        rib(s-b.center,h+1.6,[1,3,3.1],clay);
      }
    }
  }
  function create(surface, materials) {
    const config = A.TrackEnvironments.scene(surface),
      group = new T.Group();
    group.name = `environment-${surface.id}`;
    const maps = A.IllustratedMaterials3D.create(materials, config.materials),
      kit = A.IllustratedKit3D.create(materials, maps),
      palette = {
        sand: config.floor,
        cream: "#fff3d2",
        paper: "#f3e5bf",
        red: "#ad5147",
        blue: config.accent,
        green: "#788c66",
        ink: "#443f37",
        honey: "#d5a86e",
        wood: "#b98255",
      },
      assets = A.CalendarAssets3D.create(palette, config.finishes),
      layout = A.EnvironmentLayout.create(surface, config),
      geometries = [],
      guards = [];
    function mesh(g, m, name) {
      geometries.push(g);
      const node = new T.Mesh(g, m);
      node.name = name;
      group.add(node);
      return node;
    }
    const floor = floorMap(materials, maps, config),
      coloredCarpet = ["carpet", "underbed", "living"].includes(config.area),
      floorTint = coloredCarpet
        ? new T.Color("#ffffff")
        : new T.Color(config.floor).lerp(
            new T.Color("#ffffff"),
            ["wood", "desk"].includes(config.area) ? 0.85 : 0,
          ),
      b = config.playBounds,
      cx = (b.minX + b.maxX) / 2,
      cz = (b.minY + b.maxY) / 2,
      width = b.maxX - b.minX,
      depth = b.maxY - b.minY;
    function uv(g) {
      const a = g.attributes.uv;
      for (let i = 0; i < a.count; i++)
        a.setXY(
          i,
          g.attributes.position.getX(i) / floor.tile,
          g.attributes.position.getZ(i) / floor.tile,
        );
      return g;
    }
    const tunnel=surface.tunnel;
    let ground;
    if(tunnel){
      // Cut the mat along the corridor. The sloped shoulder overlaps its lip.
      const {minX:l,minY:t,maxX:r,maxY:d}=b;
      const rim=[[l,t],[r,t],[r,d],[l,d],[l,t]], cut=[];
      const span=tunnel.half+tunnel.ramp+6;
      for(const side of [-1,1])for(let i=0;i<=128;i++){
        const at=surface.at(tunnel.center+side*span*(1-i/64),side*(surface.outerRadius-1));
        cut.push([at.x,at.y]);
      }
      cut.push(cut[0]);
      ground=A.Tracks3D.boundaryGeometry({boundary:{polygons:[[rim,cut]]}},.005);
    }else{
      ground=new T.PlaneGeometry(width,depth);
      ground.rotateX(-Math.PI/2);
      ground.translate(cx,.005,cz);
    }
    mesh(
      uv(ground),
      materials.lit(floorTint, floor.map),
      "theme-playing-surface",
    );
    const shoulder = A.Tracks3D.boundaryGeometry(surface);
    uv(shoulder);
    mesh(
      shoulder,
      materials.lit(floorTint.clone().multiplyScalar(0.66), floor.map),
      "unchanged-offroad-corridor",
    );
    const road = A.Tracks3D.roadGeometry(surface, surface.roadRadius, 0.07);
    uv(road);
    mesh(
      road,
      A.Tracks3D.pavement(materials, floor.map, maps.road, surface),
      "unchanged-road",
    );
    if (surface.bridge)
      mesh(
        A.Tracks3D.roadGeometry(surface, surface.outerRadius, -0.85),
        materials.basic(palette.wood, { side: T.DoubleSide }),
        "existing-bridge-underside",
      );
    const yarnMap = maps.rope;
    yarnMap.wrapS = T.RepeatWrapping;
    yarnMap.repeat.set(160, 1);
    const rope = materials.lit("#e5cf9f", yarnMap);
    const rails = surface.bridge
      ? surface.boundary.rails
      : surface.boundary.loops.map((points) => ({ points, closed: true }));
    for (const r of [...rails, ...surface.boundary.dividers])
      mesh(
        new T.TubeGeometry(
          A.Tracks3D.boundaryCurve(r.points, 0.77, !!r.closed),
          r.points.length - 1,
          surface.boundary.railRadius,
          5,
          !!r.closed,
        ),
        rope,
        "unchanged-rope",
      );
    const finish = surface.at(0),
      markings = kit.object("start-grid-and-sectors");
    for (let row = 0; row < 7; row++)
      for (const lane of [-6, 6]) {
        const at = surface.at(-22 - row * 16, lane);
        if (row === 6 && lane === 6) continue;
        for (const offset of [-4, 4])
          markings.flat(
            [
              at.x - Math.sin(at.ang) * offset,
              0.095,
              at.y + Math.cos(at.ang) * offset,
            ],
            [8, 0.55],
            palette.paper,
            at.ang,
          );
      }
    for (let i = 0; i < 16; i++) {
      const z =
        -surface.roadRadius + (i + 0.5) * ((2 * surface.roadRadius) / 16);
      for (const x of [-0.8, 0.8])
        markings.flat(
          [
            finish.x + Math.cos(finish.ang) * x - Math.sin(finish.ang) * z,
            0.11,
            finish.y + Math.sin(finish.ang) * x + Math.cos(finish.ang) * z,
          ],
          [1.6, (2 * surface.roadRadius) / 16],
          (i + Number(x > 0)) % 2 ? palette.ink : palette.paper,
          finish.ang,
        );
    }
    for (const cp of surface.checkpoints.slice(1))
      markings.flat(
        [cp.x, 0.1, cp.y],
        [0.7, surface.roadRadius * 2],
        palette.paper,
        cp.ang,
      );
    group.add(markings.finish());
    const floorDrop=config.platformHeight+(tunnel?tunnel.depth+2:0);
    let room = null,
      roomKit = null;
    const roomCamera = { position: { x: 0, y: 0, z: 0 } };
    if (config.area !== "terrace") {
      if (config.platformHeight)
        roomKit = A.IllustratedKit3D.create(materials, maps);
      room = A.MasterBedroom3D.create(roomKit || kit, assets, config);
      if (roomKit) room.group.add(roomKit.finishShadows());
      if (!["carpet", "living", "underbed"].includes(config.area)) {
        room.group.getObjectByName("master-rug").visible = false;
        room.group.getObjectByName("stitched-rug-border").visible = false;
      }
      room.group.position.y = -floorDrop;
      group.add(room.group);
    } else buildTerrace();
    function buildTerrace() {
      const o = kit.object("terrace-room"),
        r = config.room.bounds,
        w = r.maxX - r.minX,
        d = r.maxY - r.minY,
        c = (r.minX + r.maxX) / 2,
        z = (r.minY + r.maxY) / 2;
      o.block([c, -7, z], [w, 12, d], config.floor);
      o.block(
        [c, 200, r.minY],
        [w, 400, 12],
        config.finishes.wall,
        [0, 0, 0],
        "plain",
        0.16,
      );
      for (const x of [c - 130, c + 130]) {
        o.block([x, 135, r.minY + 8], [220, 260, 5], palette.honey);
        o.block(
          [x, 140, r.minY + 12],
          [201, 235, 1],
          "#b5cbd0",
          [0, 0, 0],
          "light",
          0,
        );
        for (const y of [40, 140, 240])
          o.block([x, y, r.minY + 14], [205, 4, 4], palette.paper);
      }
      for (const x of [r.minX, r.maxX]) {
        for (const y of [12, 70]) o.block([x, y, z], [5, 5, d], palette.wood);
        for (let a = r.minY; a <= r.maxY; a += 80)
          o.block([x, 38, a], [4, 76, 4], palette.wood);
      }
      for (const y of [12, 70])
        o.block([c, y, r.maxY], [w, 5, 5], palette.wood);
      for (let x = r.minX; x <= r.maxX; x += 80)
        o.block([x, 38, r.maxY], [4, 76, 4], palette.wood);
      group.add(o.finish());
    }
    if (config.platformHeight) {
      const o = kit.object(`${config.area}-platform`),
        height = config.platformHeight;
      o.block(
        [cx, -5, cz],
        [width, 9, depth],
        config.area === "bed" ? palette.paper : palette.honey,
        [0, 0, 0],
        config.area === "bed" ? "cloth" : "wood",
      );
      for (const x of [b.minX + 25, b.maxX - 25])
        for (const z of [b.minY + 25, b.maxY - 25])
          o.block([x, -height / 2, z], [20, height - 7, 20], palette.wood);
      if (config.area === "bed") {
        for (const z of [b.minY + 6, b.maxY - 6])
          o.block([cx, -18, z], [width, 27, 8], palette.honey);
        o.block([cx, 18, b.minY + 5], [width, 65, 9], palette.honey);
        for (let x = b.minX + 30; x < b.maxX; x += 30)
          o.flat([x, 0.012, b.maxY - 12], [14, 1], palette.paper);
      } else
        for (const x of [b.minX, b.maxX])
          o.block([x, -10, cz], [5, 18, depth], palette.wood);
      group.add(o.finish());
    }
    function place(type, id, u, side) {
      const [w, d, h] = sizes[type];
      return layout.place(id, type, w, d, h, u, side);
    }
    if(surface.id==="russia"){
      const spec={id:"onion-dome-cathedral",at:{x:838,y:306,ang:0},w:128,d:112,h:158};
      if(layout.clearance(spec.at,spec.w,spec.d)>6){
        const o=kit.object(spec.id,spec.at);
        cathedral(o);
        const node=o.finish();
        group.add(node);
        guards.push({spec,node});
        // Reserve the footprint before the automatic prop placement.
        layout.objects.push(spec);
      }
    }
    if (passageTypes.has(config.signature))
      layout.passage(
        config.signature,
        config.signature === "bedPassage" ? 0.53 : 0.27,
      );
    else place(config.signature, "signature-landmark", 0.25, -1);
    // Deep cut: underside plus the two-unit roof finishes flush with the mat.
    const deep=tunnel?.depth>31, clearance=deep?tunnel.depth-2:31;
    if(tunnel){
      const o=kit.object("future-tunnel-bend"), radius=surface.outerRadius;
      const {center,half,ramp}=tunnel;
      // Short overlapping ribs follow both edges through the bend.
      for(let i=-42;i<=42;i++){
        const s=center+i*(half+ramp)/42, y=surface.bridge.heightAt(s);
        const roof=Math.abs(s-center)<=half;
        const height=roof?clearance+2:2-y;
        const portal=roof&&Math.abs(i)===Math.floor(42*half/(half+ramp));
        const panel=(lane,h,size,color,kind="plain")=>{
          const at=surface.at(s,lane);
          o.block([at.x,y+h,at.y],size,color,[0,-at.ang,0],kind);
        };
        for(const side of [-1,1]){
          panel(side*(radius+1),height/2,[12,height,3],portal?"#d74435":"#435978");
          panel(side*(radius-.7),height-1,[12,1,1.1],"#90fffa","light");
          if(deep){
            // A continuous guide near eye level makes the blind bend readable.
            panel(side*(radius-.8),Math.min(7,height*.5),[14,.6,1],"#60eeff","light");
            if(i%3===0 && height>10)
              panel(side*(radius-.7),height/2,[1.1,height,1.2],portal?"#d74435":"#7992a8");
          }
          if(i%2===0)panel(side*(radius-1),deep?Math.min(2,height-.7):2,[5,1.4,1],"#ffbf57","light");
        }
        if(roof){
          panel(0,clearance+1,[deep?15:12,2,2*radius+5],portal?"#d74435":deep?config.floor:"#263858");
          if(deep)panel(0,clearance+.2,[15,.4,2*radius],"#263858");
          if(i%3===0)panel(0,clearance-.2,[1,.6,2*radius-1],"#afffff","light");
        }
      }
      group.add(o.finish());
    }else if (config.signature === "futureCity") layout.passage("futureTunnel", 0.45);
    place(config.supporting, "supporting-landmark-1", 0.55, 1);
    place(config.supporting, "supporting-landmark-2", 0.79, -1);
    place("pit", "toy-pit-garages", 0.96, -1);
    if (["bed", "desk"].includes(config.area))
      place(
        config.area === "desk" ? "stationery" : "pillows",
        "surface-scale-cue",
        0.1,
        1,
      );
    let boardLayout=layout;
    if(surface.id==="korea"&&surface.terrain){
      const o=kit.object("waterfront-and-ridge");
      const districts=skyline(o,layout,b);
      boardLayout={...layout,objects:[...layout.objects,...districts]};
      group.add(o.finish());
      mesh(A.Terrain3D.embankment(surface,surface.terrain.rows.map(([a,,,d])=>[a,d]),.48),
        materials.basic("#927157",{side:T.DoubleSide}),"cliff");
    }
    for (const s of [...layout.objects, ...layout.passages]) {
      if(!s.asset)continue;
      const o = kit.object(s.id, s.at);
      assets.build(s.asset, o, s);
      const node = o.finish();
      group.add(node);
      guards.push({ spec: s, node });
    }
    // Follow the already elevated driving decks in Korea/Russia. Posts are
    // checked against every road arm; the car/bridge elevations remain untouched.
    if (surface.bridge)
      for (const [i, spec] of surface.bridge.specs.entries()) {
        const o = kit.object(`existing-bridge-trestles-${i}`);
        if(surface.id==="russia"){
          const {center,plateau,ramp}=spec;
          const slopes=[-1,1].map(side=>[center+side*(plateau+7),center+side*(plateau+ramp)]);
          mesh(A.Terrain3D.embankment(surface,slopes,.075),
            materials.basic("#a64628",{side:T.DoubleSide}),"solid-brick-abutments");
          viaduct(o,surface,layout,spec);
          group.add(o.finish());
          continue;
        }
        for (const end of [-1, 1])
          for (const side of [-1, 1]) {
            const at = surface.at(
              spec.center + end * Math.max(8, spec.plateau - 5),
              side * (surface.outerRadius + 12),
            );
            if (layout.clearance(at, 6, 6) < 5) continue;
            o.block(
              [at.x, spec.height / 2 - 1, at.y],
              [6, spec.height - 2, 6],
              palette.wood,
            );
            for (const y of [spec.height * 0.3, spec.height * 0.65])
              o.block([at.x, y, at.y], [9, 3, 9], palette.honey);
          }
        group.add(o.finish());
      }
    group.add(kit.tracksideBoards(surface, boardLayout, config.room));
    group.add(kit.finishShadows());
    function overview(aspect, fov = 55) {
      if (room) {
        const pose = room.overview(aspect, fov);
        pose.position.y -= config.platformHeight;
        pose.target.y -= config.platformHeight;
        return pose;
      }
      const r = config.room.bounds,
        w = r.maxX - r.minX,
        d = r.maxY - r.minY,
        span = Math.max(w / Math.max(0.3, aspect), d) + 150;
      return {
        position: { x: cx, y: span * 1.14, z: cz + span * 0.24 },
        target: { x: cx, y: 50, z: cz },
      };
    }
    return Object.freeze({
      group,
      layout,
      config,
      overview,
      update(camera, pose, over, snapshot) {
        // Furniture bounds are relative to the room floor, which lies below
        // the playing surface on the desk/bed variants. Never move the camera.
        roomCamera.position.x = camera.position.x;
        roomCamera.position.y = camera.position.y + floorDrop;
        roomCamera.position.z = camera.position.z;
        room?.update(roomCamera, over);
        A.IllustratedKit3D.updateVisibility(guards, camera, over);
      },
      diagnostics() {
        return {
          theme: config.id,
          place: config.place,
          area: config.area,
          room: room?.diagnostics() || { id: "terrace" },
          assets: layout.objects.length,
          passages: tunnel?[{type:"futureTunnel",s:tunnel.center-tunnel.half,
            clearHeight:clearance,halfWidth:surface.outerRadius-1.5}]:layout.passages.map((s) => ({
            type: s.asset,
            s: s.s,
            clearHeight: s.clearHeight,
            halfWidth: s.halfWidth,
          })),
          hiddenForCamera: guards.filter((g) => !g.node.visible).length,
        };
      },
      dispose() {
        geometries.forEach((g) => g.dispose());
        kit.dispose();
        roomKit?.dispose();
        assets.dispose();
      },
    });
  }
  A.CalendarWorld3D = Object.freeze({ create, sizes: Object.freeze(sizes) });
})();
