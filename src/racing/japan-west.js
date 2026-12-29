(() => {
  "use strict";
  // Use the same station for the direction marker and the city junction.
  function crossing(surface){
    const x=surface.g.pts.map(p=>p.x),y=surface.g.pts.map(p=>p.y);
    return 23*Math.max((Math.max(...x)-Math.min(...x))/150,(Math.max(...y)-Math.min(...y))/90);
  }
  // Distances on the west loop are measured along its own centreline. Only
  // standings and sector order use the equivalent distance on the main road.
  function westLoop(surface,version=5){
    const twin=version===5,from=945,to=2240,depth=31;
    const apron=surface.outerRadius-2.5;
    const half=twin?surface.roadRadius:version===4?15:10;
    const offset=twin?-apron/2:version===4?-18.5:-15,split=twin?0:offset+half;
    const ease=k=>.5-.5*Math.cos(Math.PI*Math.min(1,Math.max(0,k)));
    // Two equal lanes through each mouth. Widen only below the upper deck.
    const halfAt=s=>twin?apron/2+(half-apron/2)*ease((Math.min(s-from,to-s)-28)/100):half;
    const approach=s=>twin?ease(Math.max(Math.min(s-from+138,from+179-s),Math.min(s-to+281,to+127-s))/74):0;
    const station=s=>((s%surface.g.len)+surface.g.len)%surface.g.len;
    const start=surface.at(from,offset),end=surface.at(to,offset);
    const points=[{...start,d:0}];
    function curve(ax,ay,bx,by,x,y){
      const p=points.at(-1);
      for(let i=1;i<=48;i++){
        const t=i/48,u=1-t,last=points.at(-1);
        const X=u**3*p.x+3*u*u*t*ax+3*u*t*t*bx+t**3*x;
        const Y=u**3*p.y+3*u*u*t*ay+3*u*t*t*by+t**3*y;
        points.push({x:X,y:Y,d:last.d+Math.hypot(X-last.x,Y-last.y)});
      }
    }
    curve(start.x+3,start.y-57,209,196,209,153);
    curve(209,94,283,94,283,153);
    curve(283,221,291,314,278,360);
    curve(266,402,194,449,199,491);
    curve(204,546,307,535,377,550);
    curve(420,559,end.x-35,end.y-2,end.x,end.y);
    const length=points.at(-1).d,scale=length/(to-from),entry=89,exit=137;
    const enter=from+entry/scale,leave=to-exit/scale;
    const height=s=>-depth*.5*(1-Math.cos(Math.PI*Math.max(0,Math.min(1,(s-from)*scale/entry,(to-s)*scale/exit))));
    const pitch=s=>Math.atan(height(s+.5/scale)-height(s-.5/scale));
    function index(d){
      let lo=0,hi=points.length-1;
      while(hi-lo>1){const mid=(lo+hi)>>1;if(points[mid].d>d)hi=mid;else lo=mid;}
      return lo;
    }
    function at(s,lane=0){
      const d=(s-from)*scale,i=index(d),p=points[i],q=points[i+1];
      const k=(d-p.d)/(q.d-p.d),dx=q.x-p.x,dy=q.y-p.y,ang=Math.atan2(dy,dx);
      return {x:p.x+k*dx-lane*Math.sin(ang),y:p.y+k*dy+lane*Math.cos(ang),ang,s};
    }
    function project(car,hint,range=16){
      const d=(station(hint)-from)*scale,last=index(d+range);
      let best=Infinity,s=0;
      for(let i=index(d-range);i<=last;i++){
        const p=points[i],q=points[i+1],dx=q.x-p.x,dy=q.y-p.y;
        const t=Math.max(0,Math.min(1,((car.x-p.x)*dx+(car.y-p.y)*dy)/(dx*dx+dy*dy)));
        const cost=(car.x-p.x-t*dx)**2+(car.y-p.y-t*dy)**2;
        if(cost<best){best=cost;s=from+(p.d+t*(q.d-p.d))/scale;}
      }
      return {...at(s),distance:Math.sqrt(best),s:hint+surface.gap(hint,s)};
    }
    const lower=c=>station(c.s)>from&&station(c.s)<to&&c.elevation<0;
    const lane=(car,p=surface.at(car.s))=>(car.y-p.y)*Math.cos(p.ang)-(car.x-p.x)*Math.sin(p.ang);
    // Sample the parapet in main road coordinates. The two lanes diverge
    // through the first bend and gradually converge on the lower straight.
    const wall=[];
    for(const [a,b] of [[from,enter],[leave,to]]){
      const samples=[];
      for(let i=0;i<=48;i++){
        const u=a+(b-a)*i/48,edge=at(u,halfAt(u));
        const p=surface.project(edge,b===enter?from+40:to-60);
        samples.push({s:p.s,l:lane(edge,p)});
      }
      wall.push(samples);
    }
    function limitAt(s){
      for(const row of wall){
        if(s<row[0].s||s>row.at(-1).s)continue;
        for(let i=1;i<row.length;i++){
          const a=row[i-1],b=row[i];
          if(s<=b.s&&b.s>a.s)return a.l+(b.l-a.l)*(s-a.s)/(b.s-a.s);
        }
      }
      return -Infinity;
    }
    // The upper rope field is irrelevant underground. Resolve against the
    // side walls below instead, including after car-to-car impulses.
    function constrain(previous,car,p){
      const s=station(car.s),old=station(previous.s);
      const entering=(old<=from&&s>from&&s<from+5)||(old>=to&&s<to&&s>to-5);
      const below=lower(previous)||(entering&&lane(car)<split);
      if(version>=4&&!below&&(s<=from||s>=to))return car;
      const wallEdge=below?-halfAt(s):limitAt(s);
      if(!Number.isFinite(wallEdge))return car;
      const point=below?project(car,previous.s):surface.at(car.s);
      if(below){
        car.s=point.s;
        const u=station(car.s);
        car.offroad=false;
        car.elevation=u<=from+.0001||u>=to-.0001?0:Math.min(-.00001,height(u));
        car.pitch=pitch(u);
      }
      const a=car.heading-point.ang;
      const width=p.halfWidth*Math.abs(Math.cos(a))+p.halfLength*Math.abs(Math.sin(a))+.25;
      const l=lane(car,point),left=below?-halfAt(station(car.s)):wallEdge,right=below?halfAt(station(car.s)):Infinity;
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
    function follow(car,command,choose,traffic){
      const s=station(car.s),below=lower(car);
      if(!below&&(s<856||s>from+105&&s<to-207||s>to+65))return command;
      const look=Math.min(36,Math.max(17,car.speed*.38));
      const target=below?at(s+look/scale):surface.at(s+look,s<from&&choose?(version===4?-14:offset):twin?12:7);
      const delta=Math.atan2(target.y-car.y,target.x-car.x)-car.heading;
      const steer=Math.max(-1,Math.min(1,Math.sin(delta)*1.6));
      if(!below)return {...command,steer};
      let limit=85;
      for(let d=0;d<72;d+=8){
        const t=s+d/scale,angle=at(t+11/scale).ang-at(t-11/scale).ang;
        limit=Math.min(limit,Math.sqrt(150*22/Math.max(.001,Math.abs(Math.sin(angle)))+170*d));
      }
      for(const other of traffic){
        const gap=surface.gap(car.s,other.s)*scale;
        if(gap>0&&gap<48&&lower(other))limit=Math.min(limit,Math.max(12,other.speed+(gap-15)*2));
      }
      return {steer,throttle:car.speed<limit?1:0,brake:car.speed>limit+1?1:0};
    }
    const gate=surface.checkpoints[1];
    const timing={checkpoints:surface.checkpoints.map((g,i)=>i===1?{...gate,...at(gate.s),minLane:-half,maxLane:half}:g)};
    return Object.freeze({from,to,enter,leave,offset,half,halfAt,apron,approach,twin,split,scale,height,pitch,station,at,project,lower,lane,follow,constrain,timing});
  }
  globalThis.CGPArcade.JapanWest=Object.freeze({create:westLoop,crossing});
})();
