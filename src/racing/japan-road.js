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
  // Elevation is independent of bridge clearance. Only terrain contributes
  // grade forces, so the existing overpass keeps its original dynamics.
  function terrain(surface,rows){
    const deck=surface.bridge && A.BridgeSurface.create({...surface,definition:CGPArcadeData.koreaBoundaryV3});
    const {len}=surface.g;
    const ease=x=>.5-.5*Math.cos(Math.PI*x);
    function rise(distance){
      const s=((distance%len)+len)%len;
      for(const [a,b,c,d,h] of rows){
        if(s>a && s<d)return h*(s<b?ease((s-a)/(b-a)):s>c?ease((d-s)/(d-c)):1);
      }
      return 0;
    }
    const grade=s=>Math.atan(rise(s+.5)-rise(s-.5));
    const base=deck?.boundary||surface.boundary;
    const lines=base.rails||base.loops.map(points=>({points,closed:true}));
    const rails=lines.map(r=>({...r,points:r.points.map(([x,y,z=0])=>
      [x,y,z+rise(surface.project({x,y}).s)])}));
    const boundary=Object.freeze({...base,rails});
    const bridge=Object.freeze({specs:[],covered:()=>false,fieldAt:()=>base,...deck,boundary,
      heightAt:s=>rise(s)+(deck?.heightAt(s)||0),
      pitchAt:s=>grade(s)||(deck?.pitchAt(s)||0)});
    return Object.freeze({...surface,bridge,boundary,terrain:{rows,grade,rise}});
  }
  // Loaded before BridgePhysics, which supplies the projection hint and
  // elevation. Keep its immutable corridor view and the V1/V2 integrator.
  const base=A.Physics, corridors=new WeakMap();
  A.Physics=Object.freeze({...base,step(car,input,surface,p,dt){
    if(!surface.tunnel && !surface.terrain)return base.step(car,input,surface,p,dt);
    let local=corridors.get(surface);
    if(!local){
      local={...surface};
      corridors.set(surface,local);
    }
    if(surface.tunnel)local.roadRadius=surface.radiusAt(car.s);
    const slope=surface.terrain?surface.terrain.grade(car.s):surface.bridge.pitchAt(car.s);
    if(slope&&car.longitudinalSpeed){
      // Signed gravity along the vehicle axis, also when reversing.
      const along=Math.cos(car.heading-surface.at(car.s).ang)*Math.sign(car.longitudinalSpeed);
      p={...p,rollingDrag:p.rollingDrag+9.81/p.metersPerUnit*Math.sin(slope)*along};
    }
    const next=base.step(car,input,local,p,dt);
    if(surface.tunnel)next.offroad=surface.project(next,next.s).distance>surface.radiusAt(next.s);
    return next;
  }});
  // Distances on the existing centreline. Flat spans leave room for the arch
  // openings. The vertical profile never changes the horizontal lap length.
  const relief = {
    bahrain: [[1380,1450,1450,1520,5.1],[1520,1595,1595,1670,6.1]],
    canada: [[580,775,806,1040,10],[2480,2660,2740,2910,14]],
    england: [[810,1010,1090,1290,15],[1660,1850,1860,2020,9]],
    france: [[1170,1480,1510,1900,23],[2130,2280,2330,2510,9]],
    italy: [[810,1180,1380,1750,26],[1810,1970,2010,2200,10]],
  };
  A.RoadTerrain=Object.freeze({create:terrain,hasRelief:id=>Object.hasOwn(relief,id),
    landscape(surface){
      const road=terrain(surface,relief[surface.id]);
      return surface.id==="bahrain"?road:Object.freeze({...road,landscape:true});
    }});
  A.JapanRoad=Object.freeze({create});
})();
