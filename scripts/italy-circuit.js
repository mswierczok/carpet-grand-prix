// Clockwise circuit in road units. Tangent-matched cubics, sampled at < 6 units.
export function italyCircuit(track){
  const routePoints=[],start=[477,322];
  let a=start;
  function curve(b,c,d){
    const steps=Math.ceil([b,c,d].reduce((n,p,i)=>n+Math.hypot(p[0]-[a,b,c][i][0],p[1]-[a,b,c][i][1]),0)/4);
    for(let i=0;i<steps;i++){
      const t=i/steps,u=1-t;
      routePoints.push(a.map((x,j)=>+(x*u**3+3*b[j]*t*u*u+3*c[j]*t*t*u+d[j]*t**3).toFixed(5)));
    }
    a=d;
  }
  // Grandstand straight, sweeping left-right approach and braking into the bay.
  curve([440,322],[407,322],[370,322]);
  curve([294,322],[281,218],[193,218]);
  curve([106,218],[115,354],[177,420]);
  curve([208,453],[244,462],[321,455]);
  // Old harbour frontage and the two bends climbing out of town.
  curve([442,444],[528,421],[615,426]);
  curve([758,434],[783,519],[903,591]);
  curve([1023,663],[1085,600],[1007,487]);
  // A pair of wide arcs and a short compression above the headland.
  curve([929,374],[945,303],[873,208]);
  curve([801,113],[715,80],[595,98]);
  curve([475,116],[419,46],[314,64]);
  curve([204,83],[237,163],[353,176]);
  curve([469,189],[546,147],[664,171]);
  curve([782,195],[800,322],[652,322]);
  curve([590,322],[540,322],start);
  return {...track,pov:{...track.pov,circuit:2,routePoints,sectorU:[.18,.54],
    pitPoints:[[655,322],[603,360],[395,360],[350,321]],
    terrain:[[882,1180,1370,1710,15],[1760,1960,2030,2240,8]]}};
}
