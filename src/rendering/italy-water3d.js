(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  const level=-2.2;

  function sky(scene,sun,light,owned){
    scene.background.set("#c9e6ef");
    scene.fog.color.set("#c9e6ef");
    light.color.set("#c6e2fc");
    light.groundColor.set("#f0c597");
    sun.intensity=3.25;
    const geometry=new T.SphereGeometry(480,32,14);
    const material=new T.ShaderMaterial({
      depthWrite:false,side:T.BackSide,
      vertexShader:`
        varying vec3 ray;
        void main(){
          ray=position;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
          gl_Position.z=gl_Position.w;
        }`,
      fragmentShader:`
        varying vec3 ray;
        void main(){
          vec3 d=normalize(ray);
          float t=pow(smoothstep(-.02,.41,d.y),.5);
          vec3 c=mix(vec3(.78,1.25,1.62),vec3(.056,.37,1.18),t);
          float glare=pow(max(0.,dot(d,normalize(vec3(.82,1.,-1.15)))),14.);
          gl_FragColor=vec4(c+vec3(1.,.86,.68)*glare,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    const dome=new T.Mesh(geometry,material);
    dome.renderOrder=5;
    scene.add(dome);
    owned.push(geometry,material);
    return dome;
  }

  function create(surface,materials,{root,mesh,clock,owned,reaches,reflection,ground}){
    // Bake depth once from the same triangles that support the town. Each
    // texel covers 6x6 road units, including a strip of the opposite shore.
    const width=256,height=192,bed=new Uint8Array(width*height);
    for(let i=0;i<bed.length;i++){
      const x=(i%width+.5)*6-168,z=(Math.floor(i/width)+.5)*6-240;
      bed[i]=Math.round(255*Math.max(0,Math.min(1,(level-ground(x,z))/28)));
    }
    const depth=new T.DataTexture(bed,width,height,T.RedFormat);
    depth.minFilter=depth.magFilter=T.LinearFilter;
    depth.needsUpdate=true;
    owned.push(depth);
    for(let s=surface.rivieraGP?500:240;s<=2090;s+=30){
      for(const lane of [68,125,190]){
        const {x,y:z}=surface.at(s,lane);
        if(ground(x,z)<level)reaches.push({x,z,radius:34});
      }
    }
    const sea=materials.basic("#ffffff");
    sea.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,reflection.uniforms,{bedMap:{value:depth},seconds:clock});
      shader.vertexShader="varying vec3 coast;\n"+shader.vertexShader.replace("#include <begin_vertex>",`
        #include <begin_vertex>
        coast=position;`);
      shader.fragmentShader=`
        varying vec3 coast;
        uniform sampler2D bedMap,riverMap,waveMap;
        uniform mat4 riverMatrix;
        uniform float seconds,reflectionRange;
      `+shader.fragmentShader.replace("#include <opaque_fragment>",`
        vec2 p=coast.xz;
        vec2 wind=vec2(.65,-.34)*seconds;
        vec2 wave=texture2D(waveMap,(p+wind)/64.).rg+
                  texture2D(waveMap,(p.yx-wind)/37.).gr-1.;
        float depthFactor=texture2D(bedMap,(p+vec2(168.,240.)+wave*3.)/vec2(1536.,1152.)).r;
        vec3 n=normalize(vec3(wave.x*.21,1.,wave.y*.16));
        vec3 eye=normalize(cameraPosition-coast);
        float fresnel=pow(1.-clamp(dot(n,eye),0.,1.),4.);
        vec3 water=mix(vec3(.075,.74,.58),vec3(.005,.193,.32),smoothstep(.06,1.,depthFactor));
        vec3 sky=mix(vec3(.054,.36,.63),vec3(.24,.57,.79),fresnel);
        if(reflectionRange>0.){
          vec4 st=riverMatrix*vec4(p.x,-p.y,0.,1.);
          vec2 uv=st.xy/max(.001,st.w)+wave*vec2(.009,.021);
          vec2 edge=min(uv,1.-uv);
          float fade=1.-smoothstep(.72*reflectionRange,reflectionRange,distance(cameraPosition,coast));
          sky=mix(sky,texture2D(riverMap,uv).rgb,fade*smoothstep(0.,.04,min(edge.x,edge.y)));
        }
        vec3 glint=normalize(vec3(.82,1.,-1.15)+eye);
        float sparkle=pow(max(0.,dot(glint,n)),115.);
        outgoingLight=mix(water*(1.+wave.x*.24),sky*vec3(.7,.91,1.),.21+.46*fresnel)
          +vec3(1.7,1.59,1.23)*sparkle;
        #include <opaque_fragment>`);
    };
    const plane=new T.PlaneGeometry(2400,2200);
    plane.rotateX(-Math.PI/2);
    plane.translate(590,level,360);
    return mesh(root,"riviera-water",plane,sea);
  }
  A.ItalyWater3D={level,sky,create};
})();
