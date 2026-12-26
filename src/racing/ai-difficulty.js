(() => {
  "use strict";
  const A = globalThis.CGPArcade,
    profiles = [
      { id: "beginner", label: "Anfänger", lineWidth: 10, edgeMargin: 5,
        iterations: 600, apexInset: 0, cornerConfidence: 0.9, passingConfidence: 0.8,
        brakeDistance: 20, brakeConfidence: 0.68, steeringPrecision: 0.1, steeringAnticipation: 0.1,
        settleDistance: 6, settleAngle: 0.2, look: 0.23, inconsistency: 2,
        attackDistance: 60, smartPassing: false, defenseDistance: 0, edgePreview: 0 },
      { id: "normal", label: "Normal", lineWidth: 12, edgeMargin: 4,
        iterations: 1200, apexInset: 0, cornerConfidence: 1.3, passingConfidence: 1,
        brakeDistance: 16, brakeConfidence: 0.8, steeringPrecision: 0.3, steeringAnticipation: 0.15,
        settleDistance: 6, settleAngle: 0.2, look: 0.25, inconsistency: 0.6,
        attackDistance: 75, smartPassing: false, defenseDistance: 0, edgePreview: 0 },
      { id: "hard", label: "Schwer", lineWidth: 12, edgeMargin: 4,
        iterations: 1200, apexInset: 0.5, cornerConfidence: 1.3, passingConfidence: 1.2,
        brakeDistance: 10, brakeConfidence: 0.8, steeringPrecision: 0.7, steeringAnticipation: 0.5,
        settleDistance: 10, settleAngle: 0.5, look: 0.25, inconsistency: 0.2,
        attackDistance: 85, smartPassing: true, defenseDistance: 30, edgePreview: 0.12 },
      { id: "expert", label: "Experte", lineWidth: 14, edgeMargin: 3.5,
        iterations: 1200, apexInset: 1.5, cornerConfidence: 1.3, passingConfidence: 1.35,
        brakeDistance: 10, brakeConfidence: 0.8, steeringPrecision: 1, steeringAnticipation: 0.85,
        settleDistance: 12, settleAngle: 0.65, look: 0.25, inconsistency: 0.05,
        attackDistance: 95, smartPassing: true, defenseDistance: 40, edgePreview: 0.18 },
    ].map(Object.freeze),
    byId = new Map(profiles.map((p) => [p.id, p]));
  function get(id = "normal") {
    if (!byId.has(id)) throw Error("Unbekannter Schwierigkeitsgrad.");
    return byId.get(id);
  }
  // Measured corner-entry confidence, never vehicle/speed modifiers.
  // Preserve the safe line reserves outside Bahrain.
  const trackReserves = Object.freeze({ bahrain: 1.6 }),
    trackLines = Object.freeze({
      france: Object.freeze({ lineWidth: 12, edgeMargin: 4, apexInset: 0.5 }),
      brazil: Object.freeze({ lineWidth: 12, edgeMargin: 4, apexInset: 0.5 }),
    }),
    experts = new Map([...new Set([...Object.keys(trackReserves), ...Object.keys(trackLines)])].map((id) =>
      [id, Object.freeze({ ...get("expert"),
        ...(Object.hasOwn(trackReserves, id) ? { cornerConfidence: trackReserves[id] } : {}),
        ...trackLines[id],
      })]));
  // The under-bed layout needs a shorter, smoother line rather than the
  // old wide expert apex. This remains a steering target within the road.
  const bahrainExpert = Object.freeze({ ...get("expert"), lineWidth: 12,
    edgeMargin: 4, apexInset: 0.5, brakeDistance: 8, cornerConfidence: 1.6,
    steeringAnticipation: 1.4, pathBias: 0.005 });
  const bahrainProfiles = Object.freeze({
    normal: Object.freeze({ ...get("normal"), steeringPrecision: 0.5,
      steeringAnticipation: 0.35, brakeDistance: 14, cornerConfidence: 1.35, pathBias: 0.001 }),
    hard: Object.freeze({ ...get("hard"), steeringPrecision: 0.85,
      steeringAnticipation: 0.7, brakeDistance: 10, cornerConfidence: 1.5, pathBias: 0.003 }),
    expert: bahrainExpert,
  });
  function forTrack(id = "normal", trackId) {
    const profile = get(id);
    if (trackId === "bahrain" && Object.hasOwn(bahrainProfiles, id)) return bahrainProfiles[id];
    return id === "expert" && experts.has(trackId) ? experts.get(trackId) : profile;
  }
  // Race-only, for the opening two rounds. Distances are in surface units.
  const openingRace=Object.freeze({
    launchDistance:250, mergeSpeed:75, launchGap:.026, followingGap:.036,
    errorRate:.65, brakeVariation:.42, cornerVariation:.42,
    defenseLook:1.18, defenseRoom:6, defenseHold:1.12,
  });
  // Same target line in qualifying and traffic. Distances in track units.
  const pressureLines=Object.freeze({
    bahrain:Object.freeze({brakeDistance:5,brakeConfidence:.9,steeringAnticipation:3,
      look:.26,lineWidth:11,pathBias:.004,
      sweep:Object.freeze({turns:Object.freeze([1140,2570]),reserve:155,blend:105,width:13.8,bias:.004})}),
    korea:Object.freeze({brakeDistance:4,brakeConfidence:.92,steeringAnticipation:3.4,
      cornerConfidence:1.6,lineWidth:13,pathBias:.029}),
    japan:Object.freeze({brakeDistance:6,brakeConfidence:.87,steeringAnticipation:1.3,
      cornerConfidence:1.26,pathBias:.01}),
    england:Object.freeze({}),
  });
  // Race only. Distances are in surface units, gaps in seconds.
  const raceLines=Object.freeze({
    bahrain:Object.freeze({passingConfidence:1.55,brakeDistance:5,followingGap:.029}),
    korea:Object.freeze({passingConfidence:1.26,brakeDistance:4,followingGap:.036,look:.27}),
    japan:Object.freeze({passingConfidence:1.35,brakeDistance:6,followingGap:.036,pathBias:.009}),
  });
  const campaignPlan=trackId=>Object.hasOwn(raceLines,trackId)?5:Object.hasOwn(pressureLines,trackId)?4:trackId==="canada"?3:undefined;
  const pressure=Object.freeze({
    pullOut:58,closingScale:.56,holdScale:1.05,
    sideHold:.38,defenseDistance:60,defenseHold:1.32,defenseRoom:10,
  });
  const drivingV4 = new Map();
  function forDriving(id,trackId,version,racecraft,linePlan) {
    if(linePlan===5&&version===5&&id==="expert"&&Object.hasOwn(raceLines,trackId)){
      const prior=forDriving(id,trackId,version,racecraft,4);
      if(racecraft!==3)return prior;
      const cacheKey=prior.cacheKey+":race5";
      if(!drivingV4.has(cacheKey)){
        const {followingGap,...line}=raceLines[trackId];
        const openingRace=Object.freeze({...prior.openingRace,followingGap,
          clearGap:22,errorRate:.48,brakeVariation:.25,cornerVariation:.25});
        drivingV4.set(cacheKey,Object.freeze({...prior,...line,openingRace,cacheKey}));
      }
      return drivingV4.get(cacheKey);
    }
    if(linePlan===4&&version===5&&id==="expert"&&Object.hasOwn(pressureLines,trackId)){
      const early=["bahrain","korea"].includes(trackId);
      const prior=forDriving(id,trackId,version,racecraft,early?3:undefined);
      const cacheKey=prior.cacheKey+":pressure4";
      if(!drivingV4.has(cacheKey)){
        const race=racecraft===3, light=trackId==="england";
        const tactics=race?{pressure:light?Object.freeze({...pressure,pullOut:46,closingScale:.88,holdScale:.85}):pressure,
          defenseDistance:light?prior.defenseDistance:pressure.defenseDistance,
          openingRace:light?prior.openingRace:Object.freeze({...openingRace,...prior.openingRace,
            defenseHold:pressure.defenseHold,defenseRoom:pressure.defenseRoom})}:{};
        drivingV4.set(cacheKey,Object.freeze({...prior,...pressureLines[trackId],...tactics,cacheKey}));
      }
      return drivingV4.get(cacheKey);
    }
    if(linePlan===3&&version===5&&id==="expert"){
      const prior=forDriving(id,trackId,version,racecraft,2);
      if(racecraft!==3)return prior;
      const cacheKey=prior.cacheKey+":opening3";
      if(!drivingV4.has(cacheKey)){
        const line=trackId==="bahrain"
          ? {brakeDistance:4,brakeConfidence:.92,steeringAnticipation:3.2,
             openingRace:Object.freeze({...openingRace,launchGap:.022,mergeSpeed:45,followingGap:.033})}
          : trackId==="canada"
            ? {brakeDistance:5,brakeConfidence:.9,steeringAnticipation:1.35,cornerConfidence:1.26,passingConfidence:1.3,
               openingRace:Object.freeze({...openingRace,launchGap:.024,mergeSpeed:42,followingGap:.033})}
            : {brakeDistance:5,brakeConfidence:.87,steeringAnticipation:1.2,cornerConfidence:1.24,passingConfidence:1.26};
        drivingV4.set(cacheKey,Object.freeze({...prior,openingRace,...line,cacheKey}));
      }
      return drivingV4.get(cacheKey);
    }
    if(linePlan===2&&version===5&&id==="expert"){
      const prior=forDriving(id,trackId,version,racecraft),cacheKey=prior.cacheKey+":line2";
      if(!drivingV4.has(cacheKey)){
        const line=trackId==="bahrain"
          ? {brakeDistance:5,brakeConfidence:.9,steeringAnticipation:3.5}
          : {brakeDistance:6,brakeConfidence:.85,steeringAnticipation:1.2,cornerConfidence:1.25};
        drivingV4.set(cacheKey,Object.freeze({...prior,...line,cacheKey}));
      }
      return drivingV4.get(cacheKey);
    }
    // Separate race-only plan. The qualifying planner and V5 checkpoints
    // retain their original curve tables and cache keys.
    if((racecraft===2||racecraft===3)&&version===5&&id==="expert"){
      const prior=forDriving(id,trackId,version), key=prior.cacheKey+":racecraft"+racecraft;
      if(!drivingV4.has(key))drivingV4.set(key,Object.freeze({...prior,cacheKey:key,
        racecraft,defenseDistance:52,brakeDistance:prior.brakeDistance-1,
        brakeConfidence:.83,passingConfidence:Math.max(prior.passingConfidence,prior.cornerConfidence),
        steeringAnticipation:Math.max(prior.steeringAnticipation,1.25)}));
      return drivingV4.get(key);
    }
    if(version!==undefined&&version!==null&&![1,2,3,4,5].includes(version))throw Error('Unbekanntes KI-Planungsmodell.');
    if(version!==4&&version!==5)return forTrack(id,trackId);
    const key=id+':'+trackId,cacheKey=key+':driving'+version;
    if(!drivingV4.has(cacheKey)){
      const prior=forTrack(id,trackId),expert=id==='expert',hard=id==='hard';
      drivingV4.set(cacheKey,Object.freeze({...prior,cacheKey,relativePassing:true,
        ...(trackId==='bahrain'&&expert?{steeringAnticipation:3,cornerConfidence:1.6,passingConfidence:1.55,iterations:2400}:{}),
        ...(trackId==='bahrain'&&hard?{steeringAnticipation:1.2}:{}),
      }));
    }
    return drivingV4.get(cacheKey);
  }
  A.AIDifficulty = Object.freeze({ profiles: Object.freeze(profiles), get, forTrack, forDriving, campaignPlan, trackReserves, trackLines, defaultId: "normal" });
})();
