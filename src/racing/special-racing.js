(() => {
  "use strict";
  const A=globalThis.CGPArcade,S=A.SpecialItems,Hz=120;
  const fresh=()=>({version:1,active:0,cool:0,held:false,hits:0,flash:0,targets:{}});
  function validate(s,g,ids,tick){
    const int=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
    if(!s||Object.keys(s).sort().join()!==Object.keys(fresh()).sort().join()||s.version!==1||
      !int(s.active,S.seconds(g)*Hz)||!int(s.cool,S.cooldown(g)*Hz)||s.cool&&s.active||
      typeof s.held!=="boolean"||!int(s.hits,tick*12)||!int(s.flash,60)||!s.targets||typeof s.targets!=="object"||Array.isArray(s.targets))
      throw Error("Ungültiger Spezial-Timer.");
    let count=0;
    for(const [id,t] of Object.entries(s.targets)){
      if(!g.ripper||!ids.includes(id)||!t||Object.keys(t).sort().join()!=="count,lock,slow,touch"||
        !int(t.count,tick)||!int(t.lock,600)||!int(t.slow,360)||typeof t.touch!=="boolean"||
        (t.slow&&t.lock!==t.slow+240)||(!t.slow&&t.lock>240)||t.lock&&!t.count||t.slow&&!s.hits)throw Error("Ungültiger Ripper-Kontakt.");
      count+=t.count;
    }
    if(s.hits>count||s.flash&&!s.hits)throw Error("Ungültiger Treffer.");
  }
  // Independent counter-based stream. Final avalanche mixes adjacent episode IDs.
  function roll(key){
    let h=2166136261;
    for(let i=0;i<key.length;i++)h=Math.imul(h^key.charCodeAt(i),16777619);
    h=Math.imul(h^(h>>>16),0x7feb352d);
    h=Math.imul(h^(h>>>15),0x846ca68b);
    return ((h^(h>>>16))>>>0)/4294967296;
  }
  function begin(s,g,pressed){
    if(pressed&&!s.held&&g.rocket&&!s.active&&!s.cool)s.active=S.seconds(g)*Hz;
    s.held=!!pressed;
  }
  function drive(s,g,e,input,surface,p,dt,wake){
    const v=e.car.longitudinalSpeed;
    // V2 suppresses only longitudinal surface drag. Keep offroad steering and grip.
    if(g.version===2&&e.player&&e.finishTime===null&&s.active)p={...p,offroadDrag:0};
    if(e.player&&e.finishTime===null&&s.active&&v>=0&&!input.brake){
      // Express independent thrust through the existing longitudinal integrator.
      p={...p,acceleration:p.acceleration*(input.throttle+(g.hybrid ? .35 : .5)),maxSpeed:p.maxSpeed*1.16};
      input={...input,throttle:1};
    }else if(e.player&&g.rocket&&s.cool&&v>p.maxSpeed*1.03){
      // Above the assisted envelope, smoothly wind down the governor.
      // Do not feed a moving cap back through the draft governor.
      wake=null;
      p={...p,maxSpeed:Math.max(p.maxSpeed,v-p.acceleration*.4*dt)};
    }else if(s.targets[e.id]?.slow&&e.finishTime===null){
      if(v>.82*p.maxSpeed)wake=null;
      p={...p,acceleration:p.acceleration*.65,maxSpeed:Math.max(.82*p.maxSpeed,v-p.acceleration*.28*dt)};
    }
    return A.Physics.step(e.car,input,surface,p,dt,wake);
  }
  function side(a,b,n,surface){
    const lateral=c=>Math.abs(n.x*Math.cos(c.heading)+n.y*Math.sin(c.heading))<.45;
    return !a.hitWall&&!b.hitWall&&!a.offroad&&!b.offroad&&lateral(a)&&lateral(b)&&
      Math.cos(a.heading-b.heading)>.8&&Math.abs((a.elevation||0)-(b.elevation||0))<1&&
      Math.abs(surface.gap(a.s,b.s))<9;
  }
  function shares(base,g,first,team){
    if(!g.steel)return base;
    const i=first?0:1, reduction=.2*(g.hybrid ? .7 : team==="t05"?1.1:1);
    const part=Math.max(.32,(base?.[i]??.5)*(1-reduction));
    return first?[part,1-part]:[1-part,part];
  }
  function end(s,g,seed,contacts,entries,player,onHit){
    if(s.active){if(!--s.active)s.cool=S.cooldown(g)*Hz;}
    else if(s.cool)s.cool--;
    if(s.flash)s.flash--;
    if(!g.ripper)return;
    for(const t of Object.values(s.targets)){
      if(t.slow)t.slow--;
      if(t.lock)t.lock--;
    }
    const touching=new Set();
    for(const c of contacts){
      const [a,b]=c.pair.map(i=>entries[i]);
      if(!a.player&&!b.player)continue;
      const id=a.player?b.id:a.id;
      touching.add(id);
      const t=s.targets[id]??={count:0,touch:false,slow:0,lock:0};
      if(c.side&&!t.touch&&!t.lock){
        t.lock=120;
        t.count++;
        if(roll(seed+":"+player+":"+id+":"+t.count)<S.probability(g)/100){
          t.slow=360;t.lock=600;s.hits++;s.flash=60;
          onHit?.(id,c.pair);
        }
      }
      t.touch=true;
    }
    for(const id in s.targets)if(!touching.has(id))s.targets[id].touch=false;
  }
  A.SpecialRacing=Object.freeze({fresh,validate,begin,drive,side,shares,end});
})();
