(() => {
  "use strict";
  const A = globalThis.CGPArcade;
  const freeze = x => { if (x && typeof x === 'object') { Object.values(x).forEach(freeze); Object.freeze(x); } return x; };
  const ability = (teamId,id,name,type,description,status,values,condition) => ({version:1,teamId,id,name,type,description,status,values,condition,
    permission:{player:true,ai:type==='racing'}});
  // Published V1 values are frozen. Changes require a new ability model.
  const all = freeze([
    ability('t01','race-oracle','Das Rennorakel','information','Zeigt die tatsächlich geplante Linie eines nahen KI-Gegners.','implemented',{rangeMeters:35},'Relevanter Gegner voraus; gespeicherte KI-Linienabsicht verfügbar.'),
    ability('t02','constructor','Der Konstrukteur','strategic','Einmal pro Run zwei kompatible Items desselben Angebots zu einem Hybrid verbinden.','items-required',{retention:.70,uses:1},'Manuelle Wahl bei einer echten Item-Auswahl; derzeit noch nicht verfügbar.'),
    ability('t03','sector-poker','Sektor-Poker','strategic','Optional Sektor 2 der ersten Rennrunde ohne Kontakt schaffen; nächstes Event erhält einen Zusatzplatz.','partial',{sector:2,extraOffers:1},'Vor dem Wochenende annehmen. Zusatzbelohnungen benötigen echte Event-Inhalte.'),
    ability('t04','red-wall','Die Rote Mauer','racing','Seitliche Fahrzeugkontakte verdrängen dein Auto weniger.','implemented',{displacementReduction:.30},'Seitlicher, gleichgerichteter Kontakt auf der Fahrbahn; genügend Raum für stabile Auflösung.'),
    ability('t05','development-lab','Entwicklungslabor','strategic','Zugelassene technische Upgrade-Boni werden um ein Zehntel verstärkt.','items-required',{bonusAmplification:.10},'Nur ausdrücklich geeignete erworbene Upgrades; keine Basisleistung. Item-System folgt.'),
    ability('t06','lateral-thinker','Querdenker','racing','Reagiert in langsamen, engen Kurven etwas schneller auf Lenkbefehle.','implemented',{response:.03,maxKmh:65,minSteer:.55,minCurvature:.012},'Echte enge Kurve, niedrige Geschwindigkeit und passender großer Lenkeinschlag.'),
    ability('t07','rhythm-change','Rhythmuswechsel','racing','Nach einer schnellen Schikane kurz bessere Lenkreaktion und mehr Grip.','implemented',{response:.02,grip:.01,duration:1.5,cooldown:4,minKmh:75,minCurvature:.004,minDistance:12,maxInterval:2.5},'Zwei tatsächlich gefahrene entgegengesetzte Kurven; keine Gerade oder Lenk-Wackelbewegung.'),
    ability('t08','hunter','Der Jäger','racing','Beim Beschleunigen hinter einem nahen Gegner etwas mehr Motorleistung.','implemented',{acceleration:.015,rangeMeters:35,minKmh:15},'Aktiver Gegner im selben lokalen Streckenkorridor und auf derselben Höhe voraus.'),
    ability('t09','improviser','Improvisationstalent','strategic','Jedes Event bietet einen zusätzlichen Auswahlplatz; weiterhin nur eine Wahl.','partial',{extraOffers:1},'Gespeicherte zusätzliche Angebote; vorhandene Testevents enthalten noch keine wirksamen Belohnungen.'),
    ability('t10','predator-reflex','Raubtierreflex','racing','Nach echtem Kurvenbremsen beim Herausbeschleunigen kurz mehr Beschleunigung.','implemented',{acceleration:.02,duration:1.2,cooldown:3.5,minBrakeSeconds:.18,minSlowdownKmh:8,minCurvature:.003},'Ausreichende Bremsdauer und reale Verzögerung vor/in einer Kurve, danach Gas.'),
    ability('t11','slipstream-pirate','Windschattenpirat','racing','Verstärkt ausschließlich die vorhandene gültige Windschattenwirkung.','implemented',{wakeMultiplier:1.25},'Gültiger nativer Windschatten; ohne Windschatten kein Vorteil.'),
    ability('t12','gap-courage','Mut zur Lücke','racing','Beim echten Nebeneinanderfahren etwas mehr Lenkreaktion und Beschleunigung.','implemented',{response:.015,acceleration:.01,minKmh:20},'Aktiver Gegner unmittelbar seitlich im selben Streckenabschnitt.'),
    ability('t13','workshop-miracle','Werkstattwunder','strategic','Nach jedem bestandenen Rennen eine kleine Fahrzeugverbesserung für den restlichen Run wählen.','implemented',{bonus:.0075,maxUses:3,stats:['acceleration','braking','grip']},'Eine gespeicherte Wahl pro bestandenem Nicht-Finalrennen; wirksam ab dem nächsten Wochenende.'),
  ]);
  const get = id => { const d=all.find(x=>x.teamId===id||x.id===id); if(!d)throw Error('Unbekannte Teamfähigkeit.');return d; };
  const emptyUpgrades = () => ({acceleration:0,braking:0,grip:0});
  function validateDescriptor(v) {
    if(v?.version===4){
      const {gear,...model}=v;
      A.SpecialItems.validate(gear);
      validateDescriptor({...model,version:3});
      if(Object.values(v.itemUpgrades).some(Boolean))throw Error("Unzulässige Altboni.");
      return freeze(JSON.parse(JSON.stringify(v)));
    }
    if(v?.version===3){
      const {startAbility,...model}=v;
      A.RunRewards.start(startAbility);
      validateDescriptor({...model,version:2});
      return freeze(JSON.parse(JSON.stringify(v)));
    }
    if(v?.version===2){
      const b=v.itemUpgrades;
      if(Object.keys(v).sort().join(',')!=='challenge,itemUpgrades,playerUpgrades,version'||!b||
        Object.keys(b).sort().join(',')!=='acceleration,braking,grip,handling,topSpeed'||
        Object.values(b).some(n=>!Number.isFinite(n)||n<-.02||n>.075))throw Error('Ungültiger Item-Build.');
      validateDescriptor({version:1,challenge:v.challenge,playerUpgrades:v.playerUpgrades});
      return freeze(JSON.parse(JSON.stringify(v)));
    }
    if(!v||v.version!==1||Object.keys(v).sort().join(',')!=='challenge,playerUpgrades,version')throw Error('Unbekanntes Teamfähigkeitsmodell. Der Spielstand bleibt erhalten.');
    const u=v.playerUpgrades;
    if(!u||Object.keys(u).sort().join(',')!=='acceleration,braking,grip'||Object.values(u).some(n=>!Number.isFinite(n)||n<0||n>get('workshop-miracle').values.bonus*get('workshop-miracle').values.maxUses+1e-9))throw Error('Ungültige Werkstattentwicklung.');
    if(v.challenge!==null&&(!v.challenge||Object.keys(v.challenge).sort().join(',')!=='sector,trackId'||v.challenge.sector!==2||typeof v.challenge.trackId!=='string'))throw Error('Ungültiges Sektor-Poker-Ziel.');
    return freeze(JSON.parse(JSON.stringify(v)));
  }
  function condition(ability){
    return ({
      t02:"Einmal im Run. Kombinierbar sind Teile desselben Angebots, ausgenommen Crew.",
      t03:"Vor dem Wochenende annehmen. Bei Erfolg und Weiterkommen gibt es vier Angebote.",
      t05:"Werkstattteile erhalten 10 % mehr Bonus. Der Grundwert bleibt gleich.",
      t09:"Vier Angebote pro Event. Du wählst eine Belohnung.",
    })[ability.teamId]||ability.condition;
  }
  // Keep the V1 lookup intact for historical saves and native racing rules.
  const currentDefinitions=freeze(all.map(a=>({...a,version:2,status:"implemented",condition:condition(a)})));
  const current=id=>currentDefinitions[all.indexOf(get(id))];
  A.TeamAbilities=freeze({version:1,all,get,current,emptyUpgrades,validateDescriptor});
})();
