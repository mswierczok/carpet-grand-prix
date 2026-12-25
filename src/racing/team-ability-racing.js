(() => {
  "use strict";
  const A=globalThis.CGPArcade,T=A.TeamAbilities,cache=new WeakMap();
  const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const stateFields=['active','activeUntil','cooldownUntil','turnSign','turnDistance','previousTurnSign','previousTurnAt','lastS','brakeSeconds','brakeStart','brakeCurve','challenge','challengeContact','activations','activeSeconds','wallContacts'];
  const fresh=(challenge=false)=>({active:false,activeUntil:0,cooldownUntil:0,turnSign:0,turnDistance:0,previousTurnSign:0,previousTurnAt:0,lastS:null,brakeSeconds:0,brakeStart:0,brakeCurve:false,
    challenge:challenge?'waiting':'none',challengeContact:false,activations:0,activeSeconds:0,wallContacts:0});
  function validateForSession(model,playerTeam,trackId){
    T.validateDescriptor(model);
    if(model.gear){
      const g=model.gear;
      if(g.hybrid&&playerTeam!=="t02"||g.rocket+g.ripper+Number(g.steel)>3&&
        !g.hybrid&&!["t03","t09"].includes(playerTeam))throw Error("Ausrüstung passt nicht zum Team.");
    }
    if(model.challenge&&(model.challenge.trackId!==trackId||playerTeam!==T.get('sector-poker').teamId))throw Error('Sektor-Poker passt nicht zum Spieler oder zur Strecke.');
  }
  function validateState(v,now=null,teamId=null){
    if(!v||Object.keys(v).sort().join(',')!==[...stateFields].sort().join(','))throw Error('Ungültiger gespeicherter Fähigkeitszustand.');
    for(const k of ['activeUntil','cooldownUntil','turnDistance','previousTurnAt','brakeSeconds','brakeStart','activations','activeSeconds','wallContacts'])if(!Number.isFinite(v[k])||v[k]<0||v[k]>1e9)throw Error('Ungültiger Fähigkeits-Timer.');
    if(![0,-1,1].includes(v.turnSign)||![0,-1,1].includes(v.previousTurnSign)||!(v.lastS===null||Number.isFinite(v.lastS))||typeof v.active!=='boolean'||typeof v.brakeCurve!=='boolean'||typeof v.challengeContact!=='boolean'||!['none','waiting','tracking','passed','failed'].includes(v.challenge)||!Number.isInteger(v.activations)||!Number.isInteger(v.wallContacts))throw Error('Ungültiger Fähigkeitsfortschritt.');
    if(now!==null){const def=T.get(teamId),duration=def.values.duration||.15,cooldown=def.values.cooldown||0;
      if(def.type!=='racing'&&(v.active||v.activeUntil!==0||v.cooldownUntil!==0||v.activeSeconds!==0||v.activations!==0||v.wallContacts!==0))throw Error('Strategische Fähigkeiten besitzen keine Rennboni.');
      if(v.activeUntil>now+duration+.00001||v.cooldownUntil>now+cooldown+.00001||v.activeSeconds>now+.00001)throw Error('Fähigkeitszustand liegt außerhalb des Rennverlaufs.');}
    return v;
  }
  function curvature(surface,s){const a=surface.at(s-6),b=surface.at(s+6);return angle(b.ang-a.ang)/12;}
  const road=c=>!c.offroad&&!c.hitWall;
  function neighbor(entry,other,surface,p,rangeMeters,side=false){
    const a=entry.car,b=other.car;if(entry.id===other.id||entry.finishTime!==null||other.finishTime!==null||!road(a)||!road(b)||Math.abs((a.elevation||0)-(b.elevation||0))>2||Math.cos(a.heading-b.heading)<.75)return false;
    const g=surface.gap(a.s,b.s),dx=b.x-a.x,dy=b.y-a.y,along=dx*Math.cos(a.heading)+dy*Math.sin(a.heading),lat=-dx*Math.sin(a.heading)+dy*Math.cos(a.heading),len=2*p.halfLength;
    if(side){if(Math.abs(g)>len*1.25||Math.abs(along)>len||Math.abs(lat)<p.halfWidth*1.15||Math.abs(lat)>p.halfWidth*3.5)return false;}
    else if(g<len*.6||g>rangeMeters/p.metersPerUnit||along<len*.4||Math.hypot(dx,dy)>rangeMeters/p.metersPerUnit||Math.abs(g-along)>Math.max(len*1.5,g*.25))return false;
    // Validate the shared local corridor, not just Euclidean proximity. This
    // rejects parallel road arms, hairpins, separate decks and crossing paths.
    for(const f of [.25,.5,.75]){const s=a.s+g*f,point={x:a.x+dx*f,y:a.y+dy*f},pr=surface.project(point,s);
      if(pr.distance>surface.roadRadius-p.halfWidth*.5||!surface.boundary.contains(point,s)||
        (surface.bridge&&Math.abs(surface.bridge.heightAt(s)-((a.elevation||0)+((b.elevation||0)-(a.elevation||0))*f))>1.5))return false;}
    return true;
  }
  function parameters(p,acceleration,response,grip){
    if(!acceleration&&!response&&!grip)return p;
    if(!cache.has(p))cache.set(p,new Map());const group=cache.get(p),key=[acceleration,response,grip].join(':');
    if(!group.has(key))group.set(key,Object.freeze({...p,acceleration:p.acceleration*(1+acceleration),steerResponse:p.steerResponse*(1+response),steerReturnResponse:p.steerReturnResponse*(1+response),maxLateralAcceleration:p.maxLateralAcceleration*(1+grip)}));
    return group.get(key);
  }
  function prepare(entry,entries,input,surface,p,now,dt,{isolated=false}={}){
    const def=T.get(entry.id),v=def.values,s=entry.ability,c=entry.car,kmh=c.longitudinalSpeed*p.metersPerUnit*3.6,k=curvature(surface,c.s),sign=Math.abs(k)>=(v.minCurvature??.004)?Math.sign(k):0;
    const clean=entry.finishTime===null&&road(c)&&!c.hitCar&&c.longitudinalSpeed>0,allowed=def.type==='racing'&&def.permission[entry.player?'player':'ai'];
    let acceleration=0,response=0,grip=0,wakeGain=1,active=false;
    const trigger=(duration,cooldown)=>{s.activeUntil=now+duration;s.cooldownUntil=now+cooldown;s.activations++;};
    if(allowed&&clean){
      switch(def.id){
        case 'red-wall':active=now<s.activeUntil;break;
        case 'lateral-thinker':active=kmh<=v.maxKmh&&kmh>5&&Math.abs(k)>=v.minCurvature&&Math.abs(input.steer)>=v.minSteer&&Math.sign(input.steer)===Math.sign(k);if(active)response=v.response;break;
        case 'rhythm-change':{
          const distance=s.lastS===null?0:c.s-s.lastS,aligned=sign&&Math.sign(input.steer)===sign&&Math.abs(input.steer)>.2&&kmh>=v.minKmh;
          if(distance<0||distance>p.maxSpeed*dt*3){s.turnSign=0;s.turnDistance=0;s.previousTurnSign=0;}
          if(aligned){
            if(sign!==s.turnSign){s.previousTurnSign=s.turnDistance>=v.minDistance?s.turnSign:0;s.previousTurnAt=now;s.turnSign=sign;s.turnDistance=0;}
            s.turnDistance+=Math.max(0,distance);
            if(s.previousTurnSign===-sign&&s.turnDistance>=v.minDistance&&now-s.previousTurnAt<=v.maxInterval&&now>=s.cooldownUntil){trigger(v.duration,v.cooldown);s.previousTurnSign=0;}
          }else if(now-s.previousTurnAt>v.maxInterval){s.previousTurnSign=0;s.turnDistance=0;s.turnSign=0;}
          active=now<s.activeUntil;if(active){response=v.response;grip=v.grip;}break;
        }
        case 'hunter':active=!isolated&&kmh>=v.minKmh&&input.throttle>.5&&input.brake===0&&entries.some(o=>neighbor(entry,o,surface,p,v.rangeMeters));if(active)acceleration=v.acceleration;break;
        case 'predator-reflex':{
          if(input.brake>=.4&&c.longitudinalSpeed>0){if(s.brakeSeconds===0)s.brakeStart=c.longitudinalSpeed;s.brakeSeconds+=dt;s.brakeCurve ||= Math.abs(k)>=v.minCurvature||Math.abs(curvature(surface,c.s+25))>=v.minCurvature;}
          else{if(input.throttle>.5&&s.brakeSeconds>=v.minBrakeSeconds&&(s.brakeStart-c.longitudinalSpeed)*p.metersPerUnit*3.6>=v.minSlowdownKmh&&s.brakeCurve&&now>=s.cooldownUntil)trigger(v.duration,v.cooldown);s.brakeSeconds=0;s.brakeStart=0;s.brakeCurve=false;}
          active=now<s.activeUntil;if(active)acceleration=v.acceleration;break;
        }
        case 'slipstream-pirate':active=!isolated&&entry.slipstream?.strength>0&&entry.slipstream.sourceId!==null;if(active)wakeGain=v.wakeMultiplier;break;
        case 'gap-courage':active=!isolated&&kmh>=v.minKmh&&entries.some(o=>neighbor(entry,o,surface,p,0,true));if(active){acceleration=v.acceleration;response=v.response;}break;
      }
    }else if(!clean){s.brakeSeconds=0;s.brakeStart=0;s.brakeCurve=false;s.turnDistance=0;s.turnSign=0;s.previousTurnSign=0;}
    if(active&&!s.active&&!['rhythm-change','predator-reflex','red-wall'].includes(def.id))s.activations++;
    if(active)s.activeSeconds+=dt;s.active=active;s.lastS=c.s;
    return {parameters:parameters(p,acceleration,response,grip),wakeGain,active};
  }
  function collisionShares(a,b,normal,teamA,teamB){
    const eligible=(c,id)=>{if(!id)return false;const d=T.get(id);return d.id==='red-wall'&&d.permission.ai&&road(c)&&!c.offroad&&Math.abs(-Math.sin(c.heading)*normal.x+Math.cos(c.heading)*normal.y)>.85;};
    if(Math.cos(a.heading-b.heading)<.8)return null;
    const first=eligible(a,teamA),second=eligible(b,teamB);if(first===second)return null;
    const reduction=T.get('t04').values.displacementReduction,share=.5+(second?1:-1)*.5*reduction;return [share,1-share];
  }
  function observe(entry,previousTiming,qualifying){
    const s=entry.ability;if(!s||!entry.player||qualifying||s.challenge==='none'||s.challenge==='passed'||s.challenge==='failed')return;
    const hit=entry.car.hitCar||entry.car.hitWall||entry.car.offroad;
    if(s.challenge==='waiting'&&previousTiming.nextGate===1&&entry.timing.nextGate===2){s.challenge='tracking';s.challengeContact=!!hit;}
    else if(s.challenge==='tracking'){
      s.challengeContact ||= !!hit;
      if(previousTiming.nextGate===2&&entry.timing.nextGate===0)s.challenge=s.challengeContact?'failed':'passed';
    }
  }
  function recover(s){s.active=false;s.activeUntil=0;s.brakeSeconds=0;s.brakeCurve=false;s.turnDistance=0;s.turnSign=0;s.previousTurnSign=0;s.lastS=null;if(s.challenge==='tracking')s.challenge='failed';}
  function hint(entry,entries,surface,p){
    if(T.get(entry.id).id!=='race-oracle'||!entry.player||entry.car.longitudinalSpeed<15)return null;
    const front=entries.filter(o=>neighbor(entry,o,surface,p,T.get('t01').values.rangeMeters)).sort((a,b)=>surface.gap(entry.car.s,a.car.s)-surface.gap(entry.car.s,b.car.s))[0];
    if(!front||front.player)return null;
    const lane=front.driver.lane,bend=angle(surface.at(front.car.s+90).ang-surface.at(front.car.s+20).ang);
    if(Math.abs(lane)<.1)return 'Hält die Ideallinie';
    if(Math.abs(bend)<.08)return lane>0?'Plant eine Linie rechts':'Plant eine Linie links';
    const inside=Math.sign(lane)===Math.sign(bend);return front.driver.defending===entry.id?(inside?'Verteidigt innen':'Verteidigt außen'):(inside?'Plant die Innenlinie':'Weicht nach außen aus');
  }
  A.TeamAbilityRacing=Object.freeze({fresh,validateForSession,validateState,curvature,neighbor,prepare,collisionShares,observe,recover,hint});
})();
