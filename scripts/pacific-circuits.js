// Each cubic starts in the tangent of its predecessor. Sample in POV units.
// Named gates use cumulative distance, never an index in a resampled spline.
export function pacific(track) {
  const japan=track.id==="japan", routePoints=[], gates={}, start=japan?[280,95]:[800,510];
  let from=start, length=0;
  function curve(b,c,d,name){
    const steps=Math.ceil([b,c,d].reduce((n,p,i)=>n+Math.hypot(p[0]-[from,b,c][i][0],p[1]-[from,b,c][i][1]),0)/5);
    for(let i=0;i<steps;i++){
      const t=i/steps,u=1-t;
      routePoints.push(from.map((v,k)=>+(v*u**3+3*b[k]*t*u*u+3*c[k]*t*t*u+d[k]*t**3).toFixed(6)));
    }
    from=d;
    if(name)gates[name]=routePoints.length;
  }
  if(japan){
    // Top straight, eastern hairpin and one clean link across the centre.
    curve([550,95],[860,115],[1090,115]);
    curve([1210,115],[1200,207],[1080,225]);
    curve([960,243],[806,246],[662,246],"first");
    curve([562,246],[562,348],[662,348]);
    curve([805,348],[835,374],[835,463]);
    curve([835,561],[941,548],[994,548]);
    curve([1132,548],[1132,664],[994,664]);
    curve([740,664],[486,633],[203,633],"second");
    curve([60,633],[60,524],[203,524]);
    curve([390,524],[500,540],[500,371]);
    curve([500,243],[466,225],[345,225]);
    curve([202,225],[226,311],[218,389]);
    curve([211,459],[117,462],[117,376]);
    curve([117,157],[125,95],start);
  }else{
    // Cross under the bridge on the way into the loop and over on exit.
    curve([800,540],[800,570],[800,600],"under");
    curve([800,709],[797,770],[725,770]);
    curve([547,770],[554,600],[709,600]);
    curve([740,600],[770,600],[800,600],"over");
    curve([927,600],[1020,600],[1020,712]);
    curve([1020,900],[654,945],[500,777],"first");
    curve([346,609],[209,398],[125,239]);
    curve([53,103],[404,43],[352,211]);
    curve([317,324],[395,439],[488,505],"second");
    curve([581,571],[618,431],[535,394]);
    curve([411,339],[454,170],[553,258]);
    curve([643,338],[647,304],[647,201]);
    curve([647,93],[645,72],[750,72]);
    curve([903,72],[930,70],[930,173]);
    curve([930,340],[939,348],[857,386]);
    curve([800,412],[800,453],start);
  }
  const distances=routePoints.map(([x,y],i)=>{
    const [nx,ny]=routePoints[(i+1)%routePoints.length],s=length;
    length+=Math.hypot(nx-x,ny-y);
    return s;
  });
  const u=name=>distances[gates[name]]/length;
  const pitPoints=japan?[[217,101],[264,148],[441,148],[520,99]]:[[821,411],[758,459],[758,532],[800,559]];
  // Uniform fit retains the sketch proportions and keeps laps near the old length.
  const scale=japan?.9:.85;
  for(const point of [...routePoints,...pitPoints])for(let i=0;i<2;i++)point[i]=+(point[i]*scale).toFixed(6);
  return {...track,bridgeU:japan?[]:[{under:u("under"),over:u("over"),point:routePoints[gates.over]}],
    pov:{...track.pov,circuit:2,routePoints,sectorU:[u("first"),u("second")],pitPoints,roadScale:japan?1.13:1.14}};
}

// Reverse the existing polygon without moving a single rail. Start farther
// along the upper straight to give the field room before the first corner.
export function japan3(track){
  const v2=pacific(track), points=v2.pov.routePoints;
  const start=points.findIndex(([x,y])=>x>645&&y<105);
  if(start<0)throw Error("Japan start missing");
  const routePoints=points.map((_,i)=>points[(start-i+points.length)%points.length]);
  let len=0;
  const cum=routePoints.map(([x,y],i)=>{
    const [u,v]=routePoints[(i+1)%routePoints.length],s=len;
    len+=Math.hypot(u-x,v-y);
    return s;
  });
  const offset=cum[routePoints.indexOf(points[0])];
  // Distances measured from the former finish, along the new direction.
  const tunnel={center:offset+2740,depth:16,half:107,ramp:145,
    throats:[[offset+465,135,2.4],[offset+2740,250,3.2]]};
  return {...v2.pov,revision:3,routePoints,tunnel,
    sectorU:[(offset+1160)/len,(offset+2220)/len],
    pitPoints:[[735,99],[696,145],[533,145],[485,89]]};
}
