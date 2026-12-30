(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    T = globalThis.CGPThree;
  function create(canvas, surface, options = {}) {
    const webgl = canvas.getContext("webgl2", {
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    if (!webgl) throw Error("WebGL 2 ist auf diesem Gerät nicht verfügbar.");
    const renderer = new T.WebGLRenderer({
      canvas,
      context: webgl,
      antialias: true,
      alpha: true,
    });
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=.92;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.outputColorSpace = T.SRGBColorSpace;
    const scene = new T.Scene();
    const desert = surface.id === "bahrain" && !!A.Bahrain3D;
    const environment = desert ? A.EnvironmentScenes?.get(surface.id) : A.TrackEnvironments?.scene(surface),
      lighting = environment?.lighting;
    scene.background = new T.Color(
      lighting?.background || (desert ? "#e3d9c7" : "#b8beb5"),
    );
    scene.fog = new T.Fog(
      lighting?.background || (desert ? "#e3d9c7" : "#b8beb5"),
      180,
      480,
    );
    // Cool skylight in the shade, direct warm light through the window.
    const sky = new T.Color(lighting?.sky || "#ffffff").lerp(new T.Color("#b5d7ff"), 0.82);
    const sun = new T.Color(lighting?.sun || "#ffffff").lerp(new T.Color("#ffffff"), 0.58);
    scene.add(new T.HemisphereLight(sky, "#e1c4ae", 1.93));
    const light = new T.DirectionalLight(sun, 3.1);
    const bounds = environment?.room?.bounds;
    const cx = bounds ? (bounds.minX + bounds.maxX) / 2 : 590,
      cz = bounds ? (bounds.minY + bounds.maxY) / 2 : 374,
      span = bounds ? Math.hypot(bounds.maxX - bounds.minX, bounds.maxY - bounds.minY) : 1800;
    light.target.position.set(cx, 0, cz);
    const materials = A.Materials3D.create(
      document.getElementById("worldAtlas"), options.invalidate, environment,
    );
    light.position.copy(light.target.position).addScaledVector(materials.sun, span);
    scene.add(light, light.target);
    // Bake static scenery once. The moving cars have their own contact shadows.
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    light.castShadow = true;
    const shadow = light.shadow;
    const size = window.innerWidth < 800 ? 1024 : 2048;
    shadow.mapSize.set(size, size);
    shadow.radius = 1.6;
    shadow.normalBias = 0.38;
    shadow.bias = -0.00015;
    Object.assign(shadow.camera, {
      left: -span / 2, right: span / 2, top: span / 2, bottom: -span / 2,
      near: 1, far: span * 2.5,
    });
    shadow.camera.updateProjectionMatrix();
    const camera = new T.PerspectiveCamera(55, 1, 0.3, 2400),
      cameraRig = A.Camera3D.create({...environment?.camera, distance:28.7, height:16.1});
    const motion=A.Studio3D.motion(renderer);
    const speedView=A.Studio3D.createSpeedView();
    const track = A.Tracks3D.create(surface, materials),
      vehicle = A.Vehicles3D.create(materials,A.Worlds3D?.supports(surface.id));
    scene.add(track.group, vehicle.group);
    const world=A.Worlds3D?.create(surface,materials,track,scene,light);
    const effects=A.Studio3D.feedback(scene);
    let studio=null;
    renderer.info.autoReset=false;
    track.group.traverse((node) => {
      if (!node.isMesh || !node.material.isMeshPhongMaterial) return;
      node.receiveShadow = true;
      // Draw the opaque foreground before shading large, mostly hidden floors.
      if (node.geometry.attributes.course) node.renderOrder = -2;
      if (node.name === "unchanged-offroad-corridor" || node.name === "unchanged-dark-shoulder")
        node.renderOrder = -1;
    });
    let width = 0,
      height = 0,
      lastOverview = false,
      lost = false,
      quality = "auto",
      slowFrames = 0,
      sampled = 0, autoScale=1,
      fleet = null,
      wakes = null;
    function setQuality(value) {
      quality = ["low","medium","high"].includes(value)?value:"auto";
      if(quality==="high"&&!webgl.getExtension("EXT_color_buffer_float"))quality="medium";
      if(quality!=="high"){studio?.dispose();studio=null;}
      else studio??=A.Studio3D.pipeline(renderer,scene,camera,surface.id);
      const resolution=quality==="high"?Math.min(renderer.capabilities.maxTextureSize,size*2):size;
      if(shadow.mapSize.x!==resolution){
        shadow.map?.dispose();shadow.map=null;
        shadow.mapSize.set(resolution,resolution);
        shadow.radius=quality==="high"?2.8:1.6;
      }
      renderer.shadowMap.needsUpdate=true;
      slowFrames = sampled = 0;autoScale=1;
      // Low retains directional lighting, livery, contact shadows and kerbs
      // without paying for filtered depth lookups on every visible surface.
      light.castShadow = quality !== "low";
      renderer.shadowMap.enabled = light.castShadow;
      materials.setQuality(quality);
      track.landscape?.setQuality(quality);
    }
    function resize() {
      const rect = canvas.getBoundingClientRect(),
        dpr = Math.min(
          quality === "low" ? (desert ? 0.65 : 0.75) : 1.5*autoScale,
          window.devicePixelRatio || 1,
          Math.sqrt((quality === "low" ? 1000000 : 2100000*autoScale*autoScale) / Math.max(1, rect.width * rect.height)),
        ),
        w = Math.max(1, Math.round(rect.width)),
        h = Math.max(1, Math.round(rect.height));
      if (w !== width || h !== height || renderer.getPixelRatio() !== dpr) {
        width = w;
        height = h;
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    }
    function draw(snapshot, teamId, overview = false, frameSeconds = 1 / 60) {
      if (lost) return;
      resize();
      if (snapshot.entries) {
        if (!wakes && A.Wake3D) {
          wakes = A.Wake3D.create();
          scene.add(wakes.mesh);
        }
        wakes?.update(snapshot);
        if (!fleet) {
          fleet = A.Fleet3D.create(vehicle, materials, !!surface.snowDrive);
          scene.add(fleet.group);
        }
        fleet.update(snapshot.visibleEntries || snapshot.entries);
      }
      vehicle.update(snapshot.visual, teamId);
      let pose = cameraRig.update(snapshot.visual, surface, frameSeconds, {
        overview,
        reset: snapshot.paused || overview !== lastOverview,
        aspect: camera.aspect,
      });
      if (overview && track.overview)
        pose = track.overview(camera.aspect, 55);
      const car=snapshot.visual, remaining=car.equipment?.active||0;
      const boost=!!remaining&&!overview, time=snapshot.race?.elapsed||0;
      const speed=car.longitudinalSpeed??car.speed??0;
      // Stationary track previews load only the renderer, without physics.
      const kmh=speed ? Math.abs(speed)*A.Physics.parameters.metersPerUnit*3.6 : 0;
      const fraction=Math.min(1,kmh/185); // Preserve the normal lens.
      speedView.update(pose,car,kmh,boost,frameSeconds,snapshot.paused,overview,quality,autoScale);
      // Recover the original sight line above high bridge decks. The
      // mountain road tops out at 18, a full overpass at 24.
      if(!overview){
        const rise=Math.max(0,Math.min(1,((car.elevation||0)-18)/6));
        pose.position.y+=.9*rise*rise*(3-2*rise);
      }
      if(!overview&&surface.fork?.lower(car)){
        // Keep the chase lens inside the cut even at the crest and merge.
        const f=surface.fork;
        const point={x:pose.position.x,y:pose.position.z};
        const s=f.station((f.at?f.project(point,car.s,64):surface.project(point,car.s)).s);
        if(s>f.from&&s<f.to){
          const p=f.at?f.at(s):surface.at(s),normal={x:-Math.sin(p.ang),z:Math.cos(p.ang)};
          const lane=(pose.position.x-p.x)*normal.x+(pose.position.z-p.y)*normal.z;
          const axis=f.at?0:f.axis(s);
          const clearance=f.cellar ? .63*f.halfAt(s):f.at?f.halfAt(s)-2:8;
          const dx=Math.max(-clearance,Math.min(clearance,lane-axis))+axis-lane;
          pose.position.x+=normal.x*dx;
          pose.position.z+=normal.z*dx;
          if (f.cellar) {
            // Ease the lens down before the arch, keep it under the vault
            // while the rear of the car clears the exit, then rise again.
            const blend=Math.max(0,Math.min(1,(s-f.enter+65)/35,(f.leave+60-s)/28));
            const h=f.height(s);
            pose.position.y+=(Math.max(h+10,Math.min(h+12,pose.position.y))-pose.position.y)*blend;
          } else pose.position.y=Math.max(f.at?f.height(s)+5:-Infinity,Math.min(pose.position.y,f.height(s)+22));
        }
      }
      lastOverview = overview;
      camera.position.set(pose.position.x, pose.position.y, pose.position.z);
      camera.lookAt(pose.target.x, pose.target.y, pose.target.z);
      // Allow space below the car for the portrait speedometer and touch controls.
      const portrait = overview ? 0 : Math.max(0, Math.min(1, (1 - camera.aspect) * 2));
      camera.fov = 55 + portrait * 12 + (overview?0:fraction*1.7);
      camera.near = overview ? 50 : 0.3;
      camera.far = overview ? 6000 : lighting?.far || 800;
      if (portrait) camera.setViewOffset(width, height, 0, height * portrait * 0.06, width, height);
      else if (camera.view?.enabled) camera.clearViewOffset();
      else camera.updateProjectionMatrix();
      track.update?.(camera, snapshot.visual, overview, snapshot);
      scene.fog.far = overview
        ? 5000
        : Math.min(lighting?.fogFar || 980, 1110);
      scene.fog.near = overview
        ? 1800
        : Math.min(lighting?.fogNear || 80, 80);
      world?.update(camera,snapshot,overview,quality,time);
      effects.update(snapshot.visibleEntries || snapshot.entries,camera);
      renderer.info.reset();
      world?.reflect?.(renderer,camera,autoScale<1?"low":quality,time,vehicle.group,fleet?.group);
      if(studio)studio.draw(snapshot.race?.elapsed||0);
      else renderer.render(scene, camera);
      const slip=((car.vy||0)*Math.cos(car.heading)-(car.vx||0)*Math.sin(car.heading))/Math.max(1,Math.abs(speed));
      motion.draw(speedView.amount,speedView.trail,time,Math.max(-.12,Math.min(.12,slip)),quality==="low");
      // Conservative automatic quality reduction; this measures delivered frame intervals, not GPU time.
      if (!snapshot.paused && quality === "auto") {
        slowFrames =
          frameSeconds > 0.033
            ? slowFrames + Math.min(0.1, frameSeconds)
            : Math.max(0, slowFrames - frameSeconds * 0.5);
        sampled+=Math.min(.1,frameSeconds);
        // Two independent windows. Never oscillate while the race is running.
        if (sampled>=2 && slowFrames>1.5 && autoScale===1){
          autoScale=.78;
          slowFrames=sampled=0;
        } else if (sampled>=2 && slowFrames > 1.5) {
          setQuality("low");
          options.onQuality?.("low");
        }
      }
    }
    const contextLost = (event) => {
      event.preventDefault();
      lost = true;
      options.onContextLost?.();
    };
    const contextRestored = () => {
      lost = false;
      renderer.info.autoReset=false;
      renderer.shadowMap.type=T.PCFShadowMap;
      renderer.shadowMap.enabled=quality!=="low";
      renderer.shadowMap.autoUpdate=false;
      renderer.shadowMap.needsUpdate = true;
      cameraRig.reset();
      options.onContextRestored?.();
    };
    canvas.addEventListener("webglcontextlost", contextLost);
    canvas.addEventListener("webglcontextrestored", contextRestored);
    return Object.freeze({
      draw,
      frameInterval() {
        return quality === "low" ? 1 / 30 : 0;
      },
      setQuality(value) {
        setQuality(value);
        options.invalidate?.();
      },
      setMotion(level,enableZoom) {
        speedView.configure(level,enableZoom);
        options.invalidate?.();
      },
      resetCamera() {
        speedView.reset();
        cameraRig.reset();
      },
      diagnostics() {
        return {
          detail:track.landscape?.stats(),
          motion:{...speedView.stats(),fov:camera.fov},
          targets:studio?.targets()||[],
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
          pixelRatio: renderer.getPixelRatio(),
          quality,
          lost,
          ...(track.diagnostics ? { world: track.diagnostics() } : {}),
          ...(wakes ? { wake: wakes.diagnostics() } : {}),
        };
      },
      dispose() {
        canvas.removeEventListener("webglcontextlost", contextLost);
        canvas.removeEventListener("webglcontextrestored", contextRestored);
        motion.dispose();studio?.dispose();effects.dispose();
        world?.dispose();
        track.dispose();
        vehicle.dispose();
        fleet?.dispose();
        wakes?.dispose();
        materials.dispose();
        light.dispose();
        renderer.dispose();
        renderer.forceContextLoss();
      },
    });
  }
  A.Renderer3D = Object.freeze({ create });
})();
