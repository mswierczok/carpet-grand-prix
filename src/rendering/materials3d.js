(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    T = globalThis.CGPThree;
  // Tileable value noise. Heights feed normals, roughness and a four-direction
  // micro-horizon bake. All maps contain linear data, never sRGB.
  function relief(textures) {
    const n=128, h=new Float32Array(n*n);
    const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t);
    function noise(x,y,period){
      const sample=(i,j)=>{
        let k=Math.imul(i%period+137*(j%period)+427,1597334677);
        k=Math.imul(k^(k>>>14),2246822519);
        return (k>>>0)/4294967296;
      };
      const a=Math.floor(x),b=Math.floor(y);
      return mix(mix(sample(a,b),sample(a+1,b),x-a),mix(sample(a,b+1),sample(a+1,b+1),x-a),y-b);
    }
    const idx=(x,y)=>(x&127)+n*(y&127);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      for(const size of [4,8,16,32,64,128])
        h[idx(x,y)]+=noise(x*size/n,y*size/n,size)/6;
    }
    const normal=new Uint8Array(n*n*4),orm=new Uint8Array(n*n*4);
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=idx(x,y),z=h[i],dx=h[idx(x-1,y)]-h[idx(x+1,y)],dy=h[idx(x,y-1)]-h[idx(x,y+1)];
      const l=127/Math.hypot(dx,dy,.31);
      normal.set([128+l*dx,128+l*dy,128+l*.31,255],4*i);
      let blocked=0;
      for(const [a,b] of [[0,1],[0,-1],[1,0],[-1,0]]){
        let slope=0;
        for(const d of [1,2,4,8])slope=Math.max(slope,(h[idx(x+a*d,y+b*d)]-z)/d);
        blocked+=Math.atan(3*slope);
      }
      orm.set([255-34*blocked,110+145*z,255*z,255],4*i);
    }
    function map(data){
      const t=new T.DataTexture(data,n,n);
      t.wrapS=t.wrapT=T.RepeatWrapping;
      t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
      t.needsUpdate=true;textures.push(t);
      return t;
    }
    return {normalMap:map(normal),roughnessMap:map(orm)};
  }
  function create(image, invalidate = () => {}, environment) {
    const windowFrame = environment?.area === "terrace" ? null : environment?.room?.window;
    const sun = new T.Vector3(0.82, 1, -1.15);
    const textures = [],
      materials = [],
      swatches = [];
    const grain=relief(textures);
    function metal(color,vertexColors=false,heat={value:0}){
      const m=new T.MeshStandardMaterial({color,vertexColors,...grain,roughness:.48,
        metalness:.39,normalScale:new T.Vector2(.16,.16),aoMap:grain.roughnessMap,aoMapIntensity:.7});
      m.onBeforeCompile=shader=>{
        shader.uniforms.heat=heat;
        shader.fragmentShader="uniform float heat;\n"+shader.fragmentShader.replace("#include <opaque_fragment>",`
          float rim=pow(1.0-saturate(dot(normal,normalize(vViewPosition))),5.0);
          outgoingLight += rim*(vec3(.39,.55,.72)+heat*vec3(3.,.65,.08));
          #include <opaque_fragment>`);
      };
      materials.push(m);
      return m;
    }
    function swatch(index) {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 512;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = index === 0 ? "#c6b48e" : "#eee5d7";
      ctx.fillRect(0, 0, 512, 512);
      const texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace;
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      swatches.push({ index, canvas, texture });
      textures.push(texture);
      return texture;
    }
    const maps = {
      carpet: swatch(0),
      paint: swatch(1),
      wood: swatch(2),
      paper: swatch(3),
    };
    function paintAtlas() {
      if (!image?.naturalWidth) return;
      for (const s of swatches) {
        const w = image.naturalWidth / 2,
          h = image.naturalHeight / 2;
        s.canvas
          .getContext("2d")
          .drawImage(
            image,
            (s.index % 2) * w,
            Math.floor(s.index / 2) * h,
            w,
            h,
            0,
            0,
            512,
            512,
          );
        const ctx = s.canvas.getContext("2d");
        ctx.globalAlpha = s.index === 0 ? 0.68 : s.index === 2 ? 0.38 : 0.25;
        ctx.fillStyle =
          s.index === 0 ? "#d7c9ac" : s.index === 2 ? "#cfb188" : "#f5ecdd";
        ctx.fillRect(0, 0, 512, 512);
        ctx.globalAlpha = 1;
        s.texture.needsUpdate = true;
      }
      invalidate();
    }
    image?.addEventListener("load", paintAtlas);
    paintAtlas();
    // Project the room's existing north window along the key light. Broad
    // penumbrae, a crossbar and cooler indirect light outside the sun patch.
    function daylight(shader) {
      shader.uniforms.detailAtlas={value:grain.roughnessMap};
      shader.fragmentShader=shader.fragmentShader.replace("#include <common>",`#include <common>
        uniform sampler2D detailAtlas;`).replace("#include <color_fragment>",`#include <color_fragment>
        #if defined(USE_MAP) && defined(USE_SHADOWMAP)
          vec3 reliefSample=texture2D(detailAtlas,vMapUv*3.0).rgb;
          diffuseColor.rgb *= 1.0+.19*(reliefSample.b-.5);
        #endif`);
      shader.uniforms.sunVector = { value: sun };
      // The low preset has no shadow map. Interpolate diffuse light there
      // instead of evaluating a complete specular light model per fragment.
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>
          #ifndef USE_SHADOWMAP
            uniform vec3 sunVector;
            varying vec3 vDaylight;
          #endif`)
        .replace("#include <normal_vertex>", `#include <normal_vertex>
          #ifndef USE_SHADOWMAP
            vec3 N = transformDirectionByInverseViewMatrix(transformedNormal, viewMatrix);
            vec3 ambient = mix(vec3(0.35, 0.26, 0.21), vec3(0.36, 0.46, 0.58), 0.5 + 0.5 * N.y);
            vDaylight = ambient + vec3(0.96, 0.89, 0.77) * max(dot(N, normalize(sunVector)), 0.0);
          #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
          #ifndef USE_SHADOWMAP
            varying vec3 vDaylight;
          #endif`)
        .replace("#include <lights_fragment_begin>", `#ifndef USE_SHADOWMAP
            reflectedLight.indirectDiffuse = diffuseColor.rgb * vDaylight;
          #else
            #include <lights_fragment_begin>`)
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
          #endif`);
      if (!windowFrame) return;
      const frame = windowFrame;
      shader.uniforms.windowCenter = { value: new T.Vector3(
        frame.x, frame.bottom + frame.h / 2 - (environment.platformHeight || 0), frame.y,
      ) };
      shader.uniforms.windowExtent = { value: new T.Vector2(frame.w / 2, frame.h / 2) };
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
          uniform vec3 windowCenter;
          uniform vec2 windowExtent;
          uniform vec3 sunVector;`)
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
          vec3 fromWindow = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz - windowCenter;
          vec2 pane = abs(fromWindow.xy - fromWindow.z * sunVector.xy / sunVector.z);
          vec2 delta = pane - windowExtent;
          float litArea = 1.0 - smoothstep(-8.0, 12.0, max(delta.x, delta.y));
          float frame = smoothstep(0.0, 12.0, min(pane.x, pane.y));
          float daylight = litArea * (0.25 + 0.75 * frame);
          reflectedLight.directDiffuse *= mix(vec3(0.64, 0.69, 0.77), vec3(1.59, 1.40, 1.21), daylight);
          reflectedLight.directSpecular *= 0.7 + daylight;
          reflectedLight.indirectDiffuse *= 0.95 + 0.32 * litArea;
        `);
    }
    function lit(color, map = null, options = {}) {
      const material = new T.MeshPhongMaterial({
        color, map, ...(map?{normalMap:grain.normalMap,normalScale:new T.Vector2(.22,.22),
          aoMap:grain.roughnessMap,aoMapIntensity:.65}:{}), specular: "#262626", shininess: 14, ...options,
      });
      material.onBeforeCompile = daylight;
      materials.push(material);
      return material;
    }
    // A broad sky reflection and a bright strip of window glass in the lacquer.
    // Evaluate in world space so the highlight moves as the car turns.
    function lacquer(color, map = null, options = {}) {
      const material = lit(color, map, {
        shininess: 62, specular: "#999999", ...options,
      });
      material.userData.lacquer = true;
      material.onBeforeCompile = (shader) => {
        daylight(shader);
        shader.fragmentShader = shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
          vec3 V = normalize(vViewPosition);
          vec3 R = transformDirectionByInverseViewMatrix(reflect(-V, normal), viewMatrix);
          float sky = smoothstep(-0.2, 0.6, R.y);
          float strip = 1.0 - smoothstep(0.06, 0.13, abs(R.y - 0.38));
          float grazing = pow(1.0 - saturate(dot(normal, V)), 3.0);
          outgoingLight += vec3(0.80, 0.91, 1.0) * (0.03 + grazing * 0.36)
            * (sky + strip * (1.0 - R.z));
          #include <opaque_fragment>
          `,
        );
      };
      material.customProgramCacheKey = () => "cgp-lacquer";
      return material;
    }
    function basic(color, options = {}) {
      const m = new T.MeshBasicMaterial({ color, ...options });
      materials.push(m);
      return m;
    }
    function canvasTexture(canvas) {
      const t = new T.CanvasTexture(canvas);
      t.colorSpace = T.SRGBColorSpace;
      textures.push(t);
      return t;
    }
    return Object.freeze({
      maps,metal,
      terrain(fade=false,strata=false){
        const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
          ...grain,roughness:.94,normalScale:new T.Vector2(.65,.65),
          aoMap:grain.roughnessMap,aoMapIntensity:.7,transparent:fade,depthWrite:!fade});
        // Weathered bedding follows world height across adjacent rock faces.
        // Reuse the relief atlas for mineral grain and broken fault lines.
        if(strata)m.onBeforeCompile=shader=>{
          shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`
            #include <color_fragment>
            vec3 p = cameraPosition - (vec4(vViewPosition,0.) * viewMatrix).xyz;
            vec2 faultUV=vec2(p.x+.57*p.z, p.y+.19*p.x-.07*p.z);
            float coarse=texture2D(roughnessMap,faultUV/85.).b;
            float chips=texture2D(roughnessMap,faultUV/18.).b;
            float layer=fract(faultUV.y*.17+coarse*1.6+chips*.36);
            float seam=smoothstep(.04,.16,layer)*(1.-smoothstep(.75,1.,layer));
            diffuseColor.rgb*=clamp(.65+seam*.43+(chips-.5)*1.6+(coarse-.5)*1.4,.42,1.52);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.155,.069),
              .55*(1.-smoothstep(3.,34.,p.y+coarse*16.)));
          `);
        };
        m.forceSinglePass=true;
        m.userData.terrain=true;
        materials.push(m);return m;
      },
      sun,
      daylight,
      lit,
      lacquer,
      basic,
      canvasTexture,
      setQuality(quality) {
        for(const m of materials){
          if(!m.userData.terrain&&(!m.isMeshPhongMaterial||!m.map))continue;
          const normal=quality==="low"?null:grain.normalMap;
          if(m.normalMap!==normal){m.normalMap=normal;m.needsUpdate=true;}
        }
        for (const texture of textures) {
          const max = texture.userData.anisotropy ??= texture.anisotropy;
          const next = quality === "low" ? 1 : max;
          if (texture.anisotropy === next) continue;
          texture.anisotropy = next;
          texture.needsUpdate = true;
        }
      },
      dispose() {
        image?.removeEventListener("load", paintAtlas);
        textures.forEach((t) => t.dispose());
        materials.forEach((m) => m.dispose());
      },
    });
  }
  A.Materials3D = Object.freeze({ create });
})();
