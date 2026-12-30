(() => {
  "use strict";
  const A=globalThis.CGPArcade;
  // Both roads use progress along the exposed route. Interpolate the cellar
  // by its own arc length, preserving distance, yaw and grade during driving.
  function create(base,{terrain,from,to,offset,cellarPoints}){
    const surface=A.RoadTerrain.create(base,terrain),{len}=surface.g;
    const half=13,split=offset-half,apron=offset+half;
    const halfAt=()=>half;
    const station=s=>s%len<0?s%len+len:s%len;
    const lane=(car,p=surface.at(car.s))=>(car.y-p.y)*Math.cos(p.ang)-(car.x-p.x)*Math.sin(p.ang);
    const points=[];
    for(const [x,y] of cellarPoints){
      const p=points.at(-1);
      points.push({x,y,d:p?p.d+Math.hypot(x-p.x,y-p.y):0});
    }
    for(const [i,p] of points.entries()){
      const a=points[i-1],b=points[i+1];
      p.ang=a&&b?Math.atan2(b.y-a.y,b.x-a.x):-Math.PI/2;
    }
    const length=points.at(-1).d,scale=length/(to-from);
    const enter=from+105/scale,leave=to-110/scale;
    const height=surface.bridge.heightAt;
    const pitch=s=>Math.atan(height(s+.5/scale)-height(s-.5/scale));
    function index(d){
      let lo=0,hi=points.length-1;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(points[mid].d>d)hi=mid;
        else lo=mid;
      }
      return lo;
    }
    function at(s,lateral=0){
      const d=(s-from)*scale,i=index(d),p=points[i],q=points[i+1];
      const k=(d-p.d)/(q.d-p.d),dx=q.x-p.x,dy=q.y-p.y,ang=p.ang+k*(q.ang-p.ang);
      return {x:p.x+k*dx-lateral*Math.sin(ang),y:p.y+k*dy+lateral*Math.cos(ang),ang,s};
    }
    function project(car,hint=null,range=16){
      const d=hint===null?0:(station(hint)-from)*scale;
      const last=hint===null?points.length-2:index(d+range);
      let best=Infinity,s=0;
      for(let i=index(d-range);i<=last;i++){
        const p=points[i],q=points[i+1],dx=q.x-p.x,dy=q.y-p.y;
        const t=Math.max(0,Math.min(1,((car.x-p.x)*dx+(car.y-p.y)*dy)/(dx*dx+dy*dy)));
        const cost=(car.x-p.x-t*dx)**2+(car.y-p.y-t*dy)**2;
        if(cost<best){best=cost;s=from+(p.d+t*(q.d-p.d))/scale;}
      }
      return {...at(s),distance:Math.sqrt(best),s:hint===null?s:hint+surface.gap(hint,s)};
    }
    const ease=k=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,k)));
    function approach(s){
      return ease((135-Math.min(Math.abs(s-from),Math.abs(s-to)))/95);
    }
    function radiusAt(s){
      return surface.roadRadius+(apron-surface.roadRadius)*approach(station(s));
    }
    function limitAt(s){
      if(s<from||s>to)return surface.outerRadius;
      const dx=at(s,-half).x-surface.at(s).x;
      return Math.min(surface.outerRadius,dx);
    }
    // Both centre lines progress north. Even at the mouths the centre of a
    // legal car stays on its side of this separator. No extra save state.
    function lower(car){
      const s=station(car.s);
      return s>from+1e-6&&s<to-1e-6&&car.x>at(s,-half).x;
    }
    function constrain(previous,car,p){
      const s=station(car.s),old=station(previous.s);
      const entering=(old<=from||old>=to)&&s>from&&s<to;
      const below=lower(previous)||(entering&&lane(car)>split);
      if(!below&&(s<=from||s>=to||limitAt(s)>=surface.outerRadius))return car;
      const point=below?project(car,previous.s):surface.at(car.s);
      if(below){
        // The chord at a mouth can start a fraction beyond the tangent
        // used by the main road. Hand back only once both planes agree.
        let u=station(point.s);
        if(u<=from+1e-6||u>=to-1e-6){
          const main=surface.project(car,previous.s),v=station(main.s);
          if(v<=from||v>=to){
            car.s=main.s;
            car.offroad=main.distance>radiusAt(car.s);
            car.elevation=height(car.s);
            car.pitch=surface.bridge.pitchAt(car.s);
            return car;
          }
          u=Math.max(from+1e-5,Math.min(to-1e-5,u));
        }
        car.s=previous.s+surface.gap(previous.s,u);
        car.offroad=false;
        car.elevation=height(u);
        car.pitch=pitch(u);
      }
      const a=car.heading-point.ang;
      const width=p.halfWidth*Math.abs(Math.cos(a))+p.halfLength*Math.abs(Math.sin(a))+.25;
      const l=lane(car,point),left=below?-half:-Infinity,right=below?half:limitAt(s);
      const shift=Math.min(right-width,Math.max(left+width,l))-l;
      if(shift){
        const nx=-Math.sin(point.ang),ny=Math.cos(point.ang);
        car.x+=nx*shift;car.y+=ny*shift;
        const vn=car.vx*nx+car.vy*ny;
        if(vn*shift<0){
          car.vx-=nx*vn;car.vy-=ny*vn;
          car.speed=Math.hypot(car.vx,car.vy);
          car.longitudinalSpeed=car.vx*Math.cos(car.heading)+car.vy*Math.sin(car.heading);
        }
        car.hitWall=true;
      }
      return car;
    }
    const follow=(car,command,choose,traffic,index)=>A.FranceAI.follow(road,fork,car,command,choose,traffic,index);
    const fork=Object.freeze({cellar:true,from,to,enter,leave,offset,half,halfAt,apron,approach,
      split,scale,height,pitch,station,at,project,lower,lane,limitAt,follow,constrain,timing:surface});
    // The main collision polygon is bypassed only on the cellar route.
    // Replace its visible east rope with the actual separator, leaving the
    // two 26-unit mouths open and retaining all generated pit contours.
    const rails=surface.boundary.rails.map(r=>{
      const ring=r.points.slice(0,-1);
      const cut=ring.map(([x,y])=>{
        const p=surface.project({x,y});
        return p.s>=from-.01&&p.s<=to+.01&&lane({x,y},p)>0;
      });
      const i=cut.findIndex((v,i)=>!v&&cut.at(i-1));
      if(i<0)return r;
      const points=[];
      for(let j=i;!cut[j];j=(j+1)%ring.length)points.push(ring[j]);
      return {points,closed:false};
    });
    const separator=[];
    const n=Math.ceil((to-from)/3);
    for(let i=0;i<=n;i++){
      const s=i===n?to:from+(to-from)*i/n,p=surface.at(s,limitAt(s));
      separator.push([p.x,p.y,height(s)]);
    }
    rails.push({points:separator,closed:false});
    const boundary=Object.freeze({...surface.boundary,rails});
    const bridge=Object.freeze({...surface.bridge,boundary});
    const road=Object.freeze({...surface,bridge,boundary,landscape:true,radiusAt,fork});
    return road;
  }
  A.FranceRoad=Object.freeze({create});
})();
