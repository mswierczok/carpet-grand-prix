(() => {
  "use strict";
  const A=globalThis.CGPArcade;
  function create(surface,tunnel){
    const {center,depth,half,ramp,throats}=tunnel;
    const clamp=x=>Math.max(0,Math.min(1,x));
    const ease=x=>.5-.5*Math.cos(Math.PI*clamp(x));
    const heightAt=s=>{
      const inside=half+ramp-Math.abs(surface.gap(center,s));
      return inside>0?-depth*ease(inside/ramp):0;
    };
    const pitchAt=s=>Math.atan((heightAt(s+.5)-heightAt(s-.5)));
    function radiusAt(s){
      let radius=surface.roadRadius;
      for(const [mid,span,inset] of throats)
        radius-=inset*ease((span-Math.abs(surface.gap(mid,s)))/75);
      return radius;
    }
    const field=surface.boundary;
    const rails=field.loops.map(loop=>({closed:true,points:loop.map(([x,y])=>
      [x,y,heightAt(surface.project({x,y}).s)])}));
    const boundary=Object.freeze({...field,rails});
    // A single continuous level. Use the same height contract as bridges
    // without adding a crossing, a collision patch or an invisible obstacle.
    const bridge=Object.freeze({specs:[],fieldAt:()=>field,covered:()=>false,heightAt,pitchAt,boundary});
    return Object.freeze({...surface,bridge,boundary,radiusAt,tunnel});
  }
  // Loaded before BridgePhysics, which supplies the projection hint and
  // elevation. Keep its immutable corridor view and the V1/V2 integrator.
  const base=A.Physics, corridors=new WeakMap();
  A.Physics=Object.freeze({...base,step(car,input,surface,p,dt){
    if(!surface.tunnel)return base.step(car,input,surface,p,dt);
    let local=corridors.get(surface);
    if(!local){
      local={...surface};
      corridors.set(surface,local);
    }
    local.roadRadius=surface.radiusAt(car.s);
    const slope=surface.bridge.pitchAt(car.s);
    if(slope&&car.longitudinalSpeed){
      // Signed gravity along the vehicle axis, also when reversing.
      const along=Math.cos(car.heading-surface.at(car.s).ang)*Math.sign(car.longitudinalSpeed);
      p={...p,rollingDrag:p.rollingDrag+9.81/p.metersPerUnit*Math.sin(slope)*along};
    }
    const next=base.step(car,input,local,p,dt);
    next.offroad=surface.project(next,next.s).distance>surface.radiusAt(next.s);
    return next;
  }});
  A.JapanRoad=Object.freeze({create});
})();
