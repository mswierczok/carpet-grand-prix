(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    T = globalThis.CGPThree;
  // Static, material-batched toy parts. No renderer/scene state enters the simulation.
  function create(materials, maps) {
    const sources = new Map(),
      geometries = [],
      shadows = [];
    // One static material pass for painted, wooden and fabric parts. A per-face
    // selector chooses textures. The light and shadow pass uses the actual normals.
    const surfaceMaterial = materials.lit("#ffffff", maps.wood, {
      vertexColors: true,
    });
    surfaceMaterial.onBeforeCompile = (shader) => {
      materials.daylight(shader);
      shader.fragmentShader=shader.fragmentShader.replace("#include <opaque_fragment>",`
        #if NUM_DIR_LIGHTS > 0 && defined(USE_SHADOWMAP)
          if(vCgpSurface>2.5){
            vec3 lightDir=directionalLights[0].direction;
            float back=max(0.,dot(-normal,lightDir));
            float forwardScatter=pow(max(0.,dot(normalize(vViewPosition),-lightDir)),4.);
            outgoingLight+=diffuseColor.rgb*vec3(1.,.86,.45)*directionalLights[0].color*
              back*(.11+.28*forwardScatter);
          }
        #endif
        #include <opaque_fragment>`);
      shader.uniforms.cgpCloth = { value: maps.cloth };
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute float cgpSurface; varying float vCgpSurface;",
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvCgpSurface = cgpSurface;",
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          "#include <common>\nuniform sampler2D cgpCloth; varying float vCgpSurface;",
        )
        .replace(
          "#include <map_fragment>",
          `
          vec4 cgpTexel = vec4(1.0);
          if (vCgpSurface > 1.5) cgpTexel = texture2D(cgpCloth, vMapUv);
          else if (vCgpSurface > 0.5) cgpTexel = texture2D(map, vMapUv);
          diffuseColor *= cgpTexel;
          // Contact darkening at the feet of furniture, posts and walls.
          float height = cameraPosition.y - (vec4(vViewPosition, 0.0) * viewMatrix).y;
          diffuseColor.rgb *= mix(0.61, 1.0, smoothstep(0.0, 9.0, height));

        `,
        );
    };
    surfaceMaterial.customProgramCacheKey = () => "cgp-static-surfaces-1";
    const finishes = {
      surface: surfaceMaterial,
      carpet: materials.lit("#ffffff", maps.carpet, {
        specular: "#111111",
        vertexColors: true,
      }),
      laminate: materials.lit("#ffffff", maps.laminate, {
        specular: "#45413c",
        vertexColors: true,
      }),
      label: materials.basic("#ffffff", {
        map: maps.labels,
        side: T.DoubleSide,
      }),
      light: materials.basic("#ffffff", { vertexColors: true }),
      shadow: materials.basic("#ffffff", {
        map: maps.shadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.52,
      }),
    };
    function source(key, factory) {
      if (!sources.has(key)) sources.set(key, factory());
      return sources.get(key);
    }
    function roundedBox(w, h, d) {
      return source(`box:${w}:${h}:${d}`, () => {
        const segments = Math.min(w, h, d) <= 2 ? 1 : 2;
        const g = new T.BoxGeometry(w, h, d, segments, segments, segments),
          p = g.attributes.position,
          r = Math.min(0.38, w * 0.12, h * 0.12, d * 0.12),
          core = [w / 2 - r, h / 2 - r, d / 2 - r];
        for (let i = 0; i < p.count; i++) {
          const v = new T.Vector3(p.getX(i), p.getY(i), p.getZ(i)),
            c = new T.Vector3(
              Math.max(-core[0], Math.min(core[0], v.x)),
              Math.max(-core[1], Math.min(core[1], v.y)),
              Math.max(-core[2], Math.min(core[2], v.z)),
            );
          v.sub(c).normalize().multiplyScalar(r).add(c);
          p.setXYZ(i, v.x, v.y, v.z);
        }
        g.computeVertexNormals();
        return g;
      });
    }
    function object(name, at = { x: 0, y: 0, ang: 0 }) {
      const group = new T.Group(),
        batches = new Map();
      let frame = new T.Group().matrix,
        detailed = false;
      group.name = name;
      group.position.set(at.x, 0, at.y);
      group.rotation.y = -(at.ang || 0);
      function append(g, kind, color) {
        const mergedKind = ["wood", "cloth", "plain","leaf"].includes(kind)
          ? "surface"
          : kind;
        const key = (detailed ? "detail:" : "") + mergedKind;
        const b = batches.get(key) || {
          position: [],
          normal: [],
          uv: [],
          color: [],
          cgpSurface: [],
        };
        batches.set(key, b);
        const c = new T.Color(color),
          p = g.attributes.position,
          n = g.attributes.normal,
          u = g.attributes.uv,
          sourceColor = g.attributes.color;
        for (let i = 0; i < p.count; i++) {
          b.position.push(p.getX(i), p.getY(i), p.getZ(i));
          b.cgpSurface.push(kind==="leaf"?3:kind === "wood" ? 1 : kind === "cloth" ? 2 : 0);
          b.normal.push(n.getX(i), n.getY(i), n.getZ(i));
          b.uv.push(u?.getX(i) || 0, u?.getY(i) || 0);
          b.color.push(
            c.r * (sourceColor?.getX(i) ?? 1),
            c.g * (sourceColor?.getY(i) ?? 1),
            c.b * (sourceColor?.getZ(i) ?? 1),
          );
        }
      }
      function part(
        geometry,
        color,
        position = [0, 0, 0],
        scale = [1, 1, 1],
        rotation = [0, 0, 0],
        kind = "plain",
      ) {
        const g = geometry.index ? geometry.toNonIndexed() : geometry.clone(),
          m = new T.Mesh();
        m.position.set(...position);
        m.scale.set(...scale);
        m.rotation.set(...rotation);
        m.updateMatrix();
        g.applyMatrix4(m.matrix);
        g.applyMatrix4(frame);
        append(g, kind, color);
        g.dispose();
      }
      function box(
        position,
        size,
        color,
        rotation = [0, 0, 0],
        kind = "wood",
      ) {
        part(
          roundedBox(...size),
          color,
          position,
          [1, 1, 1],
          rotation,
          kind,
        );
      }
      function block(
        position,
        size,
        color,
        rotation = [0, 0, 0],
        kind = "wood",
      ) {
        part(
          source(`block:${size}`, () => new T.BoxGeometry(...size)),
          color,
          position,
          [1, 1, 1],
          rotation,
          kind,
        );
      }
      function ball(
        position,
        size,
        color,
        kind = "cloth",
        rotation = [0, 0, 0],
      ) {
        const small = Math.min(...size) < 2;
        part(
          source(
            small ? "small-sphere" : "sphere",
            () => new T.SphereGeometry(1, small ? 8 : 12, small ? 6 : 8),
          ),
          color,
          position,
          size,
          rotation,
          kind,
        );
      }
      function cylinder(
        position,
        radii,
        length,
        color,
        rotation = [0, 0, 0],
        kind = "wood",
      ) {
        const segments = Math.max(...radii) < 2.5 ? 8 : 16;
        part(
          source(
            `cylinder:${radii}:${length}`,
            () =>
              new T.CylinderGeometry(radii[0], radii[1], length, segments, 1),
          ),
          color,
          position,
          [1, 1, 1],
          rotation,
          kind,
        );
      }
      function label(index, position, size, rotation = [0, 0, 0]) {
        const g = new T.PlaneGeometry(...size),
          uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++)
          uv.setY(
            i,
            ((maps.labelRows || 8) - 1 - index + uv.getY(i)) /
              (maps.labelRows || 8),
          );
        part(g, "#ffffff", position, [1, 1, 1], rotation, "label", 0);
        g.dispose();
      }
      function shadow(position, size, angle = 0, height = 0.025) {
        const heading = at.ang || 0;
        const dx =
          (5 * Math.cos(heading) + 3 * Math.sin(heading)) / group.scale.x;
        const dz =
          (-5 * Math.sin(heading) + 3 * Math.cos(heading)) / group.scale.z;
        part(
          source("plane", () => new T.PlaneGeometry(1, 1)),
          "#ffffff",
          [position[0] + dx, height, position[1] + dz],
          [size[0], size[1], 1],
          [-Math.PI / 2, 0, angle],
          "shadow",
          0,
        );
      }
      function flat(position, size, color, heading = 0) {
        part(
          source("plane", () => new T.PlaneGeometry(1, 1)),
          color,
          position,
          [size[0], size[1], 1],
          [-Math.PI / 2, 0, -heading],
          "plain",
          0,
        );
      }
      function decal(position, size, color, rotation = [0, 0, 0]) {
        part(
          source("plane", () => new T.PlaneGeometry(1, 1)),
          color,
          position,
          [size[0], size[1], 1],
          rotation,
          "plain",
          0,
        );
      }
      function finish() {
        for (const [key, b] of batches) {
          const kind = key.replace("detail:", "");
          const g = new T.BufferGeometry();
          for (const [key, size] of [
            ["position", 3],
            ["normal", 3],
            ["uv", 2],
            ["color", 3],
            ["cgpSurface", 1],
          ])
            g.setAttribute(key, new T.Float32BufferAttribute(b[key], size));
          g.computeBoundingSphere();
          geometries.push(g);
          const mesh = new T.Mesh(g, finishes[kind]);
          // Let light enter the room. Only solid props occlude the light.
          mesh.castShadow = key === "surface" && !name.startsWith("master-")
            && !name.endsWith("-platform");
          mesh.userData.environmentDetail = key.startsWith("detail:");
          group.add(mesh);
          if (kind === "shadow") {
            group.updateMatrix();
            g.applyMatrix4(group.matrix);
            shadows.push(g);
            group.remove(group.children.at(-1));
          }
        }
        batches.clear();
        return group;
      }
      function withTransform(position, scale, rotation, build) {
        const previous = frame,
          transform = new T.Group();
        transform.position.set(...position);
        transform.scale.set(...scale);
        transform.rotation.set(...rotation);
        transform.updateMatrix();
        frame = previous.clone().multiply(transform.matrix);
        try {
          build(api);
        } finally {
          frame = previous;
        }
      }
      const api = {
        group,
        withTransform,
        detail(build) {
          const old = detailed;
          detailed = true;
          try {
            build(api);
          } finally {
            detailed = old;
          }
        },
        part,
        box,
        block,
        ball,
        cylinder,
        label,
        shadow,
        flat,
        decal,
        finish,
      };
      return api;
    }
    // Read the bend from the centreline. All boards share two batches and
    // sit beyond the rails, including near other stretches and pit entrances.
    function tracksideBoards(surface, layout, room) {
      const boards = object("trackside-boards");
      const reserved = [...layout.objects, ...(layout.passages || []), ...(room?.furniture || [])];
      for (let s = 28; s < surface.g.len; s += 28) {
        const angle = surface.at(s + 17).ang - surface.at(s - 17).ang;
        const turn = Math.atan2(Math.sin(angle), Math.cos(angle));
        const corner = Math.abs(turn) >= 0.41;
        // Leave the start and pit lane legible. Fill only occasional open
        // stretches on the straights, never a bridge or its ramps.
        if (!corner && (s % 140 !== 0 || Math.abs(turn) > 0.12)) continue;
        if (surface.bridge && [-12, 0, 12].some(d => surface.bridge.heightAt(s + d) > 0)) continue;
        const side = corner ? Math.sign(turn) : (s % 280 ? 1 : -1);
        const point = surface.at(s, -side * (surface.outerRadius + 8));
        if (reserved.some(({ at, w, d }) => {
          const dx = at.x - point.x, dz = at.y - point.y;
          const c = Math.cos(at.ang), sn = Math.sin(at.ang);
          return Math.abs(dx * c + dz * sn) < w / 2 + 11 &&
            Math.abs(dz * c - dx * sn) < d / 2 + 11;
        }) || layout.clearance(point, 21, 2) < 4) continue;
        reserved.push({ at: point, w: 21, d: 2 });
        const angleY = -point.ang + (side < 0 ? Math.PI : 0);
        boards.withTransform([point.x, 0, point.y], [1, 1, 1], [0, angleY, 0], () => {
          boards.block([0, 3.65, 0], [20.4, 3.65, 0.65], "#334150", [0,0,0], "plain");
          for (const x of [-7, 7])
            boards.block([x, 1.65, -0.24], [0.8, 3.3, 0.78], "#b98e62");
          const row = corner ? (side < 0 ? 12 : 13) : (side < 0 ? 14 : 15);
          boards.label(row, [0, 3.65, 0.36], [20, 3.2]);
        });
      }
      const sites=A.CountryDetails.plan(surface,layout,room,reserved);
      const scenery=object("country-details");
      A.CountryDetails.add(scenery,sites);
      const models=scenery.finish();
      models.userData.sites=sites;
      for(const mesh of models.children)mesh.castShadow=true;
      finishes.light.color.setRGB(2.5,2.5,2.5);
      const group=boards.finish();
      group.add(models);
      return group;
    }
    function finishShadows() {
      const g = new T.BufferGeometry();
      for (const [key, size] of [
        ["position", 3],
        ["normal", 3],
        ["uv", 2],
      ]) {
        const values = [];
        for (const source of shadows)
          values.push(...source.attributes[key].array);
        g.setAttribute(key, new T.Float32BufferAttribute(values, size));
      }
      g.computeBoundingSphere();
      geometries.push(g);
      return new T.Mesh(g, finishes.shadow);
    }
    return Object.freeze({
      object,
      tracksideBoards,
      finishShadows,
      dispose() {
        geometries.forEach((g) => g.dispose());
        sources.forEach((g) => g.dispose());
      },
    });
  }
  function updateVisibility(instances, camera, overview) {
    for (const { spec, node } of instances) {
      const dx = camera.position.x - spec.at.x,
        dz = camera.position.z - spec.at.y,
        x = dx * Math.cos(spec.at.ang) + dz * Math.sin(spec.at.ang),
        z = -dx * Math.sin(spec.at.ang) + dz * Math.cos(spec.at.ang),
        y = camera.position.y;
      for (const child of node.children)
        if (child.userData.environmentDetail)
          child.visible =
            overview || Math.hypot(dx, dz) < (spec.detailDistance || 380);
      const solids = spec.solids || [
        [-spec.w / 2, spec.w / 2, -spec.d / 2, spec.d / 2, 0, spec.h],
      ];
      node.visible =
        overview ||
        !solids.some(
          (b) =>
            x > b[0] - 2 &&
            x < b[1] + 2 &&
            z > b[2] - 2 &&
            z < b[3] + 2 &&
            y > b[4] - 2 &&
            y < b[5] + 2,
        );
    }
  }
  A.IllustratedKit3D = Object.freeze({ create, updateVisibility });
})();
