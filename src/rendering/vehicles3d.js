(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    T = globalThis.CGPThree;
  function create(materials, enhancedContact=false) {
    const group = new T.Group(),
      model = new T.Group();
    group.add(model);
    const geometries = [],
      parts = [],
      frontWheels = [],
      wheels = [],
      cache = new Map();
    const loader = new T.SVGLoader(),
      base = CGPRaceSprites.geometry,
      scale = 1 / 25.5;
    const geometry = (g) => {
      geometries.push(g);
      return g;
    };
    const shadowCanvas = document.createElement("canvas");
    // A soft contact print follows the car even on elevated sections. Sample
    // it a second time along the fixed sunlight direction for the cast shadow.
    shadowCanvas.width = 288;
    shadowCanvas.height = 192;
    const sc = shadowCanvas.getContext("2d");
    sc.translate(144, 96);
    sc.scale(16, 16);
    sc.filter = "blur(5px)";
    sc.fillRect(-5.3, -1.42, 4.8, 2.84);
    sc.fillRect(-0.7, -0.75, 5.4, 1.5);
    sc.fillRect(3.9, -2, 1, 4);
    for (const x of [-4.03, 3.14])
      for (const z of [-2.1, 2.1]) sc.fillRect(x - 1, z - 0.6, 2, 1.2);
    const shade = materials.basic("#0b0d17", {
      map: materials.canvasTexture(shadowCanvas),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    shade.onBeforeCompile = (shader) => {
      shader.uniforms.sunVector = { value: materials.sun };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform vec3 sunVector; varying vec2 vOffset;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vOffset = (vec4(sunVector.x, 0.0, sunVector.z, 0.0) * modelMatrix).xy / vec2(18.0, 12.0);`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec2 vOffset;")
        .replace("#include <map_fragment>", `
          float contact = texture2D(map, vMapUv).a;
          float projected = texture2D(map, vMapUv + vOffset * 1.12).a;
          diffuseColor.a = 1.0 - (1.0 - contact * ${enhancedContact?"0.93":"0.84"}) * (1.0 - projected * 0.52);`);
    };
    const shadow = new T.Mesh(geometry(new T.PlaneGeometry(18, 12)), shade);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.115;
    group.add(shadow);
    function attach(mesh) {
      model.add(mesh);
      return mesh;
    }
    function shape(name, depth, height, paletteKey) {
      const shapes = loader
        .parse(
          `<svg xmlns="http://www.w3.org/2000/svg"><path d="${base[name]}"/></svg>`,
        )
        .paths.flatMap((p) => p.toShapes());
      const uv = {
        generateTopUV(_g, v, a, b, c) {
          return [a, b, c].map(
            (i) =>
              new T.Vector2(
                (v[i * 3] + 140) / 280,
                1 - (v[i * 3 + 1] + 60) / 120,
              ),
          );
        },
        generateSideWallUV() {
          return [
            new T.Vector2(0, 0),
            new T.Vector2(1, 0),
            new T.Vector2(1, 1),
            new T.Vector2(0, 1),
          ];
        },
      };
      const g = geometry(
        new T.ExtrudeGeometry(shapes, {
          depth: depth / scale,
          bevelEnabled: true,
          bevelSize: 1.8,
          bevelThickness: 1.5,
          bevelSegments: 1,
          steps: 1,
          curveSegments: 5,
          UVGenerator: uv,
        }),
      );
      g.scale(scale, scale, scale);
      g.rotateX(Math.PI / 2);
      g.translate(0, height + depth, 0);
      const mesh = attach(new T.Mesh(g));
      parts.push({ mesh, paletteKey });
      return mesh;
    }
    shape("body", 0.65, 0.55, "body");
    shape("leftPod", 0.45, 1.14, "pod");
    shape("rightPod", 0.45, 1.14, "pod");
    shape("engine", 0.75, 1.35, "spine");
    shape("nose", 0.45, 0.9, "nose");
    shape("rearWing", 0.28, 2.3, "wing");
    shape("frontWing", 0.25, 0.45, "wing");
    const rubber = materials.lit("#24262a"),
      hub = materials.metal("#aea99f"),
      metal = materials.lit("#222933"),
      accent = materials.lacquer("#ffffff");
    const tread = document.createElement("canvas");
    tread.width = 256;
    tread.height = 128;
    const tc = tread.getContext("2d");
    tc.fillStyle = "#28292d";
    tc.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 128; i++) {
      tc.fillStyle = ["#ffffff0d", "#00000020", "#ffffff05"][i % 3];
      tc.fillRect((i * 43) % 192, i, 64, 1);
    }
    for (const y of [5, 121, 51, 75]) {
      tc.fillStyle = y < 20 || y > 108 ? "#d2a344" : "#121317";
      tc.fillRect(0, y, 256, 2);
    }
    const slick = materials.lit("#ffffff", materials.canvasTexture(tread), {
      specular: "#353b43", shininess: 9,
    });
    const section = [[0.52,-0.56],[1.02,-0.58],[1.16,-0.48],[1.18,-0.32],
      [1.18,0.32],[1.16,0.48],[1.02,0.58],[0.52,0.56]];
    const tireGeometry = geometry(new T.LatheGeometry(
      section.map(([r, z]) => new T.Vector2(r, z)), 16,
    ));
    tireGeometry.rotateX(Math.PI / 2);
    const hubGeometry = geometry(new T.CylinderGeometry(0.54, 0.54, 1.17, 12));
    hubGeometry.rotateX(Math.PI / 2);
    for (const x of [-4.03, 3.14])
      for (const side of [-1, 1]) {
        const pivot = new T.Group();
        pivot.position.set(x, 1.18, side * 2.1);
        model.add(pivot);
        const tire = new T.Mesh(tireGeometry, slick),
          rim = new T.Mesh(hubGeometry, hub);
        tire.add(rim);
        pivot.add(tire);
        wheels.push(tire);
        if (x > 0) {
          frontWheels.push(pivot);
          tire.userData.axle = rim.userData.axle = pivot.position;
        }
      }
    // Shared hard parts. Keep the driver's full suspension and the rear wing
    // inside the original footprint and reuse the same boxes in every livery.
    const cube = geometry(new T.BoxGeometry(1, 1, 1));
    function panel(material, position, size, angle = 0) {
      const part = attach(new T.Mesh(cube, material));
      part.position.set(...position);
      part.scale.set(...size);
      part.rotation.z = angle;
      return part;
    }
    for (const x of [-4.03, 3.14])
      panel(metal, [x, 0.91, 0], [0.2, 0.2, 3.6]);
    for (const side of [-1, 1]) {
      panel(metal, [-4.76, 1.73, side * 0.67], [0.36, 1.24, 0.13], 0.25);
      panel(accent, [-5.03, 2.26, side * 1.37], [1.05, 0.86, 0.11], -0.2);
      panel(metal, [1.4, 1.43, side * 0.94], [0.12, 0.14, 1.35]);
      panel(accent, [1.42, 1.61, side * 1.55], [0.28, 0.3, 0.58]);
      panel(metal, [-4.54, 0.56, side * 0.95], [0.76, 0.46, 0.13]);
    }
    panel(metal, [-4.63, 0.55, 0], [0.6, 0.23, 3.4]);
    panel(accent, [-5.38, 2.63, 0], [0.2, 0.22, 2.8], -0.23);
    panel(metal, [-5.01, 1.96, 0], [0.69, 0.13, 2.63], -0.24);
    panel(metal, [-4.66, 1.04, 0], [0.22, 0.56, 1.13]);
    const seat = attach(
      new T.Mesh(geometry(new T.SphereGeometry(0.88, 12, 8)), rubber),
    );
    seat.scale.set(1.8, 0.65, 1);
    seat.position.set(0.3, 1.7, 0);
    const helmetMaterial = materials.lacquer("#f1d9a4"),
      helmet = attach(
        new T.Mesh(
          geometry(new T.SphereGeometry(0.86, 16, 12)),
          helmetMaterial,
        ),
      );
    helmet.position.set(0.38, 2.48, 0);
    const visor = new T.Mesh(
      geometry(
        new T.SphereGeometry(
          0.89,
          12,
          6,
          -Math.PI / 2,
          Math.PI,
          Math.PI * 0.37,
          Math.PI * 0.25,
        ),
      ),
      materials.lacquer("#162532"),
    );
    visor.rotation.y = Math.PI / 2;
    helmet.add(visor);
    const helmetBand = new T.Mesh(
      geometry(new T.SphereGeometry(0.875, 16, 2, 0, 2 * Math.PI, 1.21, 0.13)),
      hub,
    );
    helmet.add(helmetBand);
    const roll = new T.Mesh(
      geometry(new T.BoxGeometry(0.45, 0.6, 1.65)),
      metal,
    );
    roll.position.set(-0.75, 2.3, 0);
    model.add(roll);
    const rearLight = new T.Mesh(
      geometry(new T.BoxGeometry(0.15, 0.3, 0.6)),
      materials.basic("#ff311c"),
    );
    rearLight.position.set(-4.79, 1.05, 0);
    model.add(rearLight);
    let selected = null;
    function livery(id) {
      if (!CGPRaceSprites.teams[id]) id = "t01";
      if (!cache.has(id)) {
        const palette = CGPRaceSprites.teams[id],
          canvas = document.createElement("canvas");
        canvas.width = 560;
        canvas.height = 240;
        const ctx = canvas.getContext("2d");
        ctx.scale(2, 2);
        ctx.translate(140, 60);
        const svg = new DOMParser().parseFromString(
          CGPRaceSprites.svg(id),
          "image/svg+xml",
        );
        for (const node of svg.querySelectorAll("path,rect,ellipse")) {
          ctx.save();
          const n = (key) => Number(node.getAttribute(key) || 0),
            path = new Path2D();
          if (node.tagName === "path")
            path.addPath(new Path2D(node.getAttribute("d")));
          if (node.tagName === "rect")
            path.roundRect(n("x"), n("y"), n("width"), n("height"), n("rx"));
          if (node.tagName === "ellipse")
            path.ellipse(n("cx"), n("cy"), n("rx"), n("ry"), 0, 0, Math.PI * 2);
          ctx.globalAlpha = Number(
            node.getAttribute("opacity") ||
              node.parentElement.getAttribute("opacity") ||
              1,
          );
          const fill = node.getAttribute("fill"),
            stroke = node.getAttribute("stroke");
          if (fill && fill !== "none") {
            ctx.fillStyle = fill;
            ctx.fill(path);
          }
          if (stroke && stroke !== "none") {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = n("stroke-width") || 1.6;
            ctx.stroke(path);
          }
          ctx.restore();
        }
        const top = materials.lacquer("#ffffff", materials.canvasTexture(canvas));
        const sides = Object.fromEntries(
          ["body", "pod", "spine", "nose", "wing"].map((key) => [
            key,
            materials.lacquer(palette[key]),
          ]),
        );
        cache.set(id, { top, sides, palette });
      }
      const data = cache.get(id);
      parts.forEach((p) => {
        p.mesh.material = [data.top, data.sides[p.paletteKey]];
      });
      helmetMaterial.color.set(data.palette.accent);
      accent.color.set(data.palette.mark);
      selected = id;
    }
    // Build after fleet baking. Batch rigid pieces by local pivot, including the
    // wheel trim, so even the largest kit needs only six extra draw calls.
    let kit;
    function fit(g) {
      const owned=[],mounts=[];
      const heat={value:0},chrome=materials.metal("#ffffff",true);
      const shell=materials.metal("#ffffff",true,heat);
      const fire=materials.basic("#ffffff",{vertexColors:true});
      fire.color.multiplyScalar(1.65);
      function batch(parent,material,build){
        const position=[],normal=[],color=[],uv=[];
        function add(shape,tint,x,y,z,rx=0,ry=0,rz=0){
          shape.rotateX(rx);shape.rotateY(ry);shape.rotateZ(rz);shape.translate(x,y,z);
          const geo=shape.index?shape.toNonIndexed():shape,c=new T.Color(tint);
          uv.push(...geo.attributes.uv.array);
          position.push(...geo.attributes.position.array);normal.push(...geo.attributes.normal.array);
          for(let i=0;i<geo.attributes.position.count;i++)color.push(c.r,c.g,c.b);
          geo.dispose();if(geo!==shape)shape.dispose();
        }
        build(add);
        const geo=new T.BufferGeometry();
        for(const [name,array] of [["position",position],["normal",normal],["color",color]])
          geo.setAttribute(name,new T.Float32BufferAttribute(array,3));
        geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
        const mesh=new T.Mesh(geo,material);
        parent.add(mesh);owned.push(geo);mounts.push(mesh);
        return mesh;
      }
      const steel="#abbfce",edge="#ecf8ff",red="#e3341a",dark="#26354a",gold="#ffa530";
      const cylinder=(a,b,h)=>new T.CylinderGeometry(a,b,h,16);
      const half=Math.PI/2;
      let plume;
      fire.color.multiplyScalar(4);
      if(g.rocket){
        const pods=g.rocket===1?[[2.91,0]]:[[2.97,-.57],[2.97,.57]];
        if(g.rocket===3)pods.push([3.93,0]);
        const radius=g.rocket===1?.46:.52;
        batch(model,shell,add=>{
          add(new T.BoxGeometry(1.75,.52,g.rocket===1?.7:1.75),dark,-2.83,2.29,0);
          for(const [y,z] of pods){
            const part=(x,h,a,b,c)=>add(cylinder(a,b,h),c,x,y,z,0,0,-half);
            part(-2.7,1.76,radius,radius,"#fff0c1");
            part(-1.43,.8,.07,radius,red);
            part(-2.21,.17,radius+.025,radius+.025,gold);
            part(-3.32,.42,radius+.027,radius+.027,red);
            part(-3.8,.47,.32,radius,steel);
            part(-4.05,.08,radius,radius,dark);
            part(-4.1,.05,.33,.33,"#9c3619");
            part(-4.14,.04,.2,.2,dark);
          }
        });
        plume=batch(model,fire,add=>{
          for(const [y,z] of pods){
            add(cylinder(.32,.01,3.8),"#ff6519",-1.9,y,z,0,0,-half);
            add(cylinder(.37,.02,2.6),"#ffd32d",-1.3,y,z,0,0,-half);
            add(cylinder(.26,.01,1.75),"#fffbb0",-.875,y+.12,z,0,0,-half);
          }
        });
        plume.position.x=-4.14;
      }
      if(g.steel||g.ripper)for(const wheel of wheels){
        const side=Math.sign(wheel.parent.position.z);
        batch(wheel,chrome,add=>{
          const disk=(r,h,z,c)=>add(cylinder(r,r,h),c,0,0,z*side,half);
          if(g.steel){
            disk(1.19,1.16,0,dark);
            for(const z of [-.39,0,.39])disk(1.205,.34,z,steel);
            disk(1.13,.07,.58,edge);disk(.95,.09,.6,steel);disk(.68,.1,.61,dark);
            for(let i=0;i<8;i++){
              const a=i*Math.PI/4;
              add(cylinder(.077,.077,.08),dark,.82*Math.cos(a),.82*Math.sin(a),.66*side,half);
            }
          }
          if(g.ripper){
            const count=g.ripper===3?5:3;
            disk(.43,.2,.72,red);
            disk(.28,.22,.76,gold);
            for(let i=0;i<count;i++){
              const a=i*2*Math.PI/count,h=.55+.19*g.ripper;
              const blade=new T.CylinderGeometry(.02,.31,h,3);
              blade.rotateX(side*.43);blade.translate(.12,.28+h*.34,.78*side);
              add(blade,edge,0,0,0,0,0,a);
            }
          }
        });
      }
      return {g,update(state){
        if(plume){plume.visible=state.active>0;plume.scale.x=1+.18*Math.sin(state.active*.7);}
        heat.value=!g.rocket?0:state.active?1:Math.max(0,1-(A.SpecialItems.cooldown(g)*120-state.cool)/36);
      },remove(){
        mounts.forEach(m=>m.parent.remove(m));owned.forEach(geo=>geo.dispose());
      }};
    }
    function updateEquipment(state) {
      const g=state?.gear;
      if(kit&&(kit.g.rocket!==g?.rocket||kit.g.steel!==g?.steel||kit.g.ripper!==g?.ripper)){kit.remove();kit=null;}
      if(!kit&&(g?.rocket||g?.ripper||g?.steel))kit=fit(g);
      kit?.update(state);
    }
    function update(pose, id) {
      if (selected !== id) livery(id);
      group.position.set(pose.x, pose.elevation || 0, pose.y);
      group.rotation.y = -pose.heading;
      group.rotation.z = pose.pitch || 0;
      if(pose.roll!==undefined)group.rotation.set(pose.roll,-pose.heading,pose.pitch||0,"YZX");
      frontWheels.forEach((w) => (w.rotation.y = -(pose.steering || 0)));
      wheels.forEach((w) => (w.rotation.z = -(pose.s || 0) / 1.18));
    }
    model.traverse((node) => {
      if (node.isMesh) node.receiveShadow = true;
    });
    livery("t01");
    return Object.freeze({
      group,
      update(pose, id) {
        updateEquipment(pose.equipment);
        shadow.position.y = .115 - (pose.snow?.air ? pose.elevation : 0);
        update(pose.snow ? { ...pose, steering: pose.snow.wheel } : pose, id);
      },
      dispose() {
        kit?.remove();
        geometries.forEach((g) => g.dispose());
      },
    });
  }
  A.Vehicles3D = Object.freeze({ create });
})();
