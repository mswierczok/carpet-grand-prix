(() => {
  "use strict";
  const A = globalThis.CGPArcade;
  function element(tag, attributes) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [key, value] of Object.entries(attributes)) svg.setAttribute(key, value);
    return svg;
  }

  // Both the briefing and the live map use the racing surface, including
  // Bahrain's custom route and the extended southern corners in England.
  function create(surface,tunnel=surface.tunnel,fork=surface.fork,south=surface.south) {
    const points = surface.g.pts;
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    // Briefing receives the generated polyline, the race its live sampler.
    const cellar=Array.isArray(fork)||fork?.cellar;
    const branch=Array.isArray(fork)?fork:fork?.at?Array.from({length:121},(_,i)=>{
      const p=fork.at(fork.from+(fork.to-fork.from)*i/120);
      return [p.x,p.y];
    }):null;
    if(cellar)for(const [x,y] of branch){xs.push(x);ys.push(y);}
    const x = Math.min(...xs), y = Math.min(...ys);
    const width = Math.max(...xs) - x, height = Math.max(...ys) - y;
    const unit = Math.max(width / 150, height / 90);
    const svg = element("svg", {
      class: "circuit-map", role: "img", "aria-label": "Streckenverlauf " + surface.name,
      viewBox: [x - 10 * unit, y - 10 * unit, width + 20 * unit, height + 20 * unit].join(" "),
    });
    const path = "M" + points.map(p => p.x.toFixed(1) + "," + p.y.toFixed(1)).join("L") + "Z";
    if(south){
      const [a,,b]=south;
      const line=Array.from({length:64},(_,i)=>{
        const {x,y}=surface.at(a+84+(b-a-168)*i/63);
        return x.toFixed(1)+","+y.toFixed(1);
      });
      svg.append(element("polyline",{points:line.join(" "),stroke:"#fff2ce",
        "stroke-width":5.5*unit,fill:"none","stroke-linecap":"round","stroke-linejoin":"round"}));
    }
    if(branch){
      if(cellar)svg.setAttribute("aria-label",surface.name+" mit Weinkellerroute in Türkis");
      const samples=branch.map(([x,y])=>x.toFixed(1)+","+y.toFixed(1));
      svg.append(element("polyline",{points:samples.join(" "),stroke:"#48e8ef",
        "stroke-width":4*unit,fill:"none","stroke-linecap":"round"}));
    }
    svg.append(element("path", {
      d: path, fill: "none", stroke: "#fff2ce", "stroke-width": 3.5 * unit, "stroke-linejoin": "round",
    }), element("rect", {
      x: points[0].x - 4 * unit, y: points[0].y - 4 * unit, width: 8 * unit, height: 8 * unit, fill: "#f67359",
    }));

    if(tunnel){
      const arc=Array.from({length:41},(_,i)=>{
        const {x,y}=surface.at(tunnel.center+tunnel.half*(i/20-1));
        return x+","+y;
      });
      const tip=surface.at(A.JapanWest.crossing(surface));
      svg.append(element("polyline",{points:arc.join(" "),stroke:"#48e8ef",
        "stroke-width":4.5*unit,fill:"none"}),element("polygon",{
        points:"-6,-5 5,0 -6,5",fill:"#ffbc40",
        transform:`translate(${tip.x} ${tip.y}) rotate(${tip.ang*180/Math.PI}) scale(${unit})`}));
      svg.setAttribute("aria-label",surface.name+" gegen den Uhrzeigersinn, Tunnel in Türkis");
    }
    const markers = new Map();
    function draw(entries) {
      for (const entry of entries) {
        let marker = markers.get(entry.id);
        if (!marker) {
          marker = element("circle", {
            r: unit * (entry.player ? 7 : 4), stroke: "#07202a", "stroke-width": unit * 1.8,
            fill: entry.player ? "#ffbf37" : "#6ce3eb",
          });
          markers.set(entry.id, marker);
          if (entry.player) svg.append(marker);
          else svg.insertBefore(marker, svg.querySelector("circle") || null);
        }
        marker.setAttribute("cx", entry.visual.x.toFixed(1));
        marker.setAttribute("cy", entry.visual.y.toFixed(1));
      }
      for (const [id, marker] of markers) {
        if (!entries.some(entry => entry.id === id)) {
          marker.remove();
          markers.delete(id);
        }
      }
    }
    return { svg, draw };
  }
  A.CircuitMap = Object.freeze({ create });
})();
