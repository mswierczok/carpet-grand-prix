(() => {
  "use strict";
  const A=globalThis.CGPArcade, T=A.TeamAbilities, clone=x=>JSON.parse(JSON.stringify(x));
  const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const need=(v,m='Ungültiger Teamfähigkeitszustand.')=>{if(!v)throw Error(m);};
  const keys=(o,list)=>need(o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join(',')===[...list].sort().join(','));
  const stats=['acceleration','braking','grip'];
  function initial(teamId){return {version:1,id:T.get(teamId).id,state:{workshop:[],challenges:[],constructor:{used:false,receipt:null}}};}
  function pendingWorkshop(run){
    if(run.version<2||run.campaign.teamId!=='t13'||run.status!=='active')return null;
    const last=run.campaign.completed.at(-1),node=last&&A.RunMap.get(last.trackId);
    return node&&!node.final&&last.order.find(e=>e.teamId===run.campaign.teamId).position<=node.cutoff&&
      !run.teamAbility.state.workshop.some(c=>c.trackId===last.trackId)?last.trackId:null;
  }
  function upgrades(run,excludeTrack=null){
    const result=T.emptyUpgrades();
    if(run.version>=2)for(const choice of run.teamAbility.state.workshop)if(choice.trackId!==excludeTrack)result[choice.stat]+=T.get('t13').values.bonus;
    return result;
  }
  function descriptor(run){
    return run.version<2?null:T.validateDescriptor({
      ...(run.version>=3?{version:2,itemUpgrades:A.RunRewards.totals(run.build,run.campaign.trackId)}:{version:1}),
      ...(run.version>=4?{version:3,startAbility:run.startAbility}:{}),
      ...(run.version===5?{version:4,gear:A.RunRewards.replay(run).gear}:{}),
      playerUpgrades:upgrades(run,run.campaign.trackId),
      challenge:run.teamAbility.state.challenges.some(c=>c.trackId===run.campaign.trackId)?{trackId:run.campaign.trackId,sector:2}:null});
  }
  function generatedEvents(run,base){
    if(run.version>=3)return A.RunRewards.events(run);
    const events=clone(base),extra=(id,suffix,label)=>events[id].offers.push({id:events[id].typeId+'-'+suffix,label,
      description:'Zusätzlicher gespeicherter Angebotsplatz. Dieses Test-Event hat noch keine wirksamen Item- oder Crew-Belohnungen.'});
    if(run.version<2)return events;
    if(run.campaign.teamId==='t09')for(const id of Object.keys(events))for(let i=0;i<T.get('t09').values.extraOffers;i++)extra(id,'improviser-'+i,'Improvisation: zusätzlicher Angebotsplatz');
    for(const c of run.teamAbility.state.challenges)if(c.status==='passed'){
      const event=run.route[run.route.indexOf(c.trackId)+1];
      if(event&&A.RunMap.get(event)?.kind==='event')extra(event,'sector-poker','Sektor-Poker: zusätzlicher Angebotsplatz');
    }
    return events;
  }
  function validateRun(run){
    const c=run.campaign,ability=run.teamAbility;
    keys(ability,['version','id','state']);need(ability.version===1&&ability.id===T.get(c.teamId).id);
    const s=ability.state;keys(s,['workshop','challenges','constructor']);
    need(Array.isArray(s.workshop)&&s.workshop.length<=T.get('t13').values.maxUses&&new Set(s.workshop.map(v=>v.trackId)).size===s.workshop.length);
    need(c.teamId==='t13'||s.workshop.length===0);
    for(const w of s.workshop){keys(w,['trackId','stat']);const record=c.completed.find(r=>r.trackId===w.trackId),node=A.RunMap.get(w.trackId);
      need(record&&node&&!node.final&&record.order.find(e=>e.teamId===c.teamId).position<=node.cutoff&&stats.includes(w.stat));}
    need(s.workshop.every((w,i)=>w.trackId===c.completed[i]?.trackId));
    need(Array.isArray(s.challenges)&&s.challenges.length<=4&&new Set(s.challenges.map(v=>v.trackId)).size===s.challenges.length);
    need(c.teamId==='t03'||s.challenges.length===0);
    for(const q of s.challenges){keys(q,['trackId','sector','status']);need(q.sector===2&&run.route.includes(q.trackId)&&A.RunMap.get(q.trackId)?.kind==='race'&&['pending','passed','failed'].includes(q.status));
      const record=c.completed.find(r=>r.trackId===q.trackId);need((q.status==='pending')===!record);}
    keys(s.constructor,['used','receipt']);if(run.version===2)need(s.constructor.used===false&&s.constructor.receipt===null,
      'Der Konstrukteur benötigt eine echte Item-Auswahl. Ein vorgetäuschtes Hybrid-Item wird nicht geladen.');
    const expected=s.workshop.map(w=>({source:'workshop-miracle',trackId:w.trackId,stat:w.stat,bonus:T.get('t13').values.bonus}));
    need(equal(run.build.vehicleUpgrades,expected));
    if(run.version>=3){
      const built=A.RunRewards.replay(run);
      need(equal(built.items,run.build.items)&&equal(built.crew,run.build.crew)&&equal(built.constructor,s.constructor),'Die Belohnungen stimmen nicht mit den Entscheidungen überein.');
      if(c.teamId==='t13')need(s.workshop.length>=run.route.filter(id=>A.RunMap.get(id)?.kind==='event').length);
    }else need(equal(run.build.items,[])&&equal(run.build.crew,[]));
    for(const name of ['driverDevelopment','passiveAbilities','synergies'])need(Array.isArray(run.build[name])&&run.build[name].length===0);
    if(c.weekend&&s.challenges.some(q=>q.trackId===c.trackId&&q.status!=='pending')){const q=s.challenges.find(q=>q.trackId===c.trackId),actual=c.weekend.session.state.entries.find(e=>e.id===c.teamId)?.ability?.challenge;need(q.status===(actual==='passed'?'passed':'failed'));}
    if(c.weekend)need(equal(c.weekend.config.teamAbilities,descriptor(run)),'Das Wochenende darf seine Teamfähigkeit oder Entwicklung nicht wechseln.');
  }
  function chooseWorkshop(run,stat){
    need(pendingWorkshop(run)&&stats.includes(stat),'Keine offene Werkstattwunder-Entscheidung.');
    const next=clone(run),trackId=pendingWorkshop(run);next.teamAbility.state.workshop.push({trackId,stat});
    next.build.vehicleUpgrades.push({source:'workshop-miracle',trackId,stat,bonus:T.get('t13').values.bonus});return next;
  }
  function chooseChallenge(run){
    need(run.version>=2&&run.campaign.teamId==='t03'&&run.status==='active'&&run.startAbility!==null&&run.campaign.stage==='ready'&&!run.campaign.weekend,
      'Sektor-Poker muss vor dem Rennwochenende angenommen werden.');
    need(!run.teamAbility.state.challenges.some(q=>q.trackId===run.campaign.trackId),'Herausforderung bereits festgelegt.');
    const next=clone(run);next.teamAbility.state.challenges.push({trackId:run.campaign.trackId,sector:2,status:'pending'});return next;
  }
  function settle(run,weekend){
    if(run.version<2||weekend.qualifying||weekend.session.state.phase!=='finished')return;
    const q=run.teamAbility.state.challenges.find(c=>c.trackId===weekend.trackId&&c.status==='pending');
    if(q){const status=weekend.session.state.entries.find(e=>e.id===run.campaign.teamId).ability.challenge;
      q.status=status==='passed'?'passed':'failed';}
  }
  function compatible(before,after){
    if(before.version!==after.version||!equal(before.teamAbility?.id,after.teamAbility?.id))return false;
    if(before.version<2)return true;
    const a=before.teamAbility.state,b=after.teamAbility.state;
    return equal(a.workshop,b.workshop.slice(0,a.workshop.length))&&a.challenges.every((q,i)=>{
      const next=b.challenges[i];return next&&q.trackId===next.trackId&&q.sector===next.sector&&(q.status==='pending'||q.status===next.status);
    })&&(!a.constructor.used||equal(a.constructor,b.constructor));
  }
  // Reconstruct from the original catalog offer, never from UI-supplied values.
  // Only additive stat bonuses have an explicitly defined 70% composition.
  const itemStats=['acceleration','topSpeed','braking','handling','grip'];
  function effect(e){keys(e,['kind','stat','bonus']);need(e.kind==='stat'&&itemStats.includes(e.stat)&&Number.isFinite(e.bonus)&&Math.abs(e.bonus)<=.25,'Dieser Effekt besitzt noch keine sichere Hybrid-Regel.');}
  function item(v){keys(v,['id','name','hybridCompatible','effects']);need(typeof v.id==='string'&&v.id.length>0&&v.id.length<160&&typeof v.name==='string'&&v.name.length<160&&v.hybridCompatible===true&&Array.isArray(v.effects)&&v.effects.length>0&&v.effects.length<=10);v.effects.forEach(effect);}
  function combine(offer,ids){
    need(offer?.version===1&&offer.kind==='items'&&offer.consumed===false&&typeof offer.id==='string'&&Array.isArray(offer.items)&&offer.items.length>=2&&offer.items.length<=20,'Keine aktuelle echte Item-Auswahl.');
    need(offer.items.every(i=>i&&typeof i.id==='string'&&i.id.length>0)&&new Set(offer.items.map(i=>i.id)).size===offer.items.length);
    need(Array.isArray(ids)&&ids.length===2&&ids[0]!==ids[1]&&ids.every(id=>offer.items.some(i=>i.id===id)),'Genau zwei verschiedene Items desselben Angebots wählen.');
    const parts=ids.map(id=>offer.items.find(i=>i.id===id)),effects=[];parts.forEach(item);
    for(const p of parts)for(const e of p.effects){const prior=effects.find(x=>x.stat===e.stat);if(prior)prior.bonus+=e.bonus*T.get('t02').values.retention;else effects.push({...e,bonus:e.bonus*T.get('t02').values.retention});}
    effects.forEach(effect);
    let hash=2166136261;for(const c of JSON.stringify([offer.id,[...ids].sort()]))hash=Math.imul(hash^c.charCodeAt(0),16777619)>>>0;
    return {id:'hybrid-v1-'+hash.toString(16),name:parts.map(p=>p.name).join(' / '),hybridCompatible:true,effects};
  }
  function constructHybrid(state,offer,ids,actor){
    need(actor?.player===true&&actor.teamId==='t02','Nur der Alderwick-Spieler darf den Konstrukteur einsetzen.');
    need(state?.version===1&&state.used===false&&state.receipt===null&&Array.isArray(state.inventory),'Der Konstrukteur wurde bereits verbraucht oder ist nicht verfügbar.');
    const hybrid=combine(offer,ids);need(!state.inventory.some(i=>i.id===hybrid.id||ids.includes(i.id))); 
    return {state:{version:1,used:true,receipt:{offer:clone(offer),componentIds:[...ids],hybrid:clone(hybrid)},inventory:[...clone(state.inventory),hybrid]},offer:{...clone(offer),consumed:true}};
  }
  function validateConstruction(state){
    keys(state,['version','used','receipt','inventory']);need(state.version===1&&typeof state.used==='boolean'&&Array.isArray(state.inventory)&&state.inventory.every(i=>i&&typeof i.id==='string')&&new Set(state.inventory.map(i=>i.id)).size===state.inventory.length);
    if(!state.used)need(state.receipt===null);else{const r=state.receipt;keys(r,['offer','componentIds','hybrid']);item(r.hybrid);need(equal(combine(r.offer,r.componentIds),r.hybrid)&&r.componentIds.length===2&&new Set(r.componentIds).size===2&&!state.inventory.some(i=>r.componentIds.includes(i.id))&&state.inventory.filter(i=>equal(i,r.hybrid)).length===1);}
    return clone(state);
  }
  function enhanceUpgrade(v,actor){
    need(actor?.player===true&&actor.teamId==='t05','Nur der Eisenbach-Spieler nutzt das Entwicklungslabor.');
    need(v&&typeof v.id==='string'&&Array.isArray(v.effects));const base=v.baseEffects||v.effects;base.forEach(effect);
    const effects=base.map(e=>({...e,bonus:e.bonus*(e.bonus>0&&v.technical===true&&v.labEligible===true?1+T.get('t05').values.bonusAmplification:1)}));
    if(v.baseEffects)need(equal(effects,v.effects),'Ungültige rekursive Upgrade-Verstärkung.');
    return {...clone(v),baseEffects:clone(base),effects};
  }
  A.TeamAbilityStrategy=Object.freeze({initial,pendingWorkshop,upgrades,descriptor,generatedEvents,validateRun,chooseWorkshop,chooseChallenge,settle,compatible,combine,constructHybrid,validateConstruction,enhanceUpgrade});
})();
