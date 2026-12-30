(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    T = globalThis.CGPThree;
  // Union of segment strips and round joins, matching distance-to-polyline physics.
  function roadGeometry(surface, radius, height = 0.06) {
    const positions = [],
      uv = [],
      course = [],
      pts = surface.g.pts;
    const fork=surface.fork?.cellar?surface.fork:null;
    function triangle(a, b, c) {
      // The joint vertices are shared. Only narrow the segment inside the fork.
      const divided=fork && (a.s+b.s+c.s)/3>fork.from && (a.s+b.s+c.s)/3<fork.to;
      if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0)
        [b, c] = [c, b];
      for (const p of [a, b, c]) {
        if(surface.bank){
          positions.push(p.x,height+(p.elevation||0)+p.lane*surface.bank.slope(p.s),p.y);
        }else if(divided && p.lane>0){
          // Keep the shoulder and painted edge out of the diverging lane.
          const c=surface.at(p.s);
          const edge=radius===surface.roadRadius?surface.radiusAt(p.s):radius;
          const k=Math.min(edge,surface.fork.limitAt(p.s))/radius;
          positions.push(c.x+(p.x-c.x)*k,height+(p.elevation||0),c.y+(p.y-c.y)*k);
        }else if(surface.radiusAt && radius===surface.roadRadius){
          const c=surface.at(p.s),k=surface.radiusAt(p.s)/radius;
          positions.push(c.x+(p.x-c.x)*k,height+(p.elevation||0),c.y+(p.y-c.y)*k);
        }else positions.push(p.x, height + (p.elevation || 0), p.y);
        uv.push(p.x / 9, p.y / 9);
        course.push(p.s, p.lane);
      }
    }
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i],
        b = pts[(i + 1) % pts.length],
        len = Math.hypot(b.x - a.x, b.y - a.y),
        nx = (-(b.y - a.y) / len) * radius,
        ny = ((b.x - a.x) / len) * radius;
      const elevationA = surface.bridge?.heightAt(surface.g.cum[i]) || 0,
        elevationB = surface.bridge?.heightAt(surface.g.cum[i + 1]) || 0,
        al = { s: surface.g.cum[i], lane: -radius, x: a.x - nx, y: a.y - ny, elevation: elevationA },
        ar = { s: surface.g.cum[i], lane: radius, x: a.x + nx, y: a.y + ny, elevation: elevationA },
        bl = { s: surface.g.cum[i + 1], lane: -radius, x: b.x - nx, y: b.y - ny, elevation: elevationB },
        br = { s: surface.g.cum[i + 1], lane: radius, x: b.x + nx, y: b.y + ny, elevation: elevationB };
      triangle(al, ar, br);
      triangle(al, br, bl);
      const prev = pts[(i - 1 + pts.length) % pts.length],
        incoming = Math.atan2(a.y - prev.y, a.x - prev.x),
        outgoing = Math.atan2(b.y - a.y, b.x - a.x);
      const turn = Math.atan2(
        Math.sin(outgoing - incoming),
        Math.cos(outgoing - incoming),
      );
      if (Math.abs(turn) > 1e-6) {
        const start = incoming - (Math.sign(turn) * Math.PI) / 2,
          steps = Math.ceil(Math.abs(turn) / (Math.PI / 24));
        for (let j = 0; j < steps; j++) {
          const angle = start + (turn * j) / steps,
            next = start + (turn * (j + 1)) / steps;
          triangle(
            { ...a, elevation: elevationA, s: surface.g.cum[i], lane: 0 },
            {
              x: a.x + Math.cos(next) * radius,
              y: a.y + Math.sin(next) * radius,
              elevation: elevationA,
              s: surface.g.cum[i],
              lane: -Math.sign(turn) * radius,
            },
            {
              x: a.x + Math.cos(angle) * radius,
              y: a.y + Math.sin(angle) * radius,
              elevation: elevationA,
              s: surface.g.cum[i],
              lane: -Math.sign(turn) * radius,
            },
          );
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.setAttribute("course", new T.Float32BufferAttribute(course, 2));
    g.computeVertexNormals();
    return g;
  }
  // Printed asphalt over the local floor textile. Keep the original world UVs
  // and use distance along/across the actual segments for paint and rubber.
  function pavement(materials, base, grain, surface, pit = false) {
    const m = materials.lit("#ffffff", base, {
      shininess: 11,
      specular: "#32353a",
    });
    m.customProgramCacheKey = () => "cgp-pavement-" + pit;
    m.onBeforeCompile = (shader) => {
      materials.daylight(shader);
      shader.uniforms.aggregate = { value: grain };
      shader.uniforms.band = { value: surface.roadRadius };
      shader.uniforms.frequency = {
        value: Math.round(surface.g.len / 7.5) / surface.g.len,
      };
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>
          attribute vec2 course;
          varying vec2 vCourse;
          varying vec2 vRoadPosition;`)
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          vRoadPosition = position.xz;
          vCourse = ${pit ? "vec2(0.0)" : "course"};`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
          uniform sampler2D aggregate;
          uniform float band;
          uniform float frequency;
          varying vec2 vCourse;
          varying vec2 vRoadPosition;`)
        .replace("#include <map_fragment>", `
          float grit = texture2D(aggregate, vRoadPosition / 15.0).r - 0.235;
          float fleck = texture2D(aggregate, vRoadPosition / 123.0).r - 0.235;
          vec3 road = vec3(0.132, 0.143, 0.161);
          float lane = abs(vCourse.y);
          float rim = band - lane;
          // Keep the rasterizer's depth for each MSAA sample. Replacing it
          // with the pixel centre's depth lets the underlying floor show
          // through in horizontal bands as the camera moves.
          float aa = clamp(fwidth(rim), 0.028, 0.45);
          float rubber = 1.0 - smoothstep(0.20, 1.55, abs(lane - 2.1 + fleck * 0.24));
          road *= 1.0 - 0.14 * rubber;
          // Worn enamel kerbs and white edge stripe, antialiased in screen space.
          float phase = vCourse.x * frequency;
          float rib = smoothstep(-0.06, 0.06, sin(phase * 6.2831853));
          vec3 kerb = mix(vec3(0.82, 0.77, 0.66), vec3(0.66, 0.034, 0.021), rib);
          kerb *= 0.84 + 0.16 * sin(phase * 12.56637);
          road = mix(kerb, road, smoothstep(1.48 - aa, 1.48 + aa, rim));
          float edge = 1.0 - smoothstep(0.17 - aa, 0.17 + aa, abs(rim - 1.97));
          road = mix(road, vec3(0.9, 0.86, 0.78), edge);
          road *= 1.0 + grit * 0.98 + fleck * 0.33;
          diffuseColor.rgb *= road * (0.89 + texture2D(map, vMapUv).rgb * 0.22);
        `);
    };
    return m;
  }
  // Fill the sides of raised roads down to the mat. Keep bridge openings
  // explicit, independent of the driveable surface and collision contours.
  function embankment(surface, ranges, flare) {
    const positions=[],uv=[];
    for(const [from,to] of ranges)for(const side of [-1,1]){
      const steps=Math.ceil(Math.abs(to-from)/5);
      let last;
      for(let i=0;i<=steps;i++){
        const s=from+(to-from)*i/steps;
        const h=surface.bridge.heightAt(s)+side*(surface.outerRadius-.5)*(surface.bank?.slope(s)||0);
        const top=surface.at(s,side*(surface.outerRadius-.5));
        const foot=surface.at(s,side*(surface.outerRadius+flare*h));
        const row=[[top.x,h,top.y],[foot.x,-.15,foot.y]];
        if(last)for(const p of [last[0],last[1],row[0],row[0],last[1],row[1]]){
          positions.push(...p);
          uv.push((p[0]+p[2])/18,p[1]/12);
        }
        last=row;
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    g.computeVertexNormals();
    return g;
  }
  A.Terrain3D = Object.freeze({ embankment });
  function boundaryGeometry(surface, height = 0.035) {
    if (!surface.boundary) throw Error("Geschlossene Streckengrenzen fehlen.");
    if (surface.bridge)
      return roadGeometry(surface, surface.outerRadius, height);
    const positions = [],
      uv = [];
    for (const polygon of surface.boundary.polygons) {
      const rings = polygon.map((r) =>
          r.slice(0, -1).map((p) => new T.Vector2(p[0], p[1])),
        ),
        vertices = rings.flat();
      for (const face of T.ShapeUtils.triangulateShape(
        rings[0],
        rings.slice(1),
      )) {
        let [a, b, c] = face.map((i) => vertices[i]);
        if ((b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x) > 0)
          [b, c] = [c, b];
        for (const p of [a, b, c]) {
          positions.push(p.x, height, p.y);
          uv.push(p.x / 9, p.y / 9);
        }
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  }
  function boundaryCurve(ring, height = 0.77, closed = true) {
    const points = (closed ? ring.slice(0, -1) : ring).map(
      (p) => new T.Vector3(p[0], height + (p[2] || 0), p[1]),
    );
    const parameter = (t) =>
      closed
        ? (((t % 1) + 1) % 1) * points.length
        : Math.max(0, Math.min(1, t)) * (points.length - 1);
    class PolygonCurve extends T.Curve {
      getPoint(t, target = new T.Vector3()) {
        const u = parameter(t),
          i = closed
            ? Math.floor(u)
            : Math.min(points.length - 2, Math.floor(u)),
          f = u - i;
        return target
          .copy(points[i % points.length])
          .lerp(points[(i + 1) % points.length], f);
      }
      getPointAt(t, target) {
        return this.getPoint(t, target);
      }
      getTangentAt(t, target = new T.Vector3()) {
        const n = points.length,
          u = parameter(t),
          rounded = Math.round(u),
          i = Math.abs(u - rounded) < 1e-7 ? rounded % n : Math.floor(u);
        if (Math.abs(u - rounded) < 1e-7) {
          const before = closed ? (i + n - 1) % n : Math.max(0, rounded - 1),
            after = closed ? (i + 1) % n : Math.min(n - 1, rounded + 1);
          target.copy(points[after]).sub(points[before]);
        } else target.copy(points[(i + 1) % n]).sub(points[i]);
        if (target.lengthSq() < 1e-12)
          target.copy(points[(i + 1) % n]).sub(points[i]);
        return target.normalize();
      }
    }
    return new PolygonCurve();
  }
  function create(surface, materials) {
    if (surface.id === "bahrain" && A.Bahrain3D)
      return A.Bahrain3D.create(surface, materials);
    if (A.TrackEnvironments?.get(surface.id) && A.CalendarWorld3D)
      return A.CalendarWorld3D.create(surface, materials);
    const group = new T.Group(),
      geometries = [],
      disposables = [],
      g = surface.g;
    const geometry = (value) => {
      geometries.push(value);
      return value;
    };
    function mesh(geom, material, x = 0, y = 0, z = 0) {
      const m = new T.Mesh(geom, material);
      m.position.set(x, y, z);
      group.add(m);
      return m;
    }
    const ground = mesh(
      geometry(new T.PlaneGeometry(2700, 2700)),
      materials.basic("#c4b99e", { map: materials.maps.carpet }),
      590,
      0,
      374,
    );
    ground.rotation.x = -Math.PI / 2;
    ground.geometry.attributes.uv.array.forEach((v, i, a) => (a[i] = v * 300));
    mesh(
      geometry(boundaryGeometry(surface)),
      materials.basic("#9e9378", { map: materials.maps.carpet }),
    );
    mesh(
      geometry(roadGeometry(surface, surface.roadRadius, 0.07)),
      materials.basic("#f9efd6", { map: materials.maps.carpet }),
    );
    if (surface.bridge)
      mesh(
        geometry(roadGeometry(surface, surface.outerRadius, -0.8)),
        materials.basic("#796447", { side: T.DoubleSide }),
      );
    const ropeCanvas = document.createElement("canvas");
    ropeCanvas.width = 128;
    ropeCanvas.height = 32;
    const rc = ropeCanvas.getContext("2d");
    rc.fillStyle = "#c5ad7e";
    rc.fillRect(0, 0, 128, 32);
    rc.lineWidth = 9;
    for (let i = -1; i < 6; i++) {
      rc.strokeStyle = "#f8e3b3";
      rc.beginPath();
      rc.moveTo(i * 32, 0);
      rc.lineTo(i * 32 + 18, 32);
      rc.stroke();
      rc.strokeStyle = "#927e57";
      rc.lineWidth = 2;
      rc.stroke();
      rc.lineWidth = 9;
    }
    const ropeMap = materials.canvasTexture(ropeCanvas);
    ropeMap.wrapS = T.RepeatWrapping;
    ropeMap.repeat.set(280, 1);
    const yarn = materials.lit("#f5e4bd", ropeMap);
    const rails = surface.bridge
      ? surface.boundary.rails
      : surface.boundary.loops.map((points) => ({ points, closed: true }));
    for (const { points, closed } of rails)
      mesh(
        geometry(
          new T.TubeGeometry(
            boundaryCurve(points, 0.77, closed),
            points.length - 1,
            surface.boundary.railRadius,
            6,
            closed,
          ),
        ),
        yarn,
      );
    for (const { points } of surface.boundary.dividers)
      mesh(
        geometry(
          new T.TubeGeometry(
            boundaryCurve(points, 0.77, false),
            points.length - 1,
            surface.boundary.railRadius,
            6,
            false,
          ),
        ),
        yarn,
      );
    const checker = document.createElement("canvas");
    checker.width = 32;
    checker.height = 256;
    const c = checker.getContext("2d");
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 2; x++) {
        c.fillStyle = (x + y) % 2 ? "#25323b" : "#fff0d3";
        c.fillRect(x * 16, y * 16, 16, 16);
      }
    const stripe = surface.at(0),
      finish = mesh(
        geometry(
          new T.PlaneGeometry(
            2,
            (surface.outerRadius - surface.boundary.railRadius) * 2,
          ),
        ),
        materials.basic("#ffffff", { map: materials.canvasTexture(checker) }),
        stripe.x,
        0.095,
        stripe.y,
      );
    finish.rotation.set(-Math.PI / 2, 0, 0);
    finish.rotation.z = -stripe.ang;
    const wood = materials.lit("#d6aa6d", materials.maps.wood),
      ink = materials.basic("#26313a");
    function box(x, y, z, sx, sy, sz, material, rotation = 0, outline = true) {
      const m = mesh(
        geometry(new T.BoxGeometry(sx, sy, sz)),
        material,
        x,
        y,
        z,
      );
      m.rotation.y = rotation;
      if (outline) {
        const lines = new T.LineSegments(
          geometry(new T.EdgesGeometry(m.geometry)),
          new T.LineBasicMaterial({ color: "#40362c" }),
        );
        disposables.push(lines.material);
        m.add(lines);
      }
      return m;
    }
    // Props never enter the driving corridor, including nearby arms of the circuit.
    function free(p, r) {
      return (
        surface.project({ x: p.x, y: p.y }).distance >
        surface.outerRadius + r + 3
      );
    }
    for (const b of surface.bridge?.specs || [])
      for (const end of [-1, 1])
        for (const side of [-1, 1]) {
          const p = surface.at(
            b.center + end * (b.plateau - 4),
            side * (surface.outerRadius + 8),
          );
          if (free(p, 2))
            box(p.x, (b.height - 1) / 2, p.y, 3, b.height - 1, 3, wood, -p.ang);
        }
    const blockColors = ["#3d8181", "#b95e48", "#d1a247", "#516a82"];
    for (let i = 0; i < 24; i++) {
      const s = ((i + 0.45) * g.len) / 24,
        side = i % 2 ? 1 : -1,
        p = surface.at(s, side * (surface.outerRadius + 24 + (i % 3) * 7));
      if (!free(p, 10)) continue;
      box(
        p.x,
        3.5,
        p.y,
        8,
        7,
        8,
        materials.lit(blockColors[i % 4], materials.maps.wood),
        i * 0.73,
      );
      if (i % 3 === 0) box(p.x + 1, 9, p.y, 6, 4, 6, wood, i * 0.73);
    }
    const paperCanvas = document.createElement("canvas");
    paperCanvas.width = 256;
    paperCanvas.height = 128;
    const pc = paperCanvas.getContext("2d");
    pc.fillStyle = "#f3e2bc";
    pc.fillRect(0, 0, 256, 128);
    pc.strokeStyle = "#45392c";
    pc.lineWidth = 7;
    pc.strokeRect(3, 3, 250, 122);
    pc.fillStyle = "#b85d44";
    pc.beginPath();
    pc.moveTo(43, 52);
    pc.lineTo(139, 52);
    pc.lineTo(139, 24);
    pc.lineTo(205, 64);
    pc.lineTo(139, 104);
    pc.lineTo(139, 76);
    pc.lineTo(43, 76);
    pc.closePath();
    pc.fill();
    const board = materials.basic("#ffffff", {
      map: materials.canvasTexture(paperCanvas),
      side: T.DoubleSide,
    });
    for (const index of [3, 6, 10, 14, 18, 22, 26, 30]) {
      const gate = surface.gates[index];
      let p = surface.at(gate.s, surface.outerRadius + 9);
      if (!free(p, 3)) p = surface.at(gate.s, -surface.outerRadius - 9);
      if (!free(p, 3)) continue;
      box(p.x, 2.3, p.y, 0.6, 4.6, 0.6, wood, 0, false);
      const sign = mesh(
        geometry(new T.PlaneGeometry(9, 4.5)),
        board,
        p.x,
        5,
        p.y,
      );
      sign.rotation.y = -gate.ang;
    }
    // Wooden desk edge and room blocks frame the toy-scale world beyond the track.
    const xs = g.pts.map((p) => p.x),
      zs = g.pts.map((p) => p.y),
      minX = Math.min(...xs),
      maxX = Math.max(...xs),
      minZ = Math.min(...zs),
      maxZ = Math.max(...zs);
    box(
      (minX + maxX) / 2,
      20,
      minZ - 100,
      maxX - minX + 240,
      40,
      18,
      wood,
      0,
      false,
    );
    box(
      maxX + 115,
      18,
      (minZ + maxZ) / 2,
      18,
      36,
      maxZ - minZ + 150,
      materials.lit("#516272", materials.maps.wood),
      0,
      false,
    );
    const bannerCanvas = document.createElement("canvas");
    bannerCanvas.width = 512;
    bannerCanvas.height = 128;
    const bc = bannerCanvas.getContext("2d");
    bc.fillStyle = "#ecdfc4";
    bc.fillRect(0, 0, 512, 128);
    bc.strokeStyle = "#26323a";
    bc.lineWidth = 12;
    bc.strokeRect(6, 6, 500, 116);
    bc.fillStyle = "#304b55";
    bc.font = "900 45px system-ui";
    bc.textAlign = "center";
    bc.fillText("CARPET GRAND PRIX", 256, 78);
    const bp = surface.at(-g.width * 1.8, -surface.outerRadius - 12);
    if (free(bp, 8)) {
      box(bp.x, 3.5, bp.y, 12, 7, 1.5, wood, -stripe.ang);
      const banner = mesh(
        geometry(new T.PlaneGeometry(12, 3)),
        materials.basic("#ffffff", {
          map: materials.canvasTexture(bannerCanvas),
          side: T.DoubleSide,
        }),
        bp.x,
        4.5,
        bp.y,
      );
      banner.rotation.y = -stripe.ang;
    }
    return Object.freeze({
      group,
      dispose() {
        geometries.forEach((g) => g.dispose());
        disposables.forEach((m) => m.dispose());
      },
    });
  }
  A.Tracks3D = Object.freeze({
    create,
    roadGeometry,
    pavement,
    boundaryGeometry,
    boundaryCurve,
  });
})();
