(() => {
  "use strict";
  const A = globalThis.CGPArcade, C = A.CampaignConfig, R = A.RogueliteRun, M = A.RunMap;
  const S = A.RunStore, V = A.CampaignView, n = V.node, el = id => document.getElementById(id);
  const root = el("runApp"), results = A.ResultDetails.attach(root);
  const entryURL = new URL(location.href), query = entryURL.searchParams;
  const graphics = query.get("quality"), steering = Number(query.get("steeringSensitivity"));
  const difficulty = query.get("difficulty"), catchup = query.get("catchup");
  const teams = [...C.teams].sort((a, b) => Number(b.initiallyUnlocked) - Number(a.initiallyUnlocked));
  const stats = { acceleration: "Beschleunigung", braking: "Bremsleistung", grip: "Kurvengrip" };
  const views = [...root.querySelectorAll("[data-run-view]")], tabs = [...root.querySelectorAll("[data-run-tab]")];
  const screenTitles = {
    runSetup: "runTeamTitle", runDriverStep: "runDriverTitle", runAbilities: "runAbilityTitle",
    runJourney: "runMapTitle", runUnavailable: "runUnavailableTitle",
  };

  let stored = S.load(), view = "journey", step = "runSetup", preparing = false;
  let teamIndex = teams.findIndex(team => team.id === C.initialTeam), driverIndex = 0, selectedAbility = null;
  let resetConfirmedRaw, offeredRaw;
  const map = A.RunMapUI.attach(el("runMapBoard"), {
    viewport: el("runMapViewport"), stages: el("runStages"), previous: el("runMapPrevious"), next: el("runMapNext"), onInspect: inspectStation,
  });
  el("runMapLocate").onclick = () => {
    map.focus(stored.game.phase.currentNode);
    map.lookAt(undefined, true);
  };
  const focus = element => element?.focus({ preventScroll: true });

  function message(text) {
    el("runMessage").textContent = text;
    const modalMessage = root.querySelector("dialog[open] [data-run-dialog-message]");
    if (modalMessage) modalMessage.textContent = text;
  }

  function save(next) {
    if (!S.save(next)) {
      message("Nicht gespeichert. Der bisherige Stand bleibt erhalten. Bitte exportieren oder neu laden.");
      return false;
    }
    stored = S.load();
    message("");
    return true;
  }

  function activeScreen() {
    if (preparing || stored.status === "empty") return step;
    if (stored.status !== "valid") return "runUnavailable";
    return stored.game.startAbility === null ? "runAbilities" : "runJourney";
  }

  function focusScreen() {
    focus(el(view === "journey" ? screenTitles[activeScreen()] : view === "results" ? "runResultsTitle" : "runSaveTitle"));
  }

  function showTab(name, moveFocus = true) {
    view = name;
    for (const section of views) section.hidden = section.dataset.runView !== name;
    for (const button of tabs) {
      if (button.dataset.runTab === name) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
    if (name === "results") resultArchive();
    if (name === "save") savePreview();
    if (moveFocus) focusScreen();
    if (name === "journey") {
      if (activeScreen() === "runJourney") map.lookAt();
      promptWorkshop();
    }
  }

  for (const button of tabs) button.onclick = () => showTab(button.dataset.runTab);
  el("runOpenSave").onclick = () => showTab("save");

  function openDialog(dialog) {
    if (dialog.open) return;
    dialog.querySelector("[data-run-dialog-message]")?.replaceChildren();
    dialog.showModal();
    dialog.scrollTop = 0;
  }

  function info(title, ...content) {
    el("runInfoTitle").textContent = title;
    el("runInfoContent").replaceChildren(...content);
    openDialog(el("runInfoDialog"));
  }

  el("runHelp").onclick = () => {
    const goals = new Map(M.phase.nodes.filter(node => node.kind === "race")
      .map(node => [node.level, "P" + node.cutoff]));
    info("So spielst du die Kampagne",
      n("h3", "Vier Rennen bis zum Pokal"),
      n("p", "Erreiche in jedem Rennen mindestens die geforderte Platzierung. Im Finale zählt nur der Sieg."),
      n("p", [...goals.values()].join(" → "), "run-tag"),
      n("h3", "Wähle deine Route"),
      n("p", "Wische oder ziehe die Karte seitwärts. Die Zahlen springen zu den Rennstufen. Tippe auf eine Station, um die Details zu sehen. Erst wenn du ein Event betrittst, legst du die Route fest."),
      n("h3", "Fahren und pausieren"),
      n("p", "Das Qualifying bestimmt deinen Startplatz. Halte Gas und lenke mit dem anderen Daumen. Auf der Tastatur steuerst du mit den Pfeiltasten oder W, A, S und D. Das Zahnrad oder P öffnet die Pause."),
      n("p", "Auf der kleinen Karte bist du der goldene Punkt. Die anderen Wagen siehst du erst im Rennen."),
      n("h3", "Spielstand behalten"),
      n("p", "Speichere in der Pause, um später weiterzufahren. Bis zum Zieleinlauf kannst du die laufende Session in der Pause neu starten. Beim Rennneustart bleibt die Startaufstellung erhalten. Bestätigst du vor dem Zieleinlauf die Rückkehr zur Kampagnenübersicht, beginnt das Wochenende wieder beim Qualifying."));
  };

  function selector(id, prev, next, move) {
    const target = el(id);
    el(prev).onclick = () => move(-1);
    el(next).onclick = () => move(1);
    target.addEventListener("keydown", event => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    });
    let gesture;
    target.addEventListener("pointerdown", event => {
      if (event.pointerType === "touch" && event.isPrimary && !event.target.closest("button"))
        gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    target.addEventListener("pointercancel", () => { gesture = undefined; });
    target.addEventListener("pointerup", event => {
      if (gesture?.id !== event.pointerId) return;
      const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
      gesture = undefined;
      if (Math.abs(dx) >= 30 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? -1 : 1);
    });
  }

  function profile(target, art, ...content) {
    const image = n("div", undefined, "run-profile-art"), copy = n("div", undefined, "run-profile-copy");
    image.append(art);
    copy.append(...content);
    target.replaceChildren(image, copy);
  }

  function specialAbility(id){
    const ability=A.TeamAbilities.current(id);
    const condition={
      t02:"Kombiniere Party-Modus und Blechwalzen vor ihrem ersten Kauf. Der Gripnachteil bleibt vollständig erhalten.",
      t03:"Vor dem Wochenende annehmen. Bei Erfolg und Weiterkommen wird ein Doppeltest angeboten.",
      t05:"Blechwalzen erhalten 10 % mehr Stabilitätsbonus. Der Grundwert bleibt gleich.",
      t09:"Zusätzlich zur Einzelwahl kannst du zwei Teile für das nächste Wochenende leihen."
    }[id];
    return condition?{...ability,condition}:ability;
  }
  function teamDetails(ability) {
    const paragraphs = [
      n("p", ability.description), n("p", ability.condition),
      n("p", ability.permission.ai ? "Rennwirkung gilt für Spieler und KI." : "Strategie und Informationen stehen nur Spielern zur Verfügung."),
    ];
    if (ability.id === "constructor") paragraphs.push(n("p", `Je Komponente bleiben ${ability.values.retention * 100} % ihrer ursprünglichen Wirkung erhalten. Ohne Item-Auswahl bleibt die Aktivierung gesperrt.`));
    if (ability.id === "red-wall") paragraphs.push(n("p", `${ability.values.displacementReduction * 100} % weniger seitliche Kontaktverdrängung bei passender Kollision.`));
    if (ability.id === "workshop-miracle") paragraphs.push(n("p", `Je Wahl +${bonus(ability)} % Beschleunigung, Bremsleistung oder Kurvengrip. Höchstens ${ability.values.maxUses} Verbesserungen vor dem Finale.`));
    return paragraphs;
  }

  const teamTiles = teams.map((team, index) => {
    const tile = n("button", undefined, "run-team-tile");
    const car = V.car(team.id);
    car.alt = "";
    tile.type = "button";
    tile.dataset.team = team.id;
    tile.dataset.locked = String(!team.initiallyUnlocked);
    tile.title = team.name;
    tile.setAttribute("aria-label", `${team.name} · ${team.initiallyUnlocked ? "freigeschaltet" : "gesperrt"}`);
    const galleryName = team.name.replace(/^Scuderia /, "").replace(/ (?:Motorsport|Racing)$/, "");
    const label = n("span", galleryName);
    label.dataset.code = galleryName.slice(0, 3).toUpperCase();
    tile.append(car, label);
    tile.onclick = () => { teamIndex = index; showTeam(); };
    return tile;
  });
  el("runTeamGallery").append(...teamTiles);
  const teamStage = el("runTeamStage");
  const garage = A.RunMapUI.image("garage", "run-stage-backdrop");
  const redwood = A.RunMapUI.image("paddock", "campaign-car");
  redwood.alt = "Redwood GP in der Werkstatt";

  function showTeam() {
    const team = teams[teamIndex], ability = specialAbility(team.id), target = el("runTeams");
    target.dataset.team = team.id;
    target.dataset.locked = String(!team.initiallyUnlocked);
    el("runTeamCount").textContent = `${teamIndex + 1} / ${teams.length}`;
    el("runChooseDriver").disabled = !team.initiallyUnlocked;
    for (const tile of teamTiles) tile.setAttribute("aria-pressed", String(tile.dataset.team === team.id));
    if (team.id === C.initialTeam) teamStage.replaceChildren(redwood);
    else teamStage.replaceChildren(garage, V.car(team.id));
    el("runTeamProfile").replaceChildren(n("h3", team.name), n("p", ability.name),
      n("p", team.initiallyUnlocked ? "Freigeschaltet" : "Gesperrt", "run-tag"));
  }

  function portrait(driver) {
    if (driver.id !== "campaign-veteran-001" || driver.portrait) return V.portrait(driver);
    const path = "./assets/campaign/hartmann.webp";
    return V.portrait({ ...driver, portrait: A.OverworldImages?.[path] || path });
  }

  function showDriver() {
    const driver = C.getDriver(C.starters[driverIndex]), target = el("runDrivers");
    target.dataset.driver = driver.id;
    el("runDriverCount").textContent = `${driverIndex + 1} / ${C.starters.length}`;
    const points = n("ul");
    for (const text of driver.profile.strengths) points.append(n("li", "+ " + text));
    points.append(n("li", "− " + driver.profile.weaknesses[0]));
    profile(target, portrait(driver), n("p", driver.profile.archetype, "run-tag"), n("h3", driver.name), points);
    for (const tile of driverTiles) tile.setAttribute("aria-pressed", String(tile.dataset.driver === driver.id));
  }

  const driverTiles = C.starters.map((id, index) => {
    const driver = C.getDriver(id), button = n("button");
    button.type = "button";
    button.dataset.driver = id;
    button.setAttribute("aria-label", driver.name + " anzeigen");
    button.append(portrait(driver));
    button.onclick = () => { driverIndex = index; showDriver(); };
    return button;
  });
  el("runDriverChoices").append(...driverTiles);

  selector("runDriverSelector", "runPrevDriver", "runNextDriver", delta => {
    driverIndex = (driverIndex + delta + C.starters.length) % C.starters.length;
    showDriver();
  });
  el("runTeamInfo").onclick = () => {
    const team = teams[teamIndex], ability = specialAbility(team.id);
    info(team.name, ...(team.initiallyUnlocked ? [V.car(team.id)] : []),
      n("p", ability.name, "run-tag"), ...teamDetails(ability));
  };
  el("runDriverInfo").onclick = () => {
    const driver = C.getDriver(C.starters[driverIndex]), p = driver.profile;
    info(driver.name, n("p", `${p.archetype} · ${driver.age} Jahre · ${driver.nationality}`),
      n("p", p.description), n("p", "Stärken: " + p.strengths.join(" · ")),
      n("p", "Schwächen: " + p.weaknesses.join(" · ")));
  };
  el("runChooseDriver").onclick = () => {
    if (!teams[teamIndex].initiallyUnlocked) return;
    step = "runDriverStep";
    showDriver(); render(); focusScreen();
  };
  el("runBackTeam").onclick = () => {
    step = "runSetup";
    render(); focusScreen();
  };

  const startAbility = id => M.abilities.find(ability => ability.id === id);
  // Keep each value with its label even on narrow screens.
  const startSummary = id => startAbility(id).effects
    .map(effect => A.RunRewards.describe([effect]).replaceAll(" ", "\u00a0")).join(" · ");
  const insignia = {
    "start-placeholder-1": "M5 24a19 19 0 1 0 38 0 19 19 0 1 0-38 0 M7 20h34M24 24v18M9 34l15-14 15 14",
    "start-placeholder-2": "M28 6a12 12 0 0 0-13 16L5 33a6 6 0 0 0 9 9l12-12a12 12 0 0 0 15-14L32 23l-8-8 7-9Z",
    "start-placeholder-3": "M17 15a7 7 0 1 0 14 0 7 7 0 1 0-14 0 M11 40v-4a13 10 0 0 1 26 0v4zM10 12a6 6 0 0 0 0 12L4 30m34-18a6 6 0 0 1 0 12l6 6",
    "start-placeholder-4": "M3 24Q24-6 45 24Q24 54 3 24Z M16 24a8 8 0 1 0 16 0 8 8 0 1 0-16 0",
    "start-placeholder-5": "M9 43V7c12-8 18 7 31 0v21c-13 7-19-8-31 0 M9 17c12-8 18 7 31 0 M24 8v20",
    "start-placeholder-6": "M17 10H8v33h32V10h-9 M17 5h14v10H17Z M15 28l7 6 11-12",
  };
  function showAbilities(run) {
    el("runTeamAbility").textContent = run.version >= 2 ? A.TeamAbilities.get(run.campaign.teamId).name : "Historischer Run";
    const choices = el("runAbilityOffers");
    choices.replaceChildren();
    for (const id of run.startOffers) {
      const button = n("button");
      button.type = "button";
      button.dataset.ability = id;
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 48 48");
      icon.setAttribute("aria-hidden", "true");
      const path = document.createElementNS(icon.namespaceURI, "path");
      path.setAttribute("d", insignia[id]);
      icon.append(path);
      button.append(icon, n("strong", startAbility(id).name), n("small", run.version>=4 ? startSummary(id) : "Historischer Run · ohne Effekt"));
      button.onclick = () => { selectedAbility = id; markAbility(); };
      choices.append(button);
    }
    markAbility();
  }
  function markAbility() {
    for (const button of el("runAbilityOffers").children)
      button.setAttribute("aria-pressed", String(button.dataset.ability === selectedAbility));
    el("runAbilityInfo").disabled = el("runConfirmAbility").disabled = selectedAbility === null;
  }
  el("runAbilityInfo").onclick = () => {
    const ability = startAbility(selectedAbility);
    if (ability) info(ability.name, n("p", stored.game.version>=4 ? ability.description : "In diesem älteren Run hat die Startfähigkeit keinen Effekt."));
  };
  el("runConfirmAbility").onclick = () => {
    if (selectedAbility === null) return;
    try {
      if (save(R.chooseAbility(stored.game, selectedAbility))) {
        selectedAbility = null;
        render(); map.focus(stored.game.phase.currentNode);
      }
    } catch (error) { message(error.message); }
  };

  const stationDialog = el("runStationDialog"), stationAction = el("runStationAction");
  let stationTrigger;
  stationDialog.addEventListener("close", () => {
    if (document.activeElement === document.body && stationTrigger?.isConnected) focus(stationTrigger);
  });

  function inspectStation(node, station, state, trigger) {
    const run = stored.game, record = run.campaign.completed.find(item => item.trackId === node.id);
    const choice = run.decisions.find(item => item.nodeId === node.id);
    const offer = choice && run.eventContents[node.id].offers.find(item => item.id === choice.choiceId||
      (run.version>=5&&choice.choiceId.startsWith(item.id+"-")));
    const available = R.reachable(run).includes(node.id);
    stationTrigger = trigger;
    el("runStationTitle").textContent = node.kind === "race" ? `${station.title} Grand Prix` : station.title;
    const art = el("runStationArt");
    art.replaceChildren(A.RunMapUI.image(station.motif));
    if (node.kind === "race") {
      const past=run.campaign.completed.find(r=>r.trackId===node.trackId);
      const current=run.campaign.weekend;
      const version=past?past.circuit:current?.trackId===node.trackId?current.config.circuit:CGPArcadeData.latestCircuit[node.trackId];
      const course=CGPArcadeData.course(node.trackId,version);
      const surface = A.Surface.create(course||CGPArcadeData.tracks[node.trackId]);
      const briefing = n("div", undefined, "run-circuit");
      const weekend = run.campaign.weekend;
      const laps = weekend?.trackId === node.id ? weekend.config.laps : A.RaceFormats.get(node.id).laps;
      const west=node.trackId==="japan"&&version===4&&!past&&
        (current?.trackId!==node.trackId||current.config.landscape>=3);
      const fork=west?A.JapanWest.create(surface,current?.trackId===node.trackId?current.config.landscape:5):course?.pov.cellarPoints;
      briefing.append(A.CircuitMap.create(surface,course?.pov.tunnel,fork,course?.pov.south).svg, n("strong", laps === 1 ? "1 Runde" : laps + " Runden"));
      art.append(briefing);
    }
    el("runStationStatus").textContent = `${station.flag ? station.flag + " " : ""}${station.subtitle} · ${available ? "erreichbar" : state}`;
    el("runStationDetails").replaceChildren(n("p", station.detail),
      ...(node.kind === "race" ? [
        n("p", C.tracks.find(track => track.id === node.trackId).focus + (run.campaign.weekend?.trackId === node.id && !run.campaign.weekend.config.progression
          ? " · Historisches Wochenende" : " · Gegnerstufe " + node.level), "hint"),
        ...(available ? [n("p", A.RunProgress.describe(run).detail, "run-tag")] : []),
      ] : []),
      ...(node.kind === "event" && !choice ? [n("p", run.version>=3 ? "Wähle eine Belohnung für deinen Build." : "Test-Event ohne Gameplay-Effekt.", "run-placeholder-note")] : []),
      ...(choice ? [n("p", "Gespeicherte Wahl: " + (offer?.label || (run.version>=5?"Hybrid":run.teamAbility.state.constructor.receipt.hybrid.name)))] : []));
    stationAction.hidden = !available && !record;
    stationAction.textContent = record ? "Ergebnis ansehen" : station.action;
    stationAction.onclick = record ? () => {
      stationDialog.close();
      results.open(record, run.campaign.teamId, node.cutoff);
    } : () => enter(node.id);
    focus(trigger);
    openDialog(stationDialog);
  }

  function itemArt(ids) {
    const art=n("span",undefined,"run-item-art");
    for(const id of ids){
      const path=A.RunRewards.catalog.find(entry=>entry.id===id)?.icon||"./assets/campaign/items/"+id+".svg";
      const image=n("img");
      image.alt="";
      image.src=A.OverworldImages?.[path] || path;
      art.append(image);
    }
    return art;
  }
  function specialOffers(run,content,choices,finish){
    const g=A.RunRewards.replay(run).gear;
    const descriptions={
      rocket:"E oder Raketentaste zum Zünden. Auf der Geraden einsetzen, vor engen Kurven Tempo abbauen. Die Abklingzeit startet nach dem Schub.",
      steel:"Weniger seitliche Verdrängung und Stoßimpuls im Zweikampf. Kein Wandschutz. Der Gripverlust gilt auch im Qualifying.",
      ripper:"Nur einmal je seitlicher Berührung. Nach einem Treffer ist das Ziel fünf Sekunden vor weiteren Treffern geschützt.",
      loan:"Zwei Teile statt eines permanenten Ausbaus. Nach dem nächsten Rennen gilt wieder dein bisheriger Build."
    };
    el("runEventDescription").textContent="Ein Teil wählen · Symbole öffnen Details";
    function upgrade(prefix){
      const buttons=["duration","cooldown"].map(key=>{
        const next={...g,rocket:g.rocket+1,duration:g.duration+Number(key==="duration")};
        const b=n("button");
        b.dataset.upgrade=key;
        b.append(n("strong",key==="duration"?"Längerer Schub":"Kürzere Abklingzeit"),n("small",A.SpecialItems.summary("rocket",next)));
        b.onclick=()=>{el("runInfoDialog").close();finish(prefix+"-"+key);};
        return b;
      });
      const group=n("div",undefined,"run-dialog-offers");
      group.append(...buttons);
      info(prefix==="loan"?"Doppeltest · Leih-Upgrade":"Party-Modus verbessern",itemArt(["rocket"]),n("p","Jetzt · "+A.SpecialItems.summary("rocket",g)),group);
    }
    for(const o of content.offers){
      const row=n("div",undefined,"run-item-row"),button=n("button"),details=n("button",undefined,"run-item-detail");
      const ids=o.id==="loan"?content.offers.slice(-3,-1).map(v=>v.id):[o.id];
      details.append(itemArt(ids));
      details.setAttribute("aria-label",o.label+" · Details");
      details.setAttribute("aria-haspopup","dialog");
      details.onclick=()=>info(o.label,itemArt(ids),n("p",o.description),n("p",descriptions[o.id]));
      button.dataset.choice=o.id;
      button.append(n("strong",o.label),n("small",o.description));
      button.onclick=()=>g.version===1&&g.rocket&&(o.id==="rocket"||o.id==="loan"&&g.steel)?upgrade(o.id):finish(o.id);
      row.append(button,details);choices.append(row);
    }
    if(A.RunRewards.canCombine(run,run.phase.currentNode)){
      const b=n("button","Konstrukteur · Rakete + Walzen");
      b.prepend(itemArt(["rocket","steel"]));
      b.onclick=()=>{
        const accept=n("button","Hybrid übernehmen");
        accept.onclick=()=>{el("runInfoDialog").close();finish("hybrid");};
        info("Konstrukteur",n("p","Einmalig beide Teile mit 70 % Zusatzschub und Stabilitätsbonus. Der volle Gripnachteil bleibt."),accept);
      };
      choices.append(b);
    }
  }
  function eventDialog() {
    const run = stored.game, id = run.phase.currentNode, content = run.eventContents[id];
    const type = M.eventTypes.find(t => t.id === content.typeId), dialog = el("runEventDialog");
    el("runEventTitle").textContent = `${type.symbol} ${type.name} · Event ${M.get(id).letter}`;
    const current = run.version >= 3, choices = el("runEventOffers");
    el("runEventDescription").textContent = current
      ? "Wähle eine Belohnung · " + (content.typeId === "service" ? "Gilt für Qualifying und Rennen des nächsten Wochenendes." : "Gilt bis Run-Ende.")
      : "Test-Event ohne Gameplay-Effekt.";
    choices.replaceChildren();
    function finish(choice) {
      try {
        if (stored.game !== run || !save(R.completeEvent(run, choice))) return;
        dialog.close(); render({ smoothCamera: true });
      } catch (error) { message(error.message); }
    }
    if(run.version>=5){
      specialOffers(run,content,choices,finish);
      return openDialog(dialog);
    }
    const canCombine = current && A.RunRewards.canCombine(run,id);
    const toggle = n("button", "Konstrukteur · zwei Teile kombinieren");
    const confirm = n("button", "Zwei Teile wählen"), selected = new Set();
    const buttons = [];
    let combining = false;
    function refresh(){
      toggle.textContent = combining ? "Zur Einzelwahl" : "Konstrukteur · zwei Teile kombinieren";
      confirm.hidden = !combining;
      confirm.disabled = selected.size !== 2;
      for(const button of buttons){
        const chosen = selected.has(button.dataset.choice);
        if(combining) button.setAttribute("aria-pressed", String(chosen));
        else button.removeAttribute("aria-pressed");
        button.disabled = !chosen && selected.size === 2;
      }
      confirm.textContent = "Zwei Teile wählen · je 70 %";
      if(selected.size === 2){
        const item = A.TeamAbilityStrategy.combine(A.RunRewards.constructionOffer(id,content), [...selected]);
        confirm.textContent = "Hybrid übernehmen · " + A.RunRewards.describe(item.effects);
        confirm.prepend(itemArt([...selected]));
      }
    }
    if(canCombine){
      choices.append(toggle);
      toggle.onclick = () => { combining = !combining; selected.clear(); refresh(); };
    }
    for (const offer of content.offers) {
      const button = n("button");
      button.type = "button";
      button.dataset.choice = offer.id;
      const summary=current ? offer.description.replace(/ · (Bis Run-Ende|Nächstes Wochenende)$/, "") : offer.description;
      button.append(n("strong", offer.label), n("small", summary));
      button.onclick = () => {
        if(!combining) return finish(offer.id);
        if(selected.has(offer.id)) selected.delete(offer.id);
        else selected.add(offer.id);
        refresh();
      };
      buttons.push(button);
      if(current){
        const row=n("div",undefined,"run-item-row");
        const detail=n("button",undefined,"run-item-detail");
        detail.setAttribute("aria-label",offer.label+" · Details");
        detail.setAttribute("aria-haspopup","dialog");
        detail.append(itemArt([offer.id]));
        detail.onclick=()=>info(offer.label,itemArt([offer.id]),n("p",offer.description),
          n("p","Wirkt auf dein Fahrzeug in Qualifying und Rennen."));
        row.append(button,detail);
        choices.append(row);
      }else choices.append(button);
    }
    if(canCombine){
      confirm.onclick = () => finish([...selected]);
      choices.append(confirm);
      refresh();
    }
    openDialog(dialog);
  }
  el("runEventDialog").addEventListener("close", () => {
    if (!root.querySelector("dialog[open]")) map.focus(R.reachable(stored.game)[0] || stored.game.phase.currentNode);
  });

  function enter(id) {
    try {
      if (!R.reachable(stored.game).includes(id)) throw Error("Dieser Knoten ist nicht erreichbar.");
      if (M.get(id).kind === "event") {
        if (!save(R.enterEvent(stored.game, id))) return;
        stationDialog.close();
        render(); eventDialog();
      } else {
        if (!save(R.beginRace(stored.game))) return;
        stationDialog.close();
        const url = new URL("./race.html", location.href);
        url.searchParams.set("mode", "run");
        if (["auto", "low", "medium", "high"].includes(graphics)) url.searchParams.set("quality", graphics);
        if (A.POVPreferences.isSteeringSensitivity(steering)) url.searchParams.set("steeringSensitivity", steering);
        location.href = url.href;
      }
    } catch (error) { message(error.message); }
  }

  const bonus = ability => (ability.values.bonus * 100).toLocaleString("de-DE");
  const versionedAbility = run => run.version>=5 ? specialAbility(run.campaign.teamId) : run.version >= 3 ? A.TeamAbilities.current(run.campaign.teamId)
    : run.version === 2 ? A.TeamAbilities.get(run.campaign.teamId) : null;
  function canChallenge(run) {
    return versionedAbility(run)?.id === "sector-poker" && run.campaign.stage === "ready" &&
      !run.teamAbility.state.challenges.some(choice => choice.trackId === run.campaign.trackId);
  }
  function promptWorkshop() {
    if (view === "journey" && activeScreen() === "runJourney" && A.TeamAbilityStrategy.pendingWorkshop(stored.game))
      openDialog(el("runTeamDevelopment"));
  }

  function development(run) {
    const action = el("runTeamAction"), choices = el("runTeamDevelopmentChoices");
    const ability = versionedAbility(run), pending = A.TeamAbilityStrategy.pendingWorkshop(run), challenge = canChallenge(run);
    action.hidden = !pending && !challenge;
    el("runIdentityDetails").hidden = pending !== null;
    choices.replaceChildren();
    if (action.hidden) return;
    action.textContent = pending ? "Verbesserung wählen" : "Sektor-Poker";
    el("runTeamDevelopmentTitle").textContent = ability.name;
    el("runTeamDevelopmentStatus").textContent = pending
      ? "Wähle eine Verbesserung für den restlichen Run. Sie gilt ab dem nächsten Rennwochenende."
      : ability.description + " " + ability.condition;
    for (const [stat, label] of pending ? Object.entries(stats) : [["challenge", "Sektor-Poker annehmen"]]) {
      const button = n("button", pending ? `${label} +${bonus(ability)} %` : label);
      button.type = "button";
      if (pending) button.dataset.workshopStat = stat;
      button.onclick = () => {
        try {
          const next = pending ? R.chooseWorkshop(stored.game, stat) : R.chooseChallenge(stored.game);
          if (save(next)) {
            el("runTeamDevelopment").close();
            render();
          }
        } catch (error) { message(error.message); }
      };
      choices.append(button);
    }
  }
  el("runTeamAction").onclick = () => openDialog(el("runTeamDevelopment"));
  el("runTeamDevelopment").addEventListener("close", () => {
    if (root.querySelector("dialog[open]")) return;
    if (!el("runTeamAction").hidden) focus(el("runTeamAction"));
    else {
      const next = el("runMapBoard").querySelector('[data-playable="true"]');
      if (next) focus(next);
      else map.focus(stored.game?.phase.currentNode);
    }
  });

  function buildDetails(run) {
    if(run.version<3) return [];
    const B=A.RunRewards, team=A.TeamAbilityStrategy.upgrades(run);
    const track=run.campaign.stage==="interim"?null:run.campaign.trackId;
    const items=B.totals(run.build,track);
    const values=run.version>=4 ? B.withStart(items,run.startAbility) : items;
    if(run.version>=5&&B.replay(run).gear.steel)values.grip-=.02;
    const group=n("div",undefined,"run-build");
    for(const [stat,bonus] of Object.entries(values)){
      const amount=bonus+(team[stat]||0);
      const row=n("div");
      row.append(n("span",B.labels[stat]),n("strong",(amount>0?"+":"")+(amount*100).toLocaleString("de-DE",{maximumFractionDigits:3})+" %"));
      group.append(row);
    }
    const notes=[n("h3","Build · gegenüber Serienwerten"),group];
    if(run.version>=4) notes.push(n("h3","Startfähigkeit / "+startAbility(run.startAbility).name),
      n("p",startSummary(run.startAbility)));
    for(const item of [...run.build.items,...run.build.crew]){
      const kind=item.id==="loan"?(item.onlyTrack===track?"Leihe · aktiv":"Leihe · verbraucht"):item.role?"Crew · "+item.role:item.onlyTrack?(item.onlyTrack===track?"Service · aktiv":"Service · verbraucht"):
        item.baseEffects?"Entwicklungslabor":item.id.startsWith("hybrid-")?"Hybrid":"Upgrade";
      const ids=item.id==="loan"?item.components:item.id.startsWith("hybrid-") ? run.teamAbility.state.constructor.receipt.componentIds : [item.id];
      const row=n("div",undefined,"run-build-item");
      const text=n("div");
      text.append(n("h3",kind+" / "+item.name),n("p",item.description||B.describe(item.effects)));
      row.append(itemArt(ids),text);
      notes.push(row);
    }
    if(run.campaign.teamId==="t02") notes.push(n("p",run.teamAbility.state.constructor.used?"Konstrukteur verbraucht":"Konstrukteur verfügbar"));
    return notes;
  }

  el("runIdentityDetails").onclick = () => {
    const run = stored.game, c = run.campaign, driver = C.getDriver(c.driverId), ability = versionedAbility(run);
    const upgrades = Object.entries(A.TeamAbilityStrategy.upgrades(run)).filter(([,value])=>value)
      .map(([stat,value])=>{
        const count=run.teamAbility.state.workshop.filter(choice=>choice.stat===stat).length;
        return stats[stat]+" +"+(value*100).toLocaleString("de-DE")+" %"+(count>1?" ("+count+" × "+bonus(ability)+" %)":"");
      });
    const challenge = run.teamAbility?.state?.challenges.find(choice => choice.trackId === c.trackId);
    info(`${driver.name} · ${C.getTeam(c.teamId).name}`,
      ...buildDetails(run),
      ...(ability ? [n("h3", ability.name), n("p", ability.description), ...(run.version===2?[n("p",ability.condition)]:[])] : [n("p", "Historischer Run ohne Teamfähigkeiten.")]),
      ...(upgrades.length ? [n("p", upgrades.join(" · "))] : []),
      ...(run.version<4?[n("p", startAbility(run.startAbility).name + " · Startfähigkeit ohne Effekt")]:[]),
      n("p", [`${driver.age} Jahre`,driver.nationality,driver.profile?.archetype].filter(Boolean).join(" · ")),
      ...(challenge ? [n("p", "Sektor-Poker: " + { pending: "angenommen", passed: "geschafft", failed: "nicht geschafft" }[challenge.status])] : []));
  };

  function summary(run, target) {
    const list = n("ol", undefined, "run-summary-route");
    for (const id of run.route) {
      const node = M.get(id), record = run.campaign.completed.find(r => r.trackId === id);
      if (node.kind === "race") {
        const own = record?.order.find(r => r.teamId === run.campaign.teamId), q = record?.qualifying?.find(r => r.teamId === run.campaign.teamId);
        list.append(n("li", `${CGPArcadeData.tracks[id].name}${own ? ` · Q${q?.position ?? "—"} / P${own.position}` : " · vorbereitet"}`));
      } else {
        const type = M.eventTypes.find(t => t.id === run.eventContents[id].typeId), choice = run.decisions.find(d => d.nodeId === id);
        list.append(n("li", `Event ${node.letter} · ${type.name}${choice ? " ✓" : " · offen"}`));
      }
    }
    target.replaceChildren(n("p", `${run.campaign.completed.length} abgeschlossene Wochenenden · ${run.visited.filter(id => M.get(id).kind === "event").length} besuchte Events`), list);
  }

  function savePreview() {
    const preview = el("runSavePreview"), run = stored.game;
    preview.hidden = !run;
    if (!run) return;
    const progress = A.RunProgress.describe(run);
    const copy = n("div");
    copy.append(n("strong", progress.driver + " · " + C.getTeam(run.campaign.teamId).name),
      n("p", progress.title + " · " + progress.detail, "run-tag"),
      n("p", (run.savedAt ? new Date(run.savedAt).toLocaleString("de-DE") + " · " : "") +
        stored.archive.length + (stored.archive.length === 1 ? " Run im Archiv" : " Runs im Archiv"), "hint"));
    preview.replaceChildren(portrait(C.getDriver(run.campaign.driverId)), copy);
  }

  function resultArchive() {
    const archive = el("runArchive"), runs = [...(stored.game ? [stored.game] : []), ...(stored.archive || []).slice().reverse()];
    archive.replaceChildren();
    const races = runs.reduce((count, run) => count + run.campaign.completed.length, 0);
    el("runResultsSummary").textContent = runs.length ? `${runs.length} ${runs.length === 1 ? "Run" : "Runs"} · ${races} Rennwochenenden` : "Noch kein Run gespeichert.";
    if (!races) {
      archive.append(n("p", "Nach dem ersten Rennen siehst du hier Startplätze, Ergebnisse und deine Route.", "hint"));
    }
    for (const run of runs) {
      const group = n("section");
      group.dataset.runId = run.id;
      group.append(n("h3", `${C.getDriver(run.campaign.driverId).name} · ${run.status === "won" ? "Phase 1 geschafft" : run.status === "failed" ? "Ausgeschieden" : run.id === stored.game?.id ? "Aktueller Run" : "Archivierter Zwischenstand"}`),
        n("p", run.savedAt ? "Zuletzt gesichert: " + new Date(run.savedAt).toLocaleString("de-DE") : "Kein Speicherdatum hinterlegt", "hint"));
      summary(run, group.appendChild(n("div")));
      for (const record of run.campaign.completed) {
        const own = record.order.find(e => e.teamId === run.campaign.teamId), q = record.qualifying?.find(e => e.teamId === run.campaign.teamId);
        const card = n("article", undefined, "run-result-card"), button = n("button", "Ergebnis ansehen");
        card.dataset.track = record.trackId; button.type = "button";
        const race = M.get(record.trackId);
        const position = n("strong", "P" + own.position, "run-finish");
        position.dataset.passed = String(own.position <= race.cutoff);
        const places = own.startPosition - own.position;
        const change = !own.startPosition ? "" : places === 0 ? " · Platz gehalten"
          : " · " + Math.abs(places) + (Math.abs(places) === 1 ? " Platz" : " Plätze") + (places > 0 ? " gewonnen" : " verloren");
        const copy = n("div");
        copy.append(n("h4", race.flag + " " + CGPArcadeData.tracks[record.trackId].name+(CGPArcadeData.circuits?.[record.trackId]?" · V"+(record.circuit||1):"")),
          n("p", `Qualifying ${q ? "P" + q.position : "—"} · Rennen P${own.position} · ${own.teamName}${change}`));
        card.append(position, copy, button);
        button.onclick = () => results.open(record, run.campaign.teamId, M.get(record.trackId).cutoff);
        group.append(card);
      }
      archive.append(group);
    }
  }

  function journey(run, smoothCamera) {
    const c = run.campaign, ability = versionedAbility(run);
    const driver = C.getDriver(c.driverId), copy = n("div", undefined, "run-identity-copy");
    copy.append(n("strong", `${driver.name} · ${C.getTeam(c.teamId).name}`),
      n("span", `${ability?.name || "Historischer Run"} · ${startAbility(run.startAbility).name}`));
    el("runIdentity").replaceChildren(portrait(driver), copy);
    const progress = A.RunProgress.describe(run), ended = run.status !== "active";
    el("runMapNote").hidden = ended;
    el("runMapNote").textContent = progress.title + " · " + progress.detail;
    el("runOutcome").hidden = el("runOutcomeOpen").hidden = !ended;
    if (ended) {
      const failure = A.RunFeedback.runFailure(run);
      el("runOutcomeTitle").textContent = failure ? `${failure.title} · P${run.outcome.position}` : "Ganz nach oben gefahren.";
      el("runOutcomeDialogTitle").textContent = failure ? failure.title : "Run-Auswertung";
      el("runOutcomeReason").textContent = failure
        ? `${failure.detail} Rennen ${M.get(run.outcome.nodeId).level} · ${failure.placing}`
        : "P1 im Finale. Du hast Phase 1 gewonnen.";
      el("runNewAfterOutcome").textContent = failure ? failure.action : "Neuen Run vorbereiten";
      summary(run, el("runOutcomeDetails"));
    }
    development(run);
    map.render(run, { smoothCamera });
  }
  el("runOutcomeOpen").onclick = () => openDialog(el("runOutcomeDialog"));

  function render({ smoothCamera = false } = {}) {
    const run = stored.game, valid = stored.status === "valid", screen = activeScreen();
    for (const id of Object.keys(screenTitles)) el(id).hidden = id !== screen;
    el("runCancelNew").hidden = !valid || !preparing;
    el("runReset").hidden = !valid || preparing;
    el("runSave").disabled = !valid;
    el("runExport").disabled = S.raw() === null;
    el("runNew").hidden = stored.status !== "empty" || preparing;
    el("runSaveStatus").textContent = valid ? (run.status === "active" ? "Kampagne gespeichert" : "Ergebnis gespeichert")
      : { empty: "Noch kein Run gespeichert", invalid: "Sicherung kann nicht geladen werden", unavailable: "Speicher nicht verfügbar" }[stored.status];
    if (!valid && stored.status !== "empty") message(stored.message);
    if (screen === "runAbilities") showAbilities(run);
    if (screen === "runJourney") journey(run, smoothCamera);
    if (view === "results") resultArchive();
    if (view === "save") savePreview();
  }

  el("runCreate").onclick = () => {
    const team = teams[teamIndex], driverId = C.starters[driverIndex];
    if (!team.initiallyUnlocked || !driverId) return;
    const previous = S.raw(), current = S.load();
    if (["invalid", "unavailable"].includes(current.status)) { message(current.message); return; }
    if (resetConfirmedRaw !== undefined && previous !== resetConfirmedRaw) {
      message("Der Spielstand wurde inzwischen geändert. Kehre zur aktuellen Kampagne zurück, bevor du neu beginnst.");
      return;
    }
    if (previous !== null && resetConfirmedRaw === undefined && !confirm("Einen neuen Run beginnen? Der bisherige Run und sein lokales Archiv werden ersetzt.")) return;
    try {
      const seed = crypto.getRandomValues(new Uint32Array(1))[0], prefs = A.POVPreferences.load();
      const next = R.create({
        id: "run-" + crypto.randomUUID(), seed, teamId: team.id, driverId,
        difficulty: A.AIDifficulty.profiles.some(profile => profile.id === difficulty) ? difficulty : prefs.difficulty,
        catchup: catchup === "on" || (catchup !== "off" && prefs.catchup),
      });
      if (!S.replace(next, previous)) { message(S.lastError + " Der bisherige Stand bleibt erhalten."); return; }
      stored = S.load(); preparing = false; resetConfirmedRaw = undefined;
      message(""); render(); focusScreen();
    } catch (error) { message(error.message); }
  };

  function prepareNew() {
    preparing = true; step = "runSetup"; driverIndex = 0; selectedAbility = null;
    teamIndex = teams.findIndex(team => team.id === C.initialTeam);
    showTeam(); message(""); render(); showTab("journey");
  }

  const restartDialog = el("runRestartDialog");
  function offerRestart() {
    const raw = S.raw();
    stored = S.load(); render();
    if (stored.status !== "valid" || raw === null) return;
    offeredRaw = raw;
    restartDialog.returnValue = "";
    openDialog(restartDialog);
  }
  el("runReset").onclick = offerRestart;
  el("runNew").onclick = prepareNew;
  el("runNewAfterOutcome").onclick = () => {
    el("runOutcomeDialog").close();
    offerRestart();
  };
  restartDialog.addEventListener("close", () => {
    const raw = offeredRaw;
    offeredRaw = undefined;
    if (restartDialog.returnValue !== "prepare") { promptWorkshop(); return; }
    if (S.raw() !== raw) {
      stored = S.load(); render();
      message("Der Spielstand wurde inzwischen geändert. Bitte prüfe die aktuelle Kampagne.");
      return;
    }
    resetConfirmedRaw = raw;
    prepareNew();
  });
  el("runCancelNew").onclick = () => {
    stored = S.load(); preparing = false; resetConfirmedRaw = undefined;
    step = "runSetup"; selectedAbility = null;
    message(""); render(); showTab("journey");
  };
  el("runSave").onclick = () => {
    if (save(stored.game)) { render(); message("Run gespeichert."); }
  };
  el("runExport").onclick = () => {
    const raw = S.raw();
    if (raw === null) return;
    const url = URL.createObjectURL(new Blob([raw], { type: "application/json" })), link = n("a");
    link.href = url; link.download = "carpet-grand-prix-run-archiv.json";
    link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  el("runImportOpen").onclick = () => el("runImport").click();
  el("runImport").onchange = async event => {
    const file = event.target.files[0];
    if (!file) return;
    const previous = S.raw();
    try {
      if (file.size > S.maxBytes) throw Error("Die Sicherung ist zu groß.");
      const value = S.inspect(await file.text());
      if (previous !== null && !confirm("Diese geprüfte Run-Sicherung laden? Bereits gesicherte Ergebnisse können nicht zurückgesetzt werden.")) return;
      if (!S.replace(value, previous)) throw Error("Nicht geladen: Der Fortschritt würde zurückgesetzt oder der Speicher wurde inzwischen geändert.");
      stored = S.load(); preparing = false; resetConfirmedRaw = undefined;
      selectedAbility = null; step = "runSetup";
      render(); showTab("journey"); message("Run-Sicherung geladen.");
    } catch (error) { message("Import abgebrochen: " + error.message); }
    finally { event.target.value = ""; }
  };

  showTeam();
  render();
  const newRun = query.get("new") === "1";
  if (newRun) {
    query.delete("new");
    try { history.replaceState(null, "", entryURL.href); } catch { /* Standalone browser policy. */ }
  }
  if (newRun && stored.status === "valid") offerRestart();
  else if (stored.status === "invalid" || stored.status === "unavailable") showTab("save", false);
  else promptWorkshop();
})();
