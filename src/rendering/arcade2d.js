(() => {
  "use strict";
  const A = (globalThis.CGPArcade = globalThis.CGPArcade || {});
  function create(canvas, surface) {
    const ctx = canvas.getContext("2d"),
      g = surface.g,
      path = new Path2D();
    g.pts.forEach((p, i) =>
      i ? path.lineTo(p.x, p.y) : path.moveTo(p.x, p.y),
    );
    path.closePath();
    const border = new Path2D();
    for (const ring of surface.boundary?.loops || []) {
      ring.forEach((p, i) =>
        i ? border.lineTo(p[0], p[1]) : border.moveTo(p[0], p[1]),
      );
      border.closePath();
    }
    const dividers = new Path2D();
    const bridgeRails = new Path2D();
    for (const { points } of surface.bridge ? surface.boundary.rails : [])
      points.forEach((p, i) =>
        i ? bridgeRails.lineTo(p[0], p[1]) : bridgeRails.moveTo(p[0], p[1]),
      );
    for (const { points } of surface.boundary?.dividers || [])
      points.forEach((p, i) =>
        i ? dividers.lineTo(p[0], p[1]) : dividers.moveTo(p[0], p[1]),
      );
    // Tile and linework are anchored to the track, never to the moving camera.
    function surfacePattern(rgb, spread) {
      const tile = document.createElement("canvas");
      tile.width = tile.height = 192;
      const grain = tile.getContext("2d");
      const pixels = grain.createImageData(tile.width, tile.height);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const hash = Math.imul(i ^ (i >>> 9), 0x45d9f3b);
        const shade = (((hash ^ (hash >>> 13)) & 255) / 255 - 0.5) * spread;
        pixels.data[i] = rgb[0] + shade;
        pixels.data[i + 1] = rgb[1] + shade;
        pixels.data[i + 2] = rgb[2] + shade;
        pixels.data[i + 3] = 255;
      }
      grain.putImageData(pixels, 0, 0);
      const pattern = ctx.createPattern(tile, "repeat");
      pattern.setTransform(new DOMMatrix().scale(0.45));
      return pattern;
    }
    const asphalt = surfacePattern([83, 90, 101], 28),
      carpet = surfacePattern([206, 181, 139], 29),
      shoulder = surfacePattern([160, 131, 95], 32);
    // A filled ribbon keeps the local edge in sync with the grip transition.
    function ribbon(inset){
      const shape=new Path2D();
      for(const side of [-1,1])for(let i=0;i<=g.pts.length;i++){
        const s=g.cum[side<0?i:g.pts.length-i];
        const radius=surface.fork?.cellar && side>0
          ? Math.min(surface.fork.limitAt(s),surface.radiusAt(s)) : surface.radiusAt(s);
        const at=surface.at(s,side*(radius-inset));
        shape.lineTo(at.x,at.y);
      }
      shape.closePath();
      return shape;
    }
    const ribbons=surface.radiusAt?[ribbon(0),ribbon(1.8)]:null;
    // Cache the underpass once. At the two crossings the camera's deck
    // determines which road is on top in the Canvas fallback.
    const west=surface.fork?.at?surface.fork:null;
    const loop=new Path2D(),ramps=new Path2D(),pits=new Path2D();
    if(west?.cellar)for(const p of g.pit)pits.lineTo(p.x,p.y);
    if(west){
      function segment(path,a,b){
        if(west.twin){
          for(let i=0;i<=240;i++){
            const s=a+(b-a)*Math.min(i,240-i)/120,p=west.at(s,(i<=120?1:-1)*west.halfAt(s));
            if(i)path.lineTo(p.x,p.y);else path.moveTo(p.x,p.y);
            if(i===120){
              const q=west.at(b,-west.halfAt(b));
              path.lineTo(q.x,q.y);
            }
          }
          path.closePath();
          return;
        }
        for(let i=0;i<=120;i++){
          const p=west.at(a+(b-a)*i/120);
          if(i)path.lineTo(p.x,p.y);else path.moveTo(p.x,p.y);
        }
      }
      segment(loop,west.from,west.to);
      segment(ramps,west.from,west.enter);
      segment(ramps,west.leave,west.to);
    }
    function underpass(path){
      ctx.save();
      ctx.lineCap="butt";
      ctx.lineWidth=west.twin?1:west.half*2+1;
      ctx.strokeStyle="#54eced";ctx.stroke(path);
      if(west.twin){ctx.fillStyle="#253555";ctx.fill(path);ctx.restore();return;}
      ctx.lineWidth=west.half*2-1;
      ctx.strokeStyle="#253555";ctx.stroke(path);
      ctx.restore();
    }
    function road(strip) {
      ctx.strokeStyle = "#f4ecd8";
      ctx.lineWidth = g.width;
      ctx.stroke(strip);
      ctx.strokeStyle = "#be382d";
      ctx.lineCap = "butt";
      ctx.setLineDash([4, 4]);
      ctx.stroke(strip);
      ctx.setLineDash([]);
      ctx.lineCap = "round";
      ctx.strokeStyle = "#fff4df";
      ctx.lineWidth = g.width - 2.8;
      ctx.stroke(strip);
      ctx.strokeStyle = asphalt;
      ctx.lineWidth = g.width - 3.6;
      ctx.stroke(strip);
      ctx.strokeStyle = "#ece3c595";
      ctx.lineWidth = 0.5;
      ctx.setLineDash([1, 8]);
      ctx.stroke(strip);
      ctx.setLineDash([]);
    }
    let width = 0,
      height = 0;
    const xs = g.pts.map((p) => p.x),
      ys = g.pts.map((p) => p.y),
      bounds = {
        left: Math.min(...xs) - g.width,
        right: Math.max(...xs) + g.width,
        top: Math.min(...ys) - g.width,
        bottom: Math.max(...ys) + g.width,
      };
    function resize() {
      const rect = canvas.getBoundingClientRect(),
        ratio = Math.min(2, window.devicePixelRatio || 1);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const w = Math.round(width * ratio),
        h = Math.round(height * ratio);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    function draw(snapshot, teamId, overview = false) {
      resize();
      ctx.save();
      const fit = Math.min(
          (width - 24) / (bounds.right - bounds.left),
          (height - 24) / (bounds.bottom - bounds.top),
        ),
        scale = overview ? fit : Math.max(fit, 2.6);
      const focus = overview
        ? {
            x: (bounds.left + bounds.right) / 2,
            y: (bounds.top + bounds.bottom) / 2,
          }
        : snapshot.visual;
      ctx.translate(width / 2 - focus.x * scale, height / 2 - focus.y * scale);
      ctx.scale(scale, scale);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.fillStyle = carpet;
      ctx.fillRect(
        focus.x - width / (2 * scale), focus.y - height / (2 * scale),
        width / scale, height / scale,
      );
      const below=west?.lower(snapshot.visual);
      if(west&&!below&&!west.cellar)underpass(loop);
      // Outer solid yarn rail, softer carpet shoulder, then the unchanged-width road.
      if (surface.boundary) {
        ctx.fillStyle = shoulder;
        if (surface.bridge) {
          ctx.strokeStyle = shoulder;
          ctx.lineWidth = surface.outerRadius * 2;
          ctx.stroke(path);
        } else ctx.fill(border, "evenodd");
        ctx.strokeStyle = "#544736";
        ctx.lineWidth = surface.boundary.railRadius * 2;
        if (!surface.bridge) ctx.stroke(border);
        ctx.stroke(dividers);
        if (surface.bridge) ctx.stroke(bridgeRails);
      } else {
        ctx.strokeStyle = "#544736";
        ctx.lineWidth = surface.outerRadius * 2 + 2;
        ctx.stroke(path);
        ctx.strokeStyle = shoulder;
        ctx.lineWidth = surface.outerRadius * 2 - 1;
        ctx.stroke(path);
      }
      if(ribbons){
        ctx.fillStyle="#fff4df";ctx.fill(ribbons[0]);
        ctx.fillStyle=asphalt;ctx.fill(ribbons[1]);
      }else road(path);
      if(west?.cellar){
        ctx.strokeStyle=asphalt;
        ctx.lineWidth=g.pitRadius*2;
        ctx.stroke(pits);
      }
      const stripe = surface.at(0);
      ctx.save();
      ctx.translate(stripe.x, stripe.y);
      ctx.rotate(stripe.ang);
      const finishWidth =
        (surface.outerRadius - (surface.boundary?.railRadius || 0)) * 2;
      for (let i = 0; i < 8; i++)
        for (let j = 0; j < 2; j++) {
          ctx.fillStyle = (i + j) % 2 ? "#25343a" : "#faf0d7";
          ctx.fillRect(
            (j - 1) * 2,
            -finishWidth / 2 + (i * finishWidth) / 8,
            2,
            finishWidth / 8,
          );
        }
      ctx.restore();
      ctx.font = "bold 9px system-ui";
      ctx.fillStyle = "#3e564d";
      ctx.textAlign = "center";
      for (const [i, u] of [0, ...g.sectors].entries()) {
        const p = surface.at(u * g.len);
        ctx.fillText(i ? "S" + i : "S/Z", p.x, p.y - g.width * 0.9);
      }
      for (const u of [0.04, 0.34, 0.68]) {
        const p = surface.at(u * g.len);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.ang);
        ctx.strokeStyle = "#e7daba";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-4, -3);
        ctx.lineTo(1, 0);
        ctx.lineTo(-4, 3);
        ctx.stroke();
        ctx.restore();
      }
      if (surface.bridge) {
        for (const b of surface.bridge.specs) {
          const deck = new Path2D(),
            half = b.plateau + b.ramp;
          for (let d = -half; d <= half; d += 2) {
            const p = surface.at(b.center + d);
            d === -half ? deck.moveTo(p.x, p.y) : deck.lineTo(p.x, p.y);
          }
          if(surface.id==="russia"){
            ctx.save();
            ctx.shadowOffsetY=5*scale;
            ctx.shadowBlur=6*scale;
            ctx.shadowColor="#142a41aa";
            ctx.strokeStyle="#b44b2a";
            ctx.lineWidth=surface.outerRadius*2+5;
            ctx.stroke(deck);
            ctx.restore();
          }
          ctx.strokeStyle = shoulder;
          ctx.lineWidth = surface.outerRadius * 2;
          ctx.stroke(deck);
          road(deck);
        }
        ctx.strokeStyle = "#544736";
        ctx.lineWidth = surface.boundary.railRadius * 2;
        for (const { points } of surface.boundary.rails) {
          if (!points.some((p) => p[2] > 0)) continue;
          ctx.beginPath();
          points.forEach((p, i) =>
            i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]),
          );
          ctx.stroke();
        }
      }
      if(west)underpass(below||west.cellar?loop:ramps);
      for (const stroke of A.WakeVisuals?.strokes(snapshot) || []) {
        if (surface.bridge?.covered(stroke.pose)) continue;
        for (let i = 0; i < stroke.points.length - 1; i++) {
          const a = stroke.points[i], b = stroke.points[i + 1];
          ctx.strokeStyle = `rgba(224,242,242,${a.alpha})`;
          ctx.lineWidth = a.width * 2;
          ctx.beginPath(); ctx.moveTo(a.x, a.z); ctx.lineTo(b.x, b.z); ctx.stroke();
        }
      }
      const pose = {
        x: snapshot.visual.x,
        y: snapshot.visual.y,
        ang: snapshot.visual.heading,
      };
      for (const entry of snapshot.visibleEntries || snapshot.entries || []) {
        if (entry.player) continue;
        if (surface.bridge?.covered(entry.visual)) continue;
        globalThis.CGPRaceSprites.draw(
          ctx,
          { x: entry.visual.x, y: entry.visual.y, ang: entry.visual.heading },
          entry.teamId,
          0.5,
          false,
        );
      }
      if (!surface.bridge?.covered(snapshot.visual))
        globalThis.CGPRaceSprites.draw(ctx, pose, teamId, 0.5, false);
      if (snapshot.car.hitWall) {
        ctx.strokeStyle = "#ad513a";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pose.x, pose.y, g.width * 0.24, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
      if (snapshot.paused) {
        ctx.fillStyle = "#16252b85";
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = "#fff0ce";
        ctx.textAlign = "center";
        ctx.font = "700 23px system-ui";
        ctx.fillText(
          snapshot.race
            ? snapshot.race.phase === "finished"
              ? "RENNEN BEENDET"
              : "RENNEN PAUSIERT"
            : "FAHRTEST PAUSIERT",
          width / 2,
          height / 2 - 8,
        );
        ctx.font = "15px system-ui";
        ctx.fillText(
          snapshot.race
            ? snapshot.race.phase === "finished"
              ? "Mit „Neues Rennen“ erneut starten"
              : "Starten oder fortsetzen"
            : "Mit „Fahren“ loslegen",
          width / 2,
          height / 2 + 20,
        );
      }
    }
    return Object.freeze({ draw });
  }
  A.Renderer = Object.freeze({ create });
})();
