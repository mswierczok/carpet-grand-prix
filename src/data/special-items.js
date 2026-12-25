(() => {
  "use strict";
  const A=globalThis.CGPArcade;
  const names={rocket:"Party-Modus",steel:"Blechwalzen",ripper:"Reifen-Ripper"};
  const chance=[0,5,15,25];
  const check=ok=>{if(!ok)throw Error("Ungültige Spezialausrüstung.");};
  const probability=g=>(g.version===2?[0,10,20,30]:chance)[g.ripper];
  const empty=(version=1)=>({version,rocket:0,duration:0,steel:false,ripper:0,hybrid:false});
  const seconds=g=>g.rocket?1+g.duration:0;
  const cooldown=g=>g.rocket?25-5*(g.rocket-1-(g.version===2?0:g.duration)):0;
  function validate(g){
    check(g&&Object.keys(g).sort().join()===Object.keys(empty()).sort().join()&&[1,2].includes(g.version));
    check([g.rocket,g.duration,g.ripper].every(n=>Number.isInteger(n)&&n>=0&&n<=3));
    if(g.version===2)check(g.duration===Math.max(0,g.rocket-1));
    check(g.duration<=Math.max(0,g.rocket-1)&&typeof g.steel==="boolean"&&typeof g.hybrid==="boolean");
    check((!g.hybrid||g.steel&&g.rocket)&&g.rocket+g.ripper+Number(g.steel)<=4);
    return g;
  }
  const title=(id,level)=>names[id]+"+".repeat(level-1);
  function summary(id,g){
    if(id==="rocket")return seconds(g)+" s Schub / "+cooldown(g)+" s Abklingzeit";
    if(id==="steel")return "Stabiler im Seitenkontakt · −2 % Kurvengrip";
    return probability(g)+" % Trefferchance · 3 s verlangsamen";
  }
  function options(g,extra,team){
    const offers=[];
    if(g.rocket<3)offers.push({id:"rocket",label:title("rocket",g.rocket+1),
      description:g.version===2?summary("rocket",{...g,rocket:g.rocket+1,duration:g.rocket})+" · Taste E":g.rocket?summary("rocket",g)+" → +1 s Schub oder −5 s Pause":"1 s Schub / 25 s Abklingzeit · Taste E"});
    if(!g.steel)offers.push({id:"steel",label:names.steel,description:summary("steel",g)+(team==="t05"?" · Labor +10 % Stabilitätsbonus":"")});
    if(g.ripper<3)offers.push({id:"ripper",label:title("ripper",g.ripper+1),
      description:(g.ripper?probability(g)+" → ":"")+summary("ripper",{...g,ripper:g.ripper+1})});
    // A real, temporary two-part setup instead of a duplicate fourth card.
    if(extra&&offers.length>=2)offers.push({id:"loan",label:"Doppeltest · Leihpaket",
      description:"Nur nächstes Wochenende: "+offers.slice(-2).map(o=>g.version===2?o.label+" ("+o.description+")":o.label).join(" + ")});
    return offers;
  }
  function equip(g,id){
    if(id==="steel")g.steel=true;
    else if(id==="ripper")g.ripper++;
    else{
      check(g.version===1&&g.rocket?["rocket-duration","rocket-cooldown"].includes(id):id==="rocket");
      g.rocket++;
      if(g.version===2)g.duration=g.rocket-1;
      else if(id==="rocket-duration")g.duration++;
    }
  }
  function replay(run,base){
    const g=empty(run.version===6?2:1),team=run.campaign.teamId,events={},items=[];
    let loan=null,receipt=null;
    check(Array.isArray(run.decisions)&&run.decisions.length<=3);
    const generate=nodeId=>{
      const source=base[nodeId];
      check(source);
      return events[nodeId]={typeId:source.typeId,offers:options(g,source.offers.length===4,team)};
    };
    for(const {nodeId,choiceId:id} of run.decisions){
      const {offers}=generate(nodeId);
      const has=k=>offers.some(o=>o.id===k);
      loan=null;
      if(id==="hybrid"){
        check(team==="t02"&&!g.hybrid&&!g.steel&&!g.rocket);
        g.hybrid=g.steel=true;g.rocket=1;
        receipt={version:2,nodeId,componentIds:["rocket","steel"]};
      }else if(["loan","loan-duration","loan-cooldown"].includes(id)){
        check(has("loan")&&((g.version===1&&g.steel&&g.rocket)?id!=="loan":id==="loan"));
        const borrowed={...g};
        for(const o of offers.slice(-3,-1))equip(borrowed,o.id==="rocket"&&g.rocket?id.replace("loan","rocket"):o.id);
        loan={id:"loan",components:offers.slice(-3,-1).map(o=>o.id),onlyTrack:A.RunMap.outgoing(nodeId)[0],gear:borrowed,name:offers.at(-1).description,description:offers.slice(-3,-1).map(o=>summary(o.id,borrowed)).join(" · "),effects:[]};
      }else{
        check(typeof id==="string"&&has(id.split("-")[0])&&(!id.includes("-")||id.startsWith("rocket-")));
        equip(g,id);
      }
    }
    for(const nodeId of Object.keys(base))if(!events[nodeId])generate(nodeId);
    for(const id of Object.keys(names))if(g[id])items.push({id,level:Number(g[id]),name:title(id,Number(g[id])),
      description:summary(id,g)+(g.hybrid&&id!=="ripper"?" · Hybrid 70 %":""),effects:[]});
    if(loan)items.push(loan);
    const gear=loan?.onlyTrack===run.campaign.trackId?loan.gear:g;
    return {events,gear:validate(gear),items,crew:[],constructor:{used:!!receipt,receipt}};
  }
  A.SpecialItems=Object.freeze({empty,probability,validate,replay,seconds,cooldown,summary,chance:Object.freeze(chance)});
})();
