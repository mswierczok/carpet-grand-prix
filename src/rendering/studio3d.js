(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=globalThis.CGPThree;
  // A single clipped reflection, inside an existing pond model. Other ponds
  // keep their painted water. Reflector skips back faces and hides itself.
  function water(scene){
    const site=scene.getObjectByName("country-details")?.userData.sites.find(s=>s.motif==="pond");
    if(!site)return null;
    const pond=new T.Reflector(new T.PlaneGeometry(38,21),{textureWidth:256,textureHeight:256,multisample:0,clipBias:.001});
    pond.name="shallow-pond";
    pond.position.set(site.at.x,1.66*site.scale,site.at.y);
    pond.scale.setScalar(site.scale);
    pond.rotation.order="YXZ";pond.rotation.set(-Math.PI/2,-site.at.ang,0);
    const m=pond.material;
    m.uniforms.time={value:0};
    m.vertexShader="varying vec2 tile; varying vec3 eye;\n"+m.vertexShader.replace("void main() {",`void main() {
      tile=uv*2.-1.;eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;`);
    m.fragmentShader=`
      uniform sampler2D tDiffuse;
      uniform float time;
      varying vec4 vUv;
      varying vec2 tile;
      varying vec3 eye;
      void main(){
        if(dot(tile,tile)>1.)discard;
        vec2 p=tile*vec2(19.,10.);
        vec2 wave=sin(p+cos(p.yx*.9-time*.8)+time);
        vec2 reflected=vUv.xy/vUv.w+wave*.006;
        float grazing=pow(1.-abs(normalize(eye).y),3.);
        vec3 reflection=texture2D(tDiffuse,reflected).rgb;
        vec2 focus=cos(p*2.7+wave*2.4);
        float caustic=pow(max(0.,1.-abs(focus.x+focus.y)*.65),6.);
        vec3 bed=vec3(.07,.49,.59)+vec3(.28,.29,.19)*caustic;
        gl_FragColor=vec4(mix(bed,reflection,.36+.5*grazing),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`;
    scene.add(pond);
    return pond;
  }
  function feedback(scene){
    const geo=new T.BoxGeometry(1,1,1),hot=new T.MeshBasicMaterial({color:new T.Color(5,1.1,.07)});
    const pool=new Map();
    function create(){
      const marker=new T.Group(),burst=new T.Group();
      function rod(parent,w,h,d){
        const m=new T.Mesh(geo,hot);m.scale.set(w,h,d);parent.add(m);return m;
      }
      for(const sign of [-1,1]){
        const slash=rod(marker,1.9,.45,.5);
        slash.position.x=.78*sign;slash.rotation.z=sign*.5;
      }
      for(let i=0;i<12;i++){
        const spark=rod(burst,.8+i%3*.28,.14,.12);
        spark.rotation.set(0,Math.sin(i*4),-.2-i%4*.18);
      }
      scene.add(marker,burst);
      return {marker,burst};
    }
    return {
      update(entries,camera){
        for(const {marker,burst} of pool.values())marker.visible=burst.visible=false;
        for(const e of entries||[]){
          const v=e.visual;
          if(!v.slow)continue;
          if(!pool.has(e.id))pool.set(e.id,create());
          const {marker,burst}=pool.get(e.id);
          marker.visible=true;
          marker.position.set(v.x,6+(v.elevation||0),v.y);
          marker.quaternion.copy(camera.quaternion);
          const hit=v.impact;
          if(!hit)continue;
          burst.visible=true;
          burst.position.set(hit.x,hit.height,hit.y);
          burst.rotation.y=-v.heading;
          const u=hit.age/60;
          burst.scale.setScalar(1-u*.8);
          burst.children.forEach((m,i)=>m.position.set(-u*(8+i),u*(3+i%5),u*6*Math.sin(i*4)));
        }
      },
      dispose(){geo.dispose();hot.dispose();pool.clear();}
    };
  }
  const screen=`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`;
  const boostPull=.20;
  const strengths={off:0,low:.48,medium:.82,high:1};
  // Apply only to the per-frame pose copy, never to the chase spring or car.
  function createSpeedView(){
    let blur="auto",boostCamera=true,zoom=0,trail=0,amount=0;
    function update(pose,car,kmh,boost,frameSeconds,paused,overview,quality,autoScale){
      const dt=paused?0:Math.min(.1,frameSeconds);
      // Independent envelopes: turning the camera off must not cut the trail.
      if(overview||!boostCamera)zoom=0;
      else zoom+=((boost?1:0)-zoom)*(1-Math.exp(-dt*(boost?15:9)));
      if(overview||blur==="off")trail=0;
      else if(boost)trail=1;
      else trail*=Math.exp(-dt*10);
      if(!boost&&zoom<.001)zoom=0;
      if(trail<.001)trail=0;

      // Most unmodified cars top out near 115 km/h. Ease in at low speed
      // and saturate gradually so faster cars still gain peripheral flow.
      const squared=kmh*kmh;
      const cruise=1.6*squared/(squared+10000);
      const thrust=1.35*kmh/(kmh+20);
      const strength=blur==="auto" ? (quality==="low" ? .48 : autoScale*.82) : strengths[blur];
      amount=overview||paused?0:Math.sign(car.longitudinalSpeed??car.speed??0)*strength*(cruise+thrust*trail);
      if(zoom>0){
        // Move along the vehicle sight line, preserving the rig's heading
        // and keeping room for the rear wing with a small downward aim correction.
        const pull=boostPull*zoom;
        const dx=(car.x-pose.position.x)*pull;
        const dy=((car.elevation||0)-pose.position.y)*pull;
        const dz=(car.y-pose.position.z)*pull;
        pose.position.x+=dx;pose.target.x+=dx;
        pose.position.y+=dy;pose.target.y+=dy-16*pull;
        pose.position.z+=dz;pose.target.z+=dz;
      }
    }
    return {
      update,
      configure(level,enabled){blur=level;boostCamera=enabled;},
      reset(){trail=zoom=amount=0;},
      stats(){return {amount,zoom,trail,pull:boostPull*zoom};},
      get amount(){return amount;},
      get trail(){return trail;}
    };
  }
  // Filter the already display-encoded framebuffer. No second colour transform,
  // no history (or ghost images) across pauses, teleports and camera resets.
  function motion(renderer){
    const uniforms={image:{value:null},amount:{value:0},budget:{value:false},boost:{value:0},time:{value:0},slip:{value:0}};
    const camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
    const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
      uniforms,depthTest:false,depthWrite:false,toneMapped:false,vertexShader:screen,
      fragmentShader:`
        varying vec2 st;
        uniform sampler2D image;
        uniform float amount, boost, time, slip;
        uniform bool budget;
        void main(){
          vec2 offset=st-vec2(.5,.57);
          float edge=smoothstep(.18,.48,abs(offset.x))*(1.-smoothstep(.80,1.,st.y));
          if(edge<.001) discard;
          vec2 flow=vec2(offset.x+slip,offset.y);
          vec2 uv=st;
          uv.y+=boost*.0019*edge*sin(uv.x*110.+time*41.);
          // Four stratified samples plus a sharp source tap. Stable pixel
          // jitter breaks up duplicate silhouettes without temporal history.
          float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          vec2 stepUV=flow*edge*amount*.037;
          vec3 c=texture2D(image,uv).rgb;
          if(budget){
            c+=texture2D(image,uv-1.1*stepUV).rgb;
            c+=texture2D(image,uv-2.8*stepUV).rgb;
            c/=3.;
            if(boost==0.){gl_FragColor=vec4(c,1.);return;}
          }else{
            for(int i=0;i<4;i++) c+=texture2D(image,uv-(float(i)+jitter)*stepUV).rgb;
            c*=.20;
          }
          float angle=atan(flow.y,flow.x);
          float ray=max(0.,cos(83.*angle+sin(angle*31.)));
          float dash=smoothstep(.25,.96,sin(length(flow)*22.-time*23.*sign(amount)+angle*39.));
          float streak=pow(ray,18.)*dash*edge*min(abs(amount),1.);
          gl_FragColor=vec4(c+vec3(1.,.89,.71)*streak*(.13+.48*boost),1.);
        }`
    }));
    quad.frustumCulled=false;
    let buffer;
    function draw(amount,boost,time,slip,budget){
      if(Math.abs(amount)<.015)return;
      const {width,height}=renderer.domElement;
      if(buffer?.image.width!==width||buffer.image.height!==height){
        buffer?.dispose();
        buffer=new T.FramebufferTexture(width,height);
        buffer.magFilter=buffer.minFilter=T.LinearFilter;
        uniforms.image.value=buffer;
      }
      renderer.copyFramebufferToTexture(buffer);
      uniforms.budget.value=budget;
      uniforms.amount.value=amount;
      uniforms.boost.value=boost;
      uniforms.time.value=time;
      uniforms.slip.value=slip;
      const clear=renderer.autoClear;
      renderer.autoClear=false;
      try{renderer.render(quad,camera);}finally{renderer.autoClear=clear;}
    }
    return {draw,dispose(){buffer?.dispose();quad.geometry.dispose();quad.material.dispose();}};
  }
  function pipeline(renderer,scene,camera,track){
    const volume=["england","canada","belgium","sweden"].includes(track);
    const color=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType});
    color.depthTexture=new T.DepthTexture(1,1);
    const bright=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
    const ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
    const uniforms={
      image:{value:color.texture},depth:{value:color.depthTexture},glow:{value:bright.texture},
      pixel:{value:new T.Vector2()},threshold:{value:1.55},strength:{value:.24},
      inverseProjection:{value:camera.projectionMatrixInverse},world:{value:camera.matrixWorld},time:{value:0}
    };
    const pass=fragmentShader=>new T.ShaderMaterial({vertexShader:screen,fragmentShader,uniforms,depthTest:false,depthWrite:false});
    const extract=pass(`
      varying vec2 st;uniform sampler2D image;uniform vec2 pixel;uniform float threshold;
      void main(){
        vec3 flux=vec3(0.);
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec3 c=texture2D(image,st+vec2(float(i),float(j))*pixel*1.6).rgb;
          flux+=c*smoothstep(threshold,threshold+1.,max(c.r,max(c.g,c.b)));
        }
        gl_FragColor=vec4(flux/9.,1.);
      }`);
    const composite=pass(`
      varying vec2 st;uniform sampler2D image,glow,depth;
      uniform vec2 pixel;uniform float strength,time;uniform mat4 inverseProjection,world;
      vec3 point(vec2 uv){
        vec4 p=inverseProjection*vec4(uv*2.-1.,texture2D(depth,uv).r*2.-1.,1.);
        return p.xyz/p.w;
      }
      void main(){
        vec3 c=texture2D(image,st).rgb;
        vec3 p=point(st);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float ao=0.;
        vec3 bloom=texture2D(glow,st).rgb*2.;
        for(int i=0;i<8;i++){
          float a=float(i)*.785398;
          vec2 offset=vec2(cos(a),sin(a))*pixel;
          bloom+=texture2D(glow,st+offset*5.).rgb;
          vec3 d=point(st+offset*clamp(280./max(1.,-p.z),1.5,9.))-p;
          ao+=max(0.,dot(n,d)/max(.001,length(d))-.12)*(1.-smoothstep(.2,4.,length(d)));
        }
        if(ao>0.)c*=1.-${A.Worlds3D?.supports(track)?"min(.29,.078*ao)":".045*ao"};
        ${volume?`
          vec3 ray=mat3(world)*p;
          float span=min(420.,length(ray));
          vec3 dir=normalize(ray);
          float scattered=0.;
          float phase=.75+.25*pow(max(0.,dot(dir,normalize(vec3(.82,1.,-1.15)))),3.);
          for(int i=0;i<8;i++){
            vec3 q=world[3].xyz+dir*(float(i)+.5)*span/8.;
            float density=exp(-abs(q.y-8.)*.047)*(.68+.32*sin(q.x*.033+time*.12+sin(q.z*.06)));
            scattered+=density*span*.000105;
          }
          c=mix(c,vec3(.77,.85,.94)*phase,1.-exp(-scattered));`:""}
        gl_FragColor=vec4(c+bloom*(strength*.1),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`);
    const quad=new T.Mesh(new T.PlaneGeometry(2,2),extract);
    quad.frustumCulled=false;
    const pond=track==="russia"?water(scene):null;
    return {
      draw(time){
        const {width:w,height:h}=renderer.domElement;
        uniforms.time.value=time;
        if(pond)pond.material.uniforms.time.value=time;
        color.setSize(w,h);bright.setSize(Math.ceil(w/4),Math.ceil(h/4));
        uniforms.pixel.value.set(1/w,1/h);
        renderer.setRenderTarget(color);
        renderer.render(scene,camera);
        renderer.setRenderTarget(bright);
        quad.material=extract;renderer.render(quad,ortho);
        renderer.setRenderTarget(null);
        quad.material=composite;renderer.render(quad,ortho);
      },
      targets(){return [[color.width,color.height],[bright.width,bright.height],...(pond?[[256,256]]:[])];},
      dispose(){
        if(pond){scene.remove(pond);pond.geometry.dispose();pond.dispose();}
        color.dispose();bright.dispose();extract.dispose();composite.dispose();quad.geometry.dispose();
      }
    };
  }
  A.Studio3D={feedback,pipeline,motion,createSpeedView};
})();
