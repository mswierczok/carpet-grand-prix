(() => {
  "use strict";
  const A=globalThis.CGPArcade;
  // Station, lateral centre, half length, half width, height (road units).
  const banks=[[1120,-4,19,14,1.95],[1725,6,17,13,1.65],
    [2190,-7,21,15,2.1],[3105,3,18,14,1.8],[3515,-3,20,13,1.93]];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
  function snowHeight(bank,s,l){
    const [center,lane,length,width,h]=bank;
    const y=(l-lane)/width;
    const x=(s-center-2*Math.sin(3*y+center))/length;
    const r=x*x+y*y*(1+.14*Math.sin(x*5+center));
    return h*Math.max(0,1-r)**2*(1+.041*Math.sin(6*x+4*y)*Math.cos(8*y));
  }
  function create(surface){
    function ground(car){
      for(const bank of banks){
        const d=surface.gap(bank[0],car.s);
        if(Math.abs(d)>bank[2]+3)continue;
        const p=surface.at(car.s),l=(car.y-p.y)*Math.cos(p.ang)-(car.x-p.x)*Math.sin(p.ang);
        return snowHeight(bank,bank[0]+d,l);
      }
      return 0;
    }
    // Two axle slip angles drive the velocity vector. A damped yaw response
    // models inertia and the additional moment when the rear unloads.
    function planar(old,c,p,dt){
      const last=old.snow,ice=c.offroad,v=old.speed;
      const yaw=last?.yaw||0,slip=Math.atan2(old.vx*Math.sin(old.heading)-old.vy*Math.cos(old.heading),Math.max(1,old.longitudinalSpeed));
      const control=c.steering,steerMax=p.maxSteer/(1+p.steerSpeedReduction*(v/p.steerSpeedReference)**2);
      const load=smooth((v-(ice?10:28))/(ice?32:50))*smooth((Math.abs(control)/steerMax-.20)/.32);
      const loss=(last?.loss||0)+(load-(last?.loss||0))*(1-Math.exp(-dt*(load>(last?.loss||0)?22:5)));
      const snow=c.snow={yaw:0,wheel:control,loss,vz:0,air:false,landing:Math.max(0,(last?.landing||0)-dt)};
      if(last?.air){
        Object.assign(c,{vx:old.vx,vy:old.vy,speed:v,heading:old.heading+yaw*dt});
        Object.assign(snow,{yaw,loss:last.loss,wheel:last.wheel});
      }else if(old.longitudinalSpeed>8&&c.longitudinalSpeed>0){
        const restore=1-.52*snow.landing/.24;
        const grip=p.maxLateralAcceleration*(ice?.23:.97)*restore;
        const front=grip*.59,rear=grip*.54*(1-.65*loss);
        const assist=smooth((Math.abs(slip)-.03)/.155);
        const correction=clamp((slip*1.26+yaw*.034)*assist,-.46,.46);
        snow.wheel=clamp(control-correction,-p.maxSteer,p.maxSteer);
        const spin=yaw*p.wheelbase*.5/v;
        const fyFront=front*Math.tanh((snow.wheel+slip-spin)*6.8);
        const fyRear=rear*Math.tanh((slip+spin)*6);
        const turnLimit=p.maxLateralAcceleration*(ice?1.04:1)*restore/v;
        const target=clamp(v*Math.tan(control)/p.wheelbase,-turnLimit,turnLimit);
        const torque=(fyFront-fyRear)/p.wheelbase;
        const response=ice?22:21+46*(1-loss);
        snow.yaw=yaw+(target*(1+.13*loss)+.009*torque*loss-slip*assist*1.65-yaw)*(1-Math.exp(-dt*response));
        const active=Math.max(loss,smooth(Math.abs(slip)/.15),ice?1:0);
        const reserve=smooth((Math.abs(slip)-(ice?.25:.145))/(ice?.25:.175));
        const curve=(fyFront+fyRear)/v;// tyre force per unit mass, divided by speed
        const recovery=clamp(slip*(ice?4:8),-grip/v,grip/v);
        snow.yaw-=dt*reserve*(snow.yaw+recovery)*9;
        const rate=snow.yaw+slip*10;
        const travel=old.heading-slip+dt*(rate+(curve-rate)*active*(1-reserve)+reserve*(recovery-rate));
        c.heading=old.heading+dt*snow.yaw;
        const speed=Math.max(0,Math.min(Math.max(p.maxSpeed,v),v+c.longitudinalSpeed-old.longitudinalSpeed-v*dt*.36*slip*slip));
        c.vx=speed*Math.cos(travel);c.vy=speed*Math.sin(travel);c.speed=speed;
      }else return;
      c.longitudinalSpeed=c.vx*Math.cos(c.heading)+c.vy*Math.sin(c.heading);
      c.x=old.x+c.vx*dt;c.y=old.y+c.vy*dt;
    }
    function vertical(old,c,dt){
      const state=c.snow;
      if(!state)return c;
      if(c.hitWall)state.yaw=0;
      const groundNow=ground(c),prev=old.snow;
      if(!groundNow&&!prev?.air&&!prev?.vz)return c;
      const floor=c.elevation+groundNow;
      const gravity=20/A.Physics.parameters.metersPerUnit;
      const vz=(prev?.vz||0)-gravity*dt;
      const free=old.elevation+(vz+gravity*dt*.5)*dt;
      state.air=free>floor+.001&&(prev?.air||prev?.vz>0&&old.speed>38);
      if(state.air){
        c.elevation=free;state.vz=vz;
      }else{
        if(prev?.air)state.landing=.24;
        state.vz=clamp((floor-old.elevation)/dt,0,6.6);
        c.elevation=floor;
      }
      const incline=clamp(Math.atan2(state.air?vz:(c.elevation-old.elevation)/dt,Math.max(8,c.speed)),-.19,.19);
      c.pitch=old.pitch+(incline-old.pitch)*(1-Math.exp(-dt*16));
      return c;
    }
    function plan(car,input){
      if(!car.snow||car.speed<40)return input;
      const side=car.vy*Math.cos(car.heading)-car.vx*Math.sin(car.heading);
      const drift=Math.atan2(side,car.longitudinalSpeed);
      const brake=Math.abs(drift)>.44&&car.speed>70&&!car.snow.air;
      return {...input,steer:clamp(input.steer+drift*.12,-1,1),
        ...(brake?{throttle:0,brake:.3}:{})};
    }
    return Object.freeze({plan,planar,vertical,ground,banks,snowHeight});
  }
  // Like the tunnel and bridge adapters, keep this outside the shared
  // drivetrain. Install before RopeContact so sliding along a rail can
  // request the same free snow trajectory with an open boundary.
  const base=A.Physics,freeViews=new WeakMap();
  function step(previous,input,surface,p=base.parameters,dt=1/120){
    if(!surface.snowDrive)return base.step(previous,input,surface,p,dt);
    let free=freeViews.get(surface);
    if(!free){
      // The uncorrected asphalt prediction must never trigger a wall hit.
      free={...surface,boundary:{blocksFootprint:()=>false}};
      freeViews.set(surface,free);
    }
    const car=base.step(previous,input,free,p,dt);
    car.offroad=surface.project(previous,previous.s).distance>surface.roadRadius;
    surface.snowDrive.planar(previous,car,p,dt);
    const cs=Math.cos(car.heading),sn=Math.sin(car.heading);
    const corners=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>({
      x:car.x+a*p.halfLength*cs-b*p.halfWidth*sn,
      y:car.y+a*p.halfLength*sn+b*p.halfWidth*cs,
    }));
    if(surface.boundary ? surface.boundary.blocksFootprint(corners)
        : corners.some(q=>surface.project(q,previous.s).distance>surface.outerRadius)){
      Object.assign(car,{x:previous.x,y:previous.y,heading:previous.heading,
        vx:0,vy:0,speed:0,longitudinalSpeed:0,hitWall:true});
    }
    const local=surface.project(car,previous.s),nearest=surface.boundary?surface.project(car):local;
    car.s=surface.boundary&&local.distance>nearest.distance+surface.g.width*.25
      ? previous.s+surface.gap(previous.s,nearest.s):local.s;
    car.offroad=nearest.distance>surface.roadRadius;
    return car;
  }
  A.Physics=Object.freeze({...base,step});
  A.SnowDrive=Object.freeze({create});
})();
