(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    T = globalThis.CGPThree;
  function create(image, invalidate = () => {}, environment) {
    const windowFrame = environment?.area === "terrace" ? null : environment?.room?.window;
    const sun = new T.Vector3(0.82, 1, -1.15);
    const textures = [],
      materials = [],
      swatches = [];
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
        color, map, specular: "#262626", shininess: 14, ...options,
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
      maps,
      sun,
      daylight,
      lit,
      lacquer,
      basic,
      canvasTexture,
      setQuality(quality) {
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
