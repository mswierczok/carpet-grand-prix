(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    T = globalThis.CGPThree;
  function create(materials) {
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
          diffuseColor.a = 1.0 - (1.0 - contact * 0.84) * (1.0 - projected * 0.52);`);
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
      hub = materials.lit("#aea99f", null, { specular: "#797979", shininess: 28 }),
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
        if (x > 0) frontWheels.push(pivot);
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
    function update(pose, id) {
      if (selected !== id) livery(id);
      group.position.set(pose.x, pose.elevation || 0, pose.y);
      group.rotation.y = -pose.heading;
      group.rotation.z = pose.pitch || 0;
      frontWheels.forEach((w) => (w.rotation.y = -(pose.steering || 0)));
      wheels.forEach((w) => (w.rotation.z = -(pose.s || 0) / 1.18));
    }
    model.traverse((node) => {
      if (node.isMesh) node.receiveShadow = true;
    });
    livery("t01");
    return Object.freeze({
      group,
      update,
      dispose() {
        geometries.forEach((g) => g.dispose());
      },
    });
  }
  A.Vehicles3D = Object.freeze({ create });
})();
