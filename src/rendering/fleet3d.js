(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    T = globalThis.CGPThree;
  // Opponents reuse the actual player model and liveries. Bake its static parts
  // into a few material batches; do not render 12 complete articulated trees.
  function create(template, materials, articulated = false) {
    const group = new T.Group(),
      cache = new Map(),
      geometries = [];
    function bake(id) {
      template.update({ x: 0, y: 0, heading: 0, steering: 0, s: 0 }, id);
      template.group.updateMatrixWorld(true);
      const batches = new Map();
      template.group.traverse((node) => {
        if (!node.isMesh) return;
        const source = node.geometry.index
          ? node.geometry.toNonIndexed()
          : node.geometry.clone();
        source.applyMatrix4(node.matrixWorld);
        const ranges = Array.isArray(node.material)
          ? source.groups
          : [
              {
                start: 0,
                count: source.attributes.position.count,
                materialIndex: 0,
              },
            ];
        for (const range of ranges) {
          const m = Array.isArray(node.material)
              ? node.material[range.materialIndex]
              : node.material,
            key = [
              !!m.isMeshPhongMaterial,
              !!m.userData.lacquer,
              m.side,
              m.map?.uuid || "",
              m.transparent,
              m.depthWrite,
            ].join(":"),
            b = batches.get(key) || {
              original: m,
              axle: [],
              position: [],
              normal: [],
              uv: [],
              color: [],
            };
          batches.set(key, b);
          const pos = source.attributes.position,
            normal = source.attributes.normal,
            uv = source.attributes.uv;
          for (let i = range.start; i < range.start + range.count; i++) {
            if (articulated) b.axle.push(node.userData.axle?.x || 0, node.userData.axle?.z || 0);
            b.position.push(pos.getX(i), pos.getY(i), pos.getZ(i));
            b.normal.push(normal.getX(i), normal.getY(i), normal.getZ(i));
            b.uv.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
            b.color.push(m.color.r, m.color.g, m.color.b);
          }
        }
        source.dispose();
      });
      const model = new T.Group();
      const angle = model.userData.angle = { value: 0 };
      model.name = "opponent-" + id;
      for (const b of batches.values()) {
        const geometry = new T.BufferGeometry();
        for (const [name, itemSize] of [
          ["position", 3],
          ["normal", 3],
          ["uv", 2],
          ["color", 3],
        ])
          geometry.setAttribute(
            name,
            new T.Float32BufferAttribute(b[name], itemSize),
          );
        geometry.computeBoundingSphere();
        geometries.push(geometry);
        const m = b.original,
          options = {
            vertexColors: true,
            side: m.side,
            transparent: m.transparent,
            opacity: m.opacity,
            depthWrite: m.depthWrite,
          };
        // Preserve the shared shadow shader, clearcoat and tread response.
        const material = m.transparent ? m
          : m.userData.lacquer ? materials.lacquer("#ffffff", m.map, options)
          : m.isMeshPhongMaterial ? materials.lit("#ffffff", m.map, {
              ...options, specular: m.specular, shininess: m.shininess,
            })
          : materials.basic("#ffffff", { ...options, map: m.map });
        // Rotate the two front wheels inside their existing opaque batches.
        if (b.axle.some(Boolean)) {
          geometry.setAttribute("axle", new T.Float32BufferAttribute(b.axle, 2));
          const base = material.onBeforeCompile, key = material.customProgramCacheKey();
          material.customProgramCacheKey = () => key + "-snow-axle";
          material.onBeforeCompile = shader => {
            base.call(material, shader);
            shader.uniforms.wheelAngle = angle;
            shader.vertexShader = `attribute vec2 axle;
              uniform float wheelAngle;
              mat2 axleRotation(){
                float a = axle.x == 0. ? 0. : wheelAngle;
                return mat2(cos(a),sin(a),-sin(a),cos(a));
              }
            ` + shader.vertexShader.replace("#include <beginnormal_vertex>",
              "$&\nobjectNormal.xz = axleRotation() * objectNormal.xz;")
              .replace("#include <begin_vertex>",
              "$&\ntransformed.xz = axle + axleRotation() * (transformed.xz - axle);");
          };
        }
        const mesh = new T.Mesh(geometry, material);
        mesh.receiveShadow = !!m.isMeshPhongMaterial;
        model.add(mesh);
      }
      cache.set(id, model);
      group.add(model);
      return model;
    }
    function update(entries) {
      for (const model of cache.values()) model.visible = false;
      for (const entry of entries) {
        if (entry.player) continue;
        const model = cache.get(entry.teamId) || bake(entry.teamId);
        model.visible = true;
        model.position.set(
          entry.visual.x,
          entry.visual.elevation || 0,
          entry.visual.y,
        );
        model.rotation.y = -entry.visual.heading;
        model.rotation.z = entry.visual.pitch || 0;
        if(entry.visual.roll!==undefined)model.rotation.set(entry.visual.roll,-entry.visual.heading,entry.visual.pitch||0,"YZX");
      }
    }
    return Object.freeze({
      group,
      update(entries) {
        update(entries);
        if (articulated) for (const entry of entries) {
          if (!entry.player) cache.get(entry.teamId).userData.angle.value = entry.visual.snow?.wheel || 0;
        }
      },
      dispose() {
        geometries.forEach((g) => g.dispose());
      },
    });
  }
  A.Fleet3D = Object.freeze({ create });
})();
