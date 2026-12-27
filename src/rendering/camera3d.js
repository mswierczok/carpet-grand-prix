(() => {
  "use strict";
  const A = (globalThis.CGPArcade = globalThis.CGPArcade || {});
  const blend = (a, b, k) => a + (b - a) * k;
  function create(options = {}) {
    let previous = null,
      wasOverview = false;
    function update(
      pose,
      surface,
      dt,
      { overview = false, reset = false, aspect = 1 } = {},
    ) {
      const speed = pose.longitudinalSpeed ?? pose.speed ?? 0;
      const forward = { x: Math.cos(pose.heading), z: Math.sin(pose.heading) };
      let position, target;
      if (overview) {
        const xs = surface.g.pts.map((p) => p.x),
          zs = surface.g.pts.map((p) => p.y);
        const x = (Math.min(...xs) + Math.max(...xs)) / 2,
          z = (Math.min(...zs) + Math.max(...zs)) / 2;
        const span = Math.max(
          (Math.max(...xs) - Math.min(...xs) + surface.g.width * 3) /
            Math.max(0.3, aspect),
          Math.max(...zs) - Math.min(...zs) + surface.g.width * 3,
        );
        position = { x, y: span * 1.12, z: z + span * 0.26 };
        target = { x, y: 0, z };
      } else {
        const distance = options.distance ?? 26,
          height = options.height ?? 17,
          look = (options.look ?? 14) + speed * (options.speedLook ?? 0.09);
        position = {
          x: pose.x - forward.x * distance,
          y: height + (pose.elevation || 0),
          z: pose.y - forward.z * distance,
        };
        target = {
          x: pose.x + forward.x * look,
          y: 1.2 + (pose.elevation || 0),
          z: pose.y + forward.z * look,
        };
      }
      const jumped =
        previous &&
        Math.hypot(pose.x - previous.carX, pose.y - previous.carY) > 35;
      if (previous && !reset && !jumped && overview === wasOverview) {
        const k = 1 - Math.exp(-8 * Math.max(0, Math.min(0.1, dt)));
        for (const axis of ["x", "y", "z"]) {
          position[axis] = blend(previous.position[axis], position[axis], k);
          target[axis] = blend(previous.target[axis], target[axis], k);
        }
      }
      previous = { position, target, carX: pose.x, carY: pose.y };
      wasOverview = overview;
      return { position: { ...position }, target: { ...target } };
    }
    return Object.freeze({
      update,
      reset() {
        previous = null;
      },
    });
  }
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
  A.Camera3D = Object.freeze({ create, createSpeedView });
})();
