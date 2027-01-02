(() => {
  "use strict";
  const A=globalThis.CGPArcade;
  // Both carriageways share the same progress coordinate and sector gates.
  // The right lane descends, passes beneath the left lane and climbs back.
  // At both mouths the selected lane determines the deck. Inside the cut
  // elevation (already saved for bridges) disambiguates overlapping cars.
  function underpass(surface){
    const from=2040,to=2520,ramp=143,depth=31,split=10,half=11.5;
    const station=s=>((s%surface.g.len)+surface.g.len)%surface.g.len;
    const ease=t=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,t)));
    const height=s=>-depth*ease(Math.min(s-from,to-s)/ramp);
    const pitch=s=>Math.atan(height(s+.5)-height(s-.5));
    const axis=s=>split+half-17*ease((97-Math.abs(s-2280))/97);
    function lane(car){
      const p=surface.at(car.s);
      return (car.y-p.y)*Math.cos(p.ang)-(car.x-p.x)*Math.sin(p.ang);
    }
    const inZone=s=>s>from&&s<to;
    function lower(car){
      const s=station(car.s);
      return inZone(s)&&(car.elevation<-.01||lane(car)>split);
    }
    function follow(car,command,choose,traffic){
      const s=station(car.s);
      if(s<1930||s>2595)return command;
      const below=inZone(s)?lower(car):s<from&&choose;
      if(!below&&lane(car)<2&&s>=from)return command;
      const look=Math.max(32,Math.min(57,car.speed*.45));
      const target=surface.at(s+look,below?axis(s+look):-3);
      const delta=Math.atan2(target.y-car.y,target.x-car.x)-car.heading;
      const steer=Math.max(-1,Math.min(1,Math.sin(delta)*1.1));
      // The centreline controller sees the ramp as a missed apex. Use
      // the actual bend and nearest car on this deck until the merge.
      if((below&&s>1945)||(s>=to&&s<to+38&&lane(car)>10)){
        let limit=Math.sqrt(A.Physics.parameters.maxLateralAcceleration*57);
        for(const other of traffic){
          const d=surface.gap(s,other.s);
          if(d<.001||d>48||Math.abs(other.elevation-car.elevation)>9)continue;
          if(Math.abs(lane(other)-lane(car))<7)limit=Math.min(limit,Math.max(10,other.speed+(d-16)*2));
        }
        return {steer,throttle:car.speed<limit?1:0,brake:car.speed>limit+2?1:0};
      }
      return {...command,steer};
    }
    // A sliding contact against each side of the separating parapet. The
    // external rope and all vehicle contacts remain in the usual integrator.
    function constrain(previous,car,p){
      const s=station(car.s);
      if(!inZone(s))return car;
      const below=inZone(station(previous.s))?lower(previous):lane(car)>split;
      const point=surface.at(s),offset=lane(car),a=car.heading-point.ang;
      const width=p.halfWidth*Math.abs(Math.cos(a))+p.halfLength*Math.abs(Math.sin(a))+.23;
      const left=below?axis(s)-half+width:-Infinity;
      const right=(below?axis(s)+half:split)-width;
      const shift=Math.min(right,Math.max(left,offset))-offset;
      if(shift){
        const nx=-Math.sin(point.ang),ny=Math.cos(point.ang);
        car.x+=nx*shift;car.y+=ny*shift;
        const lateral=car.vx*nx+car.vy*ny;
        if(lateral*shift<0){
          car.vx-=nx*lateral;car.vy-=ny*lateral;
          car.speed=Math.hypot(car.vx,car.vy);
          car.longitudinalSpeed=car.vx*Math.cos(car.heading)+car.vy*Math.sin(car.heading);
        }
        car.hitWall=true;
      }
      car.elevation=below?height(s):0;
      car.pitch=below?pitch(s):0;
      if(below)car.offroad=false;
      return car;
    }
    return Object.freeze({from,to,ramp,split,half,height,pitch,axis,lower,station,follow,constrain,lane});
  }
  function create(surface,tunnel,urban=false){
    const {center,depth,half,ramp,throats}=tunnel;
    const clamp=x=>Math.max(0,Math.min(1,x));
    const ease=x=>.5-.5*Math.cos(Math.PI*clamp(x));
    const heightAt=s=>{
      const inside=half+ramp-Math.abs(surface.gap(center,s));
      return inside>0?-depth*ease(inside/ramp):0;
    };
    const pitchAt=s=>Math.atan((heightAt(s+.5)-heightAt(s-.5)));
    const fork=urban>=3?A.JapanWest.create(surface,urban):urban?underpass(surface):null;
    function radiusAt(s){
      let radius=surface.roadRadius;
      for(const [mid,span,inset] of throats)
        radius-=inset*ease((span-Math.abs(surface.gap(mid,s)))/75);
      return fork?.twin?radius+(fork.apron-radius)*fork.approach(fork.station(s)):radius;
    }
    const field=surface.boundary;
    const rails=field.loops.map(loop=>({closed:true,points:loop.map(([x,y])=>
      [x,y,heightAt(surface.project({x,y}).s)])}));
    const boundary=Object.freeze({...field,rails});
    // A single continuous level. Use the same height contract as bridges
    // without adding a crossing, a collision patch or an invisible obstacle.
    const bridge=Object.freeze({specs:[],fieldAt:()=>field,covered:()=>false,heightAt,pitchAt,boundary});
    return Object.freeze({...surface,bridge,boundary,radiusAt,tunnel,...(fork?{fork}:{})});
  }
  // Elevation is independent of bridge clearance. Only terrain contributes
  // grade forces, so the existing overpass keeps its original dynamics.
  function terrain(surface,rows,south,bank){
    const deck=south?surface.bridge:surface.bridge && A.BridgeSurface.create({...surface,definition:CGPArcadeData.koreaBoundaryV3});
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
      [x,y,z+(bank?bank.height({x,y},surface.project({x,y}).s,rise):rise(surface.project({x,y}).s))])}));
    const boundary=Object.freeze({...base,rails});
    const bridge=Object.freeze({specs:[],covered:()=>false,fieldAt:()=>base,...deck,boundary,
      heightAt:s=>rise(s)+(deck?.heightAt(s)||0),
      pitchAt:s=>grade(s)||(deck?.pitchAt(s)||0)});
    function spread(s){
      const [a,tip,b]=south,t=surface.gap(tip,s);
      return ease(Math.max(0,Math.min(1,(t+tip-a)/112,(b-tip-t)/112)));
    }
    const radiusAt=s=>surface.roadRadius+south[3]*spread(s);
    // Stagger the turn-in line and apex with driver and lap. Traffic,
    // avoidance and the ordinary passing planner always have priority.
    function southLine(s,index,lap){
      const phase=surface.gap(south[1],s);
      return ((index+lap)%3-1)*spread(s)*6*Math.tanh((phase+79)/44);
    }
    return Object.freeze({...surface,bridge,boundary,terrain:{rows,grade,rise},
      ...(south?{south,radiusAt,southLine}:{})});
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
    if(surface.radiusAt)local.roadRadius=surface.radiusAt(car.s);
    const fork=surface.fork,s=fork?.station(car.s);
    const below=fork?.lower(car);
    if(fork&&!fork.at&&s>1930&&s<2595&&fork.lane(car)>0)local.roadRadius=surface.outerRadius;
    const slope=below?fork.pitch(s):surface.terrain?surface.terrain.grade(car.s):surface.bridge.pitchAt(car.s);
    if(slope&&car.longitudinalSpeed){
      // Signed gravity along the vehicle axis, also when reversing.
      const heading=below&&fork.at?fork.at(s).ang:surface.at(car.s).ang;
      const along=Math.cos(car.heading-heading)*Math.sign(car.longitudinalSpeed);
      p={...p,rollingDrag:p.rollingDrag+9.81/p.metersPerUnit*Math.sin(slope)*along};
    }
    if(below&&fork.at){
      const underground={...local,roadRadius:fork.halfAt(s),boundary:{blocksFootprint:()=>false},
        project:point=>fork.project(point,car.s)};
      return base.step(car,input,underground,p,dt);
    }
    if(surface.bank){
      // Inward component of the bank normal, shared by every driver.
      const slope=surface.bank.slope(car.s);
      if(slope&&input.steer<0)p={...p,maxLateralAcceleration:p.maxLateralAcceleration+9.81*slope/p.metersPerUnit};
    }
    if(surface.ford){
      // Integrate resistance over distance, independent of frame rate. A
      // stopped car sees no water drag, and there is no state to reset.
      const wet=surface.ford.depth(car.s);
      if(wet>0){
        const loss=10/(3.6*p.metersPerUnit);
        // At race speed the bow wave absorbs most drive thrust. Leave
        // low-speed acceleration intact for recovery from a standing start.
        const speed=Math.abs(car.longitudinalSpeed);
        const load=wet*Math.min(1,Math.max(0,(speed-38)/34));
        p={...p,acceleration:p.acceleration*(1-.78*load),
          rollingDrag:p.rollingDrag+wet*speed*loss/surface.ford.integral};
      }
    }
    const next=base.step(car,input,local,p,dt);
    if(surface.radiusAt)next.offroad=surface.project(next,next.s).distance>surface.radiusAt(next.s);
    if(fork&&!fork.at&&s>1930&&s<2595&&fork.lane(next)>0)next.offroad=false;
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
    landscape(surface,version,profile){
      if(surface.id==="italy"&&profile?.circuit===2){
        const road=terrain(surface,profile.terrain);
        const blend=t=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,t)));
        function radiusAt(s){
          const u=(s%surface.g.len+surface.g.len)%surface.g.len;
          const grid=blend((400-u)/210)+blend((u-3080)/240);
          const town=blend((u-510)/135)*blend((1150-u)/160);
          return surface.roadRadius+4*grid-2.7*town;
        }
        return Object.freeze({...road,landscape:true,rivieraGP:true,radiusAt});
      }
      if(surface.id==="canada"&&version===2){
        // The northbound return arm opposite the timber span at 2700.
        // Two low banks keep the bed clear of the room floor.
        const center=1632,half=20,fade=8;
        const ford=Object.freeze({center,half,level:.64,integral:2*half-fade,
          depth:s=>Math.max(0,Math.min(1,(half-Math.abs(surface.gap(center,s)))/fade))});
        const rows=[relief.canada[0],[1540,1583,1586,1626,2.4],
          [1638,1678,1681,1724,2.4],relief.canada[1]];
        if(profile?.carousel){
          const {timber,carousel}=profile,r=surface.outerRadius;
          const [a,b,c,d]=carousel,h=r*Math.tan(17*Math.PI/180);
          rows.splice(3,1,[a,b,c,d,h],relief.canada[1].map((v,i)=>i===4?v:v+timber-2700));
          const weight=s=>{
            const u=surface.gap(a,s);
            return .5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,u/(b-a),(d-a-u)/(d-c))));
          };
          const slope=s=>weight(s)*h/r;
          function height(car,s,rise){
            const k=slope(s);
            if(!k)return rise(s);
            const p=surface.at(s);
            const lane=(car.y-p.y)*Math.cos(p.ang)-(car.x-p.x)*Math.sin(p.ang);
            return k*Math.max(0,r+lane);
          }
          function gradients(car){
            const p=surface.at(car.s),angle=car.heading-p.ang;
            const lane=(car.y-p.y)*Math.cos(p.ang)-(car.x-p.x)*Math.sin(p.ang);
            const grade=(r+lane)*(slope(car.s+.5)-slope(car.s-.5)),k=slope(car.s);
            return {pitch:Math.atan(grade*Math.cos(angle)+k*Math.sin(angle)),
              roll:Math.atan(grade*Math.sin(angle)-k*Math.cos(angle))};
          }
          const bank=Object.freeze({timber,carousel,slope,height,
            roll:car=>slope(car.s)?gradients(car).roll:0,
            place(car){
              if(slope(car.s)){
                car.elevation=height(car,car.s);
                car.pitch=gradients(car).pitch;
              }
              return car;
            }});
          return Object.freeze({...terrain(surface,rows,null,bank),landscape:true,ford,bank});
        }
        return Object.freeze({...terrain(surface,rows),landscape:true,ford});
      }
      // Both Italian summits keep their original ramp and plateau stations.
      // Landscape 1 remains pinned to the original gradients in saved weekends.
      const rows=surface.id==="italy"&&version===2
        ? relief.italy.map(([a,b,c,d],i)=>[a,b,c,d,i===0?38:18])
        : relief[surface.id];
      const road=terrain(surface,rows);
      return surface.id==="bahrain"?road:Object.freeze({...road,landscape:true});
    }});
  A.JapanRoad=Object.freeze({create});
})();
