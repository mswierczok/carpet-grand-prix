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
  function create(surface) {
    const points = surface.g.pts;
    const xs = points.map(p => p.x), ys = points.map(p => p.y);
    const x = Math.min(...xs), y = Math.min(...ys);
    const width = Math.max(...xs) - x, height = Math.max(...ys) - y;
    const unit = Math.max(width / 150, height / 90);
    const svg = element("svg", {
      class: "circuit-map", role: "img", "aria-label": "Streckenverlauf " + surface.name,
      viewBox: [x - 10 * unit, y - 10 * unit, width + 20 * unit, height + 20 * unit].join(" "),
    });
    const path = "M" + points.map(p => p.x.toFixed(1) + "," + p.y.toFixed(1)).join("L") + "Z";
    svg.append(element("path", {
      d: path, fill: "none", stroke: "#fff2ce", "stroke-width": 3.5 * unit, "stroke-linejoin": "round",
    }), element("rect", {
      x: points[0].x - 4 * unit, y: points[0].y - 4 * unit, width: 8 * unit, height: 8 * unit, fill: "#f67359",
    }));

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
