(() => {
  "use strict";
  const A = globalThis.CGPArcade, M = A.RunMap, n = A.CampaignView.node;
  const svgNS = "http://www.w3.org/2000/svg";
  const columns = [...new Set(M.phase.nodes.map(node => node.y))].sort((a, b) => b - a);
  const labels = {
    locked: "gesperrt", unreachable: "außerhalb deiner Route", current: "aktuelle Station",
    reachable: "erreichbar", completed: "abgeschlossen", won: "gewonnen", failed: "ausgeschieden",
  };
  const marks = { completed: "✓", won: "★", failed: "×", locked: "·", unreachable: "–" };
  const events = {
    workshop: ["Ein Miniaturwagen steht auf der Hebebühne der Werkstatt.", "Werkstatt betreten"],
    training: ["Zwischen Pylonen wartet ein kleiner Trainingsparcours.", "Trainingsplatz betreten"],
    recruitment: ["Im Fahrerlagerbüro trifft sich das Rennteam.", "Fahrerlager betreten"],
    deal: ["Am Transporter liegt ein Angebot für das nächste Wochenende bereit.", "Angebot ansehen"],
    service: ["Der Servicewagen steht mit Werkzeug und Ersatzteilen bereit.", "Serviceplatz betreten"],
  };
  const raceName = node => CGPArcadeData.tracks[node.trackId].name;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function image(name, className) {
    const img = n("img", undefined, className);
    const path = `./assets/campaign/${name}.svg`;
    img.src = A.OverworldImages?.[path] || path;
    img.alt = "";
    img.draggable = false;
    return img;
  }

  function describe(run, node) {
    if (node.kind === "race") return {
      title: raceName(node),
      flag: node.flag,
      motif: node.final ? "finale" : "race",
      subtitle: `Rennen ${node.level} von 4`,
      detail: node.final ? "Finale. Nur Platz 1 führt zum Sieg." : `Zum Weiterkommen brauchst du Platz ${node.cutoff} oder besser.`,
      action: "Rennwochenende öffnen",
    };
    const type = M.eventTypes.find(t => t.id === run.eventContents[node.id].typeId);
    const [description, action] = events[type.id];
    const destination = raceName(M.get(M.outgoing(node.id)[0]));
    return {
      title: type.name, motif: type.id, subtitle: `Event ${node.letter}`,
      detail: `${description} Danach führt die Route nach ${destination}.`,
      action,
    };
  }

  function attach(board, { viewport, previous, next, onInspect }) {
    const land = image("overworld", "run-map-land");
    let step = 0, currentId, positionedWidth = 0, drag;
    const column = id => columns.indexOf(M.get(id).y);
    const x = id => (column(id) + .5) * step;
    const y = id => 50 + (M.get(id).x - 50) * .95;
    const buttonFor = id => board.querySelector(`[data-node="${id}"]`);
    const camera = (left, smooth = false) => viewport.scrollTo({
      left, behavior: smooth && !reducedMotion.matches ? "smooth" : "instant",
    });
    function updateArrows() {
      previous.disabled = viewport.scrollLeft <= 1;
      next.disabled = viewport.scrollLeft >= viewport.scrollWidth - viewport.clientWidth - 1;
    }
    function lookAt(id = currentId, smooth = false) {
      if (!id || !viewport.clientWidth) return;
      if (viewport.clientWidth !== positionedWidth) layout();
      // Leave space ahead at each station so the next branch is easy to discover.
      camera(x(id) - Math.max(step / 2, viewport.clientWidth * .25), smooth);
      updateArrows();
    }
    function layout() {
      const width = viewport.clientWidth, height = viewport.clientHeight;
      if (!width || !height || !currentId) return;
      const previousCenter = step && (viewport.scrollLeft + positionedWidth / 2) / step;
      step = Math.max(160, Math.min(460, Math.round(width * .44)));
      positionedWidth = width;
      board.style.width = step * columns.length + "px";
      board.style.setProperty("--station-height", Math.max(44, Math.min(156, Math.floor(height * .30))) + "px");
      const svg = board.querySelector("svg");
      svg.setAttribute("viewBox", `0 0 ${step * columns.length} 100`);
      for (const button of board.querySelectorAll("[data-node]")) {
        button.style.left = x(button.dataset.node) + "px";
        button.style.top = y(button.dataset.node) + "%";
      }
      for (const path of svg.querySelectorAll("path")) {
        const { from, to } = path.dataset, start = x(from), end = x(to);
        path.setAttribute("d", `M${start} ${y(from)} C${start + step * .46} ${y(from)} ${end - step * .46} ${y(to)} ${end} ${y(to)}`);
      }
      if (previousCenter) camera(previousCenter * step - width / 2);
      updateArrows();
    }
    new ResizeObserver(layout).observe(viewport);
    viewport.addEventListener("scroll", updateArrows, { passive: true });

    const pageBy = direction => camera(viewport.scrollLeft + direction * Math.max(step, viewport.clientWidth * .65), true);
    previous.onclick = () => pageBy(-1);
    next.onclick = () => pageBy(1);
    viewport.addEventListener("keydown", event => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      if (event.key === "Home" || event.key === "End") camera(event.key === "Home" ? 0 : viewport.scrollWidth, true);
      else pageBy(event.key === "ArrowLeft" ? -1 : 1);
    });
    viewport.addEventListener("focusin", event => {
      const button = event.target.closest("[data-node]");
      if (!button) return;
      const area = viewport.getBoundingClientRect(), hit = button.getBoundingClientRect();
      if (hit.left < area.left || hit.right > area.right) camera(x(button.dataset.node) - viewport.clientWidth / 2);
    });
    viewport.addEventListener("wheel", event => {
      if (!event.shiftKey || event.deltaX || !event.deltaY) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientWidth : 1;
      camera(viewport.scrollLeft + event.deltaY * unit);
    }, { passive: false });

    // Touch uses native horizontal scrolling and its momentum. Capture only
    // mouse drags after a deliberate movement, so an ordinary click still opens details.
    viewport.addEventListener("pointerdown", event => {
      drag = event.pointerType === "mouse" && event.button === 0
        ? { id: event.pointerId, x: event.clientX, left: viewport.scrollLeft, moved: false } : undefined;
    });
    viewport.addEventListener("pointermove", event => {
      if (drag?.id !== event.pointerId || !(event.buttons & 1)) return;
      const delta = event.clientX - drag.x;
      if (!drag.moved && Math.abs(delta) < 7) return;
      if (!drag.moved) viewport.setPointerCapture(event.pointerId);
      drag.moved = true;
      viewport.classList.add("is-dragging");
      camera(drag.left - delta);
    });
    function release() { viewport.classList.remove("is-dragging"); }
    viewport.addEventListener("pointerup", release);
    viewport.addEventListener("pointercancel", release);
    viewport.addEventListener("lostpointercapture", release);
    viewport.addEventListener("click", event => {
      if (drag?.moved && event.detail) event.stopImmediatePropagation();
      drag = undefined;
    }, true);

    function render(run, { smoothCamera = false } = {}) {
      currentId = run.phase.currentNode;
      const svg = document.createElementNS(svgNS, "svg");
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
        if (node.id === currentId) button.setAttribute("aria-current", "step");
        const caption = n("span", `${info.flag ? info.flag + " " : ""}${info.title}`, "run-node-caption");
        caption.setAttribute("aria-hidden", "true");
        const marker = n("span", marks[state] || (available ? "→" : "·"), "run-node-marker");
        marker.setAttribute("aria-hidden", "true");
        button.append(image(info.motif, "run-node-art"), caption, marker);
        button.setAttribute("aria-label", `${info.title} · ${info.subtitle} · ${available ? "erreichbar" : labels[state]}`);
        button.setAttribute("aria-haspopup", "dialog");
        button.onclick = () => onInspect(node, info, labels[state], button);
        return button;
      });
      board.replaceChildren(land, svg, ...buttons);
      layout();
      lookAt(currentId, smoothCamera);
    }
    return Object.freeze({ render, lookAt, focus: id => buttonFor(id)?.focus({ preventScroll: true }) });
  }

  A.RunMapUI = Object.freeze({ attach, describe, image });
})();
