(() => {
  "use strict";
  const A = globalThis.CGPArcade;
  const labels = { acceleration:"Beschleunigung", braking:"Bremskraft", grip:"Kurvengrip", handling:"Lenkreaktion", topSpeed:"Höchsttempo" };
  const names = Object.keys(labels);
  const describe = effects => effects.map(({stat,bonus}) =>
    labels[stat]+" "+(bonus>0?"+":"")+String(Math.round(bonus*100000)/1000).replace(".",",")+" %").join(" · ");
  // Stable IDs keep the seed draw identical to formats 1–3.
  const starts = Object.freeze([
    ["Ruhige Hand", "handling", .015],
    ["Improvisation", "braking", .015],
    ["Teamgeist", "grip", .01],
    ["Technikblick", "topSpeed", .005],
    ["Mut zum Start", "acceleration", .01],
    ["Gute Vorbereitung", "braking", .0075, "grip", .005],
  ].map(([name,stat,bonus,second,extra],i) => {
    const effects = [Object.freeze({stat,bonus})];
    if(second) effects.push(Object.freeze({stat:second,bonus:extra}));
    return Object.freeze({id:"start-placeholder-"+(i+1),name,implemented:true,effects:Object.freeze(effects),
      description:describe(effects)+" für dein Auto in jedem Qualifying und Rennen bis zum Run-Ende."});
  }));
  function start(id) {
    const ability = starts.find(a=>a.id===id);
    if(!ability) throw Error("Unbekannte Startfähigkeit.");
    return ability;
  }
  function withStart(values,id) {
    const combined = {...values};
    for(const {stat,bonus} of start(id).effects) combined[stat]+=bonus;
    return combined;
  }
  const pools = {
    workshop: [
      ["injection","Einspritzung",{acceleration:1.5}], ["brakes","Sportbremsen",{braking:2}],
      ["suspension","Radaufhängung",{handling:1.5}], ["tires","Haftreifen",{grip:1.5}],
    ],
    training: [
      ["apex","Scheitelpunkt",{grip:1}], ["turn","Einlenken",{handling:2}],
      ["trail","Bremsdosierung",{braking:1.5}], ["slalom","Slalom",{handling:1,grip:.5}],
    ],
    recruitment: [
      ["lea","Lea",{acceleration:1},"Motorentechnikerin"], ["noa","Noa",{grip:1},"Reifeningenieur"],
      ["mira","Mira",{topSpeed:.75},"Aerodynamikerin"], ["leo","Leo",{braking:1,handling:.5},"Mechaniker"],
    ],
    deal: [
      ["boost","Überdruck",{acceleration:2.5,grip:-1}], ["wing","Flacher Flügel",{topSpeed:1.5,grip:-1}],
      ["downforce","Abtrieb",{grip:2.5,topSpeed:-.75}], ["bias","Bremsbalance",{braking:3,handling:-1}],
    ],
    service: [
      ["warm","Reifen vorwärmen",{grip:2}], ["tune","Motor abstimmen",{acceleration:2}],
      ["pads","Beläge einfahren",{braking:2.5}], ["align","Spur einstellen",{handling:3}],
    ],
  };
  const catalog = Object.entries(pools).flatMap(([type,rows])=>rows.map(([id,name,values,role])=>{
    const effects = Object.entries(values).map(([stat,n])=>Object.freeze({kind:"stat",stat,bonus:n/100}));
    return Object.freeze({id,name,type,icon:"./assets/campaign/items/"+id+".svg",role:role||null,effects:Object.freeze(effects),
      hybridCompatible:type!=="recruitment",labEligible:type==="workshop"});
  }));
  function reward(id,teamId) {
    const entry=catalog.find(i=>i.id===id);
    if(!entry) throw Error("Unbekannte Belohnung.");
    // Never serialize presentation metadata into a reward or hybrid receipt.
    const {icon,...item}=entry;
    return teamId==="t05" && item.labEligible
      ? A.TeamAbilityStrategy.enhanceUpgrade({...item,technical:true},{player:true,teamId}) : item;
  }
  // Disjoint pools per stage prevent repeat components even after construction.
  // Workshop and training are always accessible in the first fork.
  function legacyEvents(run) {
    const team=run.campaign.teamId;
    let seed=run.seed;
    const take=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
    const first=take(2)?["training","workshop"]:["workshop","training"];
    const support=take(2)?"service":"recruitment";
    const other=support==="service"?"recruitment":"service";
    const [left,right]=take(2)?["deal",other]:[other,"deal"];
    // C leads to F, E to G, D to either. Swap the outside categories.
    const types=[...first,right,support,left,left,right];
    const nodes=A.RunMap.phase.nodes.filter(n=>n.kind==="event");
    return Object.fromEntries(nodes.map(({id},index)=>{
      const typeId=types[index], pool=catalog.filter(i=>i.type===typeId);
      const previous=run.route[run.route.indexOf(id)-1];
      const poker=run.teamAbility.state.challenges.some(c=>c.trackId===previous&&c.status==="passed");
      const count=3+(team==="t09"?A.TeamAbilities.get(team).values.extraOffers:
        poker?A.TeamAbilities.get("t03").values.extraOffers:0);
      const offers=[];
      for(let j=0;pool.length;j++){
        const item=reward(pool.splice(take(pool.length),1)[0].id,team);
        if(j<count)offers.push({id:item.id,label:item.name,
          description:[item.role,describe(item.effects),typeId==="service"?"Nächstes Wochenende":"Bis Run-Ende"].filter(Boolean).join(" · ")});
      }
      return [id,{typeId,offers}];
    }));
  }
  const special=run=>A.SpecialItems.replay(run,legacyEvents(run));
  const events=run=>run.version===5?special(run).events:legacyEvents(run);
  function constructionOffer(nodeId,content){
    return {version:1,id:nodeId,kind:"items",consumed:false,items:content.offers.map(o=>{
      const {id,name,hybridCompatible,effects}=reward(o.id);
      return {id,name,hybridCompatible,effects};
    })};
  }
  function replay(run){
    if(run.version===5)return special(run);
    const teamId=run.campaign.teamId, items=[],crew=[];
    let constructor={used:false,receipt:null};
    if(!Array.isArray(run.decisions)||run.decisions.length>3)throw Error("Ungültige Eventanzahl.");
    for(const {nodeId,choiceId} of run.decisions){
      const content=run.eventContents[nodeId], type=content.typeId;
      let item;
      if(Array.isArray(choiceId)){
        const result=A.TeamAbilityStrategy.constructHybrid({version:1,...constructor,inventory:items},
          constructionOffer(nodeId,content),choiceId,{teamId,player:true});
        constructor={used:true,receipt:result.state.receipt};
        item=constructor.receipt.hybrid;
      }else{
        if(!content.offers.some(o=>o.id===choiceId))throw Error("Ungültige Eventwahl.");
        item=reward(choiceId,teamId);
      }
      const target=type==="recruitment"?crew:items;
      target.push({...item,nodeId,type,onlyTrack:type==="service"?A.RunMap.outgoing(nodeId)[0]:null});
    }
    return {items,crew,constructor};
  }
  function totals(build,trackId){
    const result=Object.fromEntries(names.map(k=>[k,0]));
    for(const item of [...build.items,...build.crew]){
      if(item.onlyTrack&&item.onlyTrack!==trackId)continue;
      for(const effect of item.effects)result[effect.stat]+=effect.bonus;
    }
    return result;
  }
  function canCombine(run,nodeId){
    if(run.version===5){
      const g=special(run).gear;
      return run.campaign.teamId==="t02"&&!g.steel&&!g.rocket;
    }
    return run.campaign.teamId==="t02" && !run.teamAbility.state.constructor.used &&
      constructionOffer(nodeId,run.eventContents[nodeId]).items.filter(i=>i.hybridCompatible).length>=2;
  }
  A.RunRewards=Object.freeze({version:1,starts,start,withStart,canCombine,catalog:Object.freeze(catalog),labels:Object.freeze(labels),events,replay,totals,describe,constructionOffer});
})();
