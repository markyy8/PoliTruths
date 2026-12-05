/* Economía — Interactive 2000–2026 indicator explorer, deltas per gov, dumbbells, aligned small multiples */
(() => {
  "use strict";
  const D = window.DVH;
  const C = window.DVHCharts;

  let DATA, HISTORY, currentGov = null, activeInd = "paro", fullHistory = false;

  function renderExplorer() {
    const ind = DATA.indicators[activeInd];
    if (!ind) return;
    D.$("#exp-title").textContent = `${ind.label} (${ind.unit})`;
    const pts = (ind.series || []).map(([p, v]) => ({
      x: D.periodYear(p),
      y: v,
      label: D.fmtPeriod(p)
    }));

    const bands = DATA.governments.filter((g) => g.start).map((g) => ({
      x0: D.dateYear(g.start),
      x1: D.dateYear(g.end || D.today()),
      label: g.name.split(" ")[0],
      color: g.party.startsWith("PP") ? "#1E6BB8" : "#D42B2B",
      opacity: g.id === currentGov ? 0.16 : 0.055
    }));

    const events = (HISTORY?.macro_events || []).map((e) => ({ x: e.year + 0.5, label: e.label }));
    const minY = Math.floor(pts[0]?.x || 2000), maxY = Math.floor(pts[pts.length - 1]?.x || 2026);
    const xTicks = [];
    for (let y = Math.ceil(minY / 4) * 4; y <= maxY; y += 4) xTicks.push({ x: y + 0.5, label: String(y) });

    C.renderLineSeries(D.$("#explorer-line .plot"), [{
      name: ind.label,
      points: pts,
      color: "var(--ink)",
      width: 2,
      endLabel: `${D.fmtNum(pts[pts.length - 1].y, ind)} ${ind.unit}`
    }], {
      bands, events, xTicks,
      fmtY: (v) => v.toFixed(ind.decimals === 0 ? 0 : 1),
      fmtTip: (v) => `${D.fmtNum(v, ind)} ${ind.unit}`,
      aria: `${ind.label} serie histórica completa`
    });
    D.$("#exp-annot").innerHTML = `${D.esc(ind.note)} · <a href="${D.esc(ind.url)}" target="_blank" rel="noopener">${D.esc(ind.source)}</a>`;

    // Diverging delta bars across governments that have data for this indicator
    const deltaItems = DATA.governments.filter((g) => g.start).map((g) => {
      const w = D.econWindow(DATA, g.id);
      const { now, then } = D.econPoints(ind, w);
      if (!now || !then) return null;
      const diff = now[1] - then[1];
      return {
        label: `${g.name} (${g.start.slice(0, 4)})`,
        value: diff,
        valueLabel: D.fmtDelta(diff, ind).replace(/^[▲▼=]\s*/, ""),
        fill: g.id === currentGov ? "var(--ink)" : (g.party.startsWith("PP") ? "#1E6BB8" : "#D42B2B"),
        tip: `<b>${D.esc(g.name)}</b><br>${D.fmtNum(then[1], ind)} (${D.fmtPeriod(then[0])}) → ${D.fmtNum(now[1], ind)} (${D.fmtPeriod(now[0])})<br>${D.fmtDelta(diff, ind)}`
      };
    }).filter(Boolean);

    C.renderBarChart(D.$("#explorer-delta .plot"), deltaItems, {
      diverging: true, labelW: 132, rightW: 78,
      aria: `Cambio de ${ind.label} por legislatura`
    });
  }

  function renderPills() {
    D.$("#ind-pills").innerHTML = Object.entries(DATA.indicators).map(([k, ind]) =>
      `<button type="button" class="seg-btn" data-ind="${k}" aria-pressed="${k === activeInd}">${D.esc(ind.label)}</button>`
    ).join("");
    D.$("#ind-pills").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      activeInd = b.dataset.ind;
      renderPills();
      renderExplorer();
    }));
  }

  function renderMandate() {
    const w = D.econWindow(DATA, currentGov), g = w.g;
    D.$("#eco-kicker").textContent = g ? `${g.name} · ${g.president}` : "Todos los mandatos";
    D.$("#eco-title").textContent = !w.start ? "Últimos datos oficiales" : g.end ? "Al llegar y al irse" : "Al llegar y ahora";
    D.$("#eco-sub").textContent = !w.start
      ? "Último valor publicado de los nueve indicadores."
      : `Último dato antes de que ${g.name} tomara posesión (${D.fmtDate(g.start)}) frente al ${g.end ? `último antes de su salida (${D.fmtDate(g.end)})` : "último publicado"}.`;
    C.renderDumbbells(D.$("#eco-grid"), DATA.indicators, w);

    D.$("#mult-sub").textContent = fullHistory
      ? "Serie histórica completa disponible (2000/2005–2026). La franja sombreada señala el mandato seleccionado."
      : w.start
        ? `Desde dos años antes de que ${g.name} tomara posesión. ○ al llegar, ● último dato. Cada panel usa su propia escala.`
        : "Últimos ocho años. ● último dato. Cada panel usa su propia escala.";
    C.renderSmallMultiples(D.$("#mult-grid"), DATA.indicators, w, { fullHistory });
  }

  function renderAll() {
    D.renderGovs(D.$("#govs"), DATA, currentGov, (id) => {
      currentGov = id;
      D.updateQuery({ gov: id });
      renderAll();
    }, { hideCounts: true });
    renderPills();
    renderExplorer();
    renderMandate();
  }

  D.initChrome("economia", "Indicadores económicos · 2000–2026");
  D.$("#range-term").addEventListener("click", () => {
    fullHistory = false;
    D.$("#range-term").setAttribute("aria-pressed", "true");
    D.$("#range-full").setAttribute("aria-pressed", "false");
    renderMandate();
  });
  D.$("#range-full").addEventListener("click", () => {
    fullHistory = true;
    D.$("#range-term").setAttribute("aria-pressed", "false");
    D.$("#range-full").setAttribute("aria-pressed", "true");
    renderMandate();
  });

  Promise.all([D.loadData(), D.loadHistory().catch(() => null)]).then(([d, h]) => {
    DATA = d; HISTORY = h;
    D.setUpdated(d);
    const qGov = D.getParam("gov");
    const current = d.governments.find((g) => !g.end && !g.projected);
    currentGov = qGov !== null ? (qGov || null) : (current ? current.id : null);
    renderAll();
  }).catch((err) => {
    console.error(err);
  });
})();
