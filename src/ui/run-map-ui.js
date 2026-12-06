(() => {
  "use strict";
  const A = globalThis.CGPArcade, M = A.RunMap, n = A.CampaignView.node;
  const svgNS = "http://www.w3.org/2000/svg";
  const rows = [...new Set(M.phase.nodes.map(node => node.y))].sort((a, b) => a - b);
  const names = { france: "Frankreich", england: "England", canada: "Kanada", korea: "Korea", russia: "Russland", italy: "Italien" };
  const labels = {
    locked: "gesperrt", unreachable: "außerhalb deiner Route", current: "aktuelle Station",
    reachable: "erreichbar", completed: "abgeschlossen", won: "gewonnen", failed: "ausgeschieden",
  };
  const marks = { completed: "✓", won: "★", failed: "×", locked: "·", unreachable: "–" };
  const landscape = matchMedia("(orientation: landscape) and (max-height: 540px)");
  const raceName = node => names[node.id] || CGPArcadeData.tracks[node.trackId].name;

  function position(node, across) {
    // Keep the published lane relationships and place each station in its
    // own viewport-sized row (or column on short landscape screens).
    const x = 50 + (node.x - 50) * (100 / 105);
    const y = (rows.indexOf(node.y) + .5) * 100 / rows.length;
    return across ? [100 - y, x] : [x, y];
  }

  function arrange(board) {
    const across = landscape.matches;
    board.dataset.direction = across ? "across" : "up";
    for (const button of board.querySelectorAll("[data-node]")) {
      const [x, y] = position(M.get(button.dataset.node), across);
      button.style.left = x + "%";
      button.style.top = y + "%";
    }
    for (const path of board.querySelectorAll("path")) {
      const [x1, y1] = position(M.get(path.dataset.from), across);
      const [x2, y2] = position(M.get(path.dataset.to), across);
      path.setAttribute("d", `M${x1 * 10},${y1 * 10} L${x2 * 10},${y2 * 10}`);
    }
  }

  function describe(run, node) {
    if (node.kind === "race") return {
      title: raceName(node),
      icon: node.flag,
      subtitle: `R${node.level} · Top ${node.cutoff}`,
      detail: node.final ? "Finale. Nur Platz 1 führt zum Sieg." : `Rennen ${node.level}. Zum Weiterkommen brauchst du Platz ${node.cutoff} oder besser.`,
    };
    const type = M.eventTypes.find(t => t.id === run.eventContents[node.id].typeId);
    return {
      title: type.name, icon: type.symbol, subtitle: `Event ${node.letter}`,
      detail: `Event ${node.letter}. Danach führt die Route nach ${raceName(M.get(M.outgoing(node.id)[0]))}. Das Test-Event hat keinen Gameplay-Effekt.`,
    };
  }

  function attach(board, { onEnter, onInspect }) {
    landscape.addEventListener("change", () => arrange(board));
    function focus(id) {
      board.querySelector(`[data-node="${id}"]`)?.focus({ preventScroll: true });
    }
    function render(run) {
      const svg = document.createElementNS(svgNS, "svg");
      svg.setAttribute("viewBox", "0 0 1000 1000");
      svg.setAttribute("preserveAspectRatio", "none");
      svg.setAttribute("aria-hidden", "true");
      svg.classList.add("run-map-lines");
      const states = new Map(M.phase.nodes.map(node => [node.id, A.RogueliteRun.nodeState(run, node.id)]));
      const playable = new Set(A.RogueliteRun.reachable(run));
      for (const [from, to] of M.phase.edges) {
        const path = document.createElementNS(svgNS, "path");
        path.dataset.from = from;
        path.dataset.to = to;
        const index = run.route.indexOf(from);
        path.classList.toggle("is-chosen", index >= 0 && run.route[index + 1] === to);
        path.classList.toggle("is-pruned", states.get(to) === "unreachable");
        svg.append(path);
      }
      const buttons = M.phase.nodes.map(node => {
        const state = states.get(node.id), available = playable.has(node.id);
        const info = describe(run, node);
        const button = n("button", undefined, "run-node is-" + node.kind);
        button.type = "button";
        button.dataset.node = node.id;
        button.dataset.state = state;
        button.dataset.playable = String(available);
        if (node.id === run.phase.currentNode) button.setAttribute("aria-current", "step");
        const meta = n("span", undefined, "run-node-meta");
        meta.setAttribute("aria-hidden", "true");
        meta.append(n("span", info.icon, "run-node-icon"), n("span", info.subtitle));
        if (marks[state]) meta.append(n("span", marks[state]));
        button.append(n("strong", info.title), meta);
        button.setAttribute("aria-label", `${info.title} · ${info.subtitle} · ${available ? "erreichbar" : labels[state]}`);
        if (!available) button.setAttribute("aria-haspopup", "dialog");
        button.onclick = () => available ? onEnter(node.id) : onInspect(node, info, labels[state]);
        return button;
      });
      board.replaceChildren(svg, ...buttons);
      arrange(board);
    }
    return Object.freeze({ render, focus });
  }

  A.RunMapUI = Object.freeze({ attach, describe });
})();
