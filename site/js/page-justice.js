/* Justicia y Corrupción — CPI trend, judicial status breakdown, filterable landmark cases */
(() => {
  "use strict";
  const D = window.DVH;
  const C = window.DVHCharts;

  let HISTORY, filterParty = "", filterStatus = "", filterQ = "";

  const STATUS_STYLE = {
    firme: { chip: "st-not_achieved", icon: "⚖", fill: "var(--c-not_achieved)" },
    revisada: { chip: "st-partial", icon: "◐", fill: "var(--c-partial)" },
    recurrida: { chip: "st-partial", icon: "◐", fill: "#D99200" },
    parcial: { chip: "st-in_progress", icon: "◷", fill: "var(--c-in_progress)" },
    instruccion: { chip: "st-pending", icon: "○", fill: "var(--c-pending)" }
  };

  function renderCharts() {
    const cpi = HISTORY.cpi;
    const pts = cpi.series.map((d) => ({
      x: d.year,
      y: d.score,
      label: `${d.year} (Puesto #${d.rank}/${d.countries})`,
      tip: `<b>${d.year}</b><br>Puntuación: ${d.score}/100<br>Puesto mundial: #${d.rank} de ${d.countries}`
    }));
    C.renderLineSeries(D.$("#cpi-chart .plot"), [{
      name: "CPI España",
      points: pts,
      color: "var(--c-not_achieved)",
      endLabel: `${pts[pts.length - 1].y}/100`
    }], {
      dots: true, minY: 45, maxY: 70,
      xTicks: [2012, 2015, 2018, 2021, 2025].map((y) => ({ x: y, label: String(y) })),
      aria: "Evolución del Índice de Percepción de la Corrupción en España 2012-2025"
    });
    D.$("#cpi-annot").innerHTML = `En 2025 España cayó a 55 puntos (puesto #49 de 182), su mínimo desde 2012. <a href="${D.esc(cpi.url)}" target="_blank" rel="noopener">Transparency International</a>`;

    const cases = HISTORY.judicial_cases;
    const byStatus = {};
    cases.forEach((c) => { byStatus[c.status_label] = (byStatus[c.status_label] || 0) + 1; });
    const statusColors = {
      "Sentencia firme": "var(--c-not_achieved)",
      "Revisada por el TC": "var(--c-partial)",
      "Condena recurrida": "#D99200",
      "Condenas parciales": "var(--c-in_progress)",
      "En instrucción / juicio": "var(--c-pending)",
      "En juicio oral": "#6F6A61"
    };
    C.renderDonut(D.$("#cases-donut .plot"), Object.entries(byStatus).map(([label, value]) => ({
      label, value, fill: statusColors[label] || "var(--ink)", color: statusColors[label] || "var(--ink)"
    })), {
      centerValue: cases.length, centerLabel: "causas",
      aria: "Causas por situación procesal"
    });

    const byParty = {};
    cases.forEach((c) => { byParty[c.party] = (byParty[c.party] || 0) + 1; });
    const partyColors = { PP: "#1E6BB8", PSOE: "#D42B2B", "CDC / CiU": "#2E4A7D", Transversal: "#7A7770" };
    C.renderBarChart(D.$("#cases-by-party .plot"), Object.entries(byParty)
      .sort((a, b) => b[1] - a[1])
      .map(([label, value]) => ({
        label, value, valueLabel: `${value} ${value === 1 ? "causa" : "causas"}`,
        fill: partyColors[label] || "var(--ink)"
      })), {
      labelW: 110, rightW: 80, xTicks: [0, 2, 4, 6],
      aria: "Macrocausas documentadas por partido"
    });

    const withPrison = cases.filter((c) => c.prison).length;
    C.renderDonut(D.$("#prison-donut .plot"), [
      { label: "Con ingresos en prisión", value: withPrison, fill: "var(--ink)", color: "var(--ink)" },
      { label: "Sin ingreso / pendiente / revisada", value: cases.length - withPrison, fill: "var(--grid)", color: "var(--grid)" }
    ], {
      centerValue: `${D.pct(withPrison, cases.length)}%`, centerLabel: "con prisión",
      aria: "Proporción de causas con ingreso en prisión"
    });
  }

  function renderCases() {
    const q = filterQ.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const list = HISTORY.judicial_cases.filter((c) =>
      (!filterParty || c.party === filterParty) &&
      (!filterStatus || c.status === filterStatus) &&
      (!q || (c.name + " " + c.summary + " " + c.convicted_summary + " " + c.party).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q)));

    D.$("#j-count").textContent = D.plural(list.length, "macrocausa documentada", "macrocausas documentadas");
    D.$("#cases-grid").innerHTML = list.length ? list.map((c) => {
      const st = STATUS_STYLE[c.status] || STATUS_STYLE.instruccion;
      return `<article class="case-card">
        <div class="case-top">
          <span class="chip ${st.chip}"><i aria-hidden="true">${st.icon}</i>${D.esc(c.status_label)}</span>
          <span class="badge">${D.esc(c.party)}</span>
        </div>
        <h3>${D.esc(c.name)}</h3>
        <div class="case-meta">${D.esc(c.years)} · ${D.esc(c.court)}</div>
        <p>${D.esc(c.summary)}</p>
        <div class="case-convicted"><strong>Condenas / implicados:</strong> ${D.esc(c.convicted_summary)}</div>
        <div class="pill-row">
          ${c.prison ? `<span class="pill">Con ingreso en prisión</span>` : ""}
          <a class="pill" href="${D.esc(c.source_url)}" target="_blank" rel="noopener">${D.esc(c.source_label)}</a>
        </div>
      </article>`;
    }).join("") : `<p class="empty">Ninguna causa coincide con los filtros.</p>`;
  }

  function initFilters() {
    const parties = [...new Set(HISTORY.judicial_cases.map((c) => c.party))];
    const statuses = [...new Set(HISTORY.judicial_cases.map((c) => c.status))];
    const statusLabels = Object.fromEntries(HISTORY.judicial_cases.map((c) => [c.status, c.status_label]));

    parties.forEach((p) => D.$("#j-party").insertAdjacentHTML("beforeend", `<option value="${D.esc(p)}">${D.esc(p)}</option>`));
    statuses.forEach((s) => D.$("#j-status").insertAdjacentHTML("beforeend", `<option value="${D.esc(s)}">${D.esc(statusLabels[s])}</option>`));

    D.$("#j-party").addEventListener("change", (e) => { filterParty = e.target.value; renderCases(); });
    D.$("#j-status").addEventListener("change", (e) => { filterStatus = e.target.value; renderCases(); });
    D.$("#j-q").addEventListener("input", (e) => { filterQ = e.target.value; renderCases(); });
  }

  D.initChrome("justicia", "Macrocausas, sentencias e índices de corrupción");
  Promise.all([D.loadData(), D.loadHistory()]).then(([d, h]) => {
    HISTORY = h;
    D.setUpdated(d);
    const m = h.judicial_methodology;
    D.$("#justice-method").innerHTML = `<strong>${D.esc(m.title)}:</strong> ${D.esc(m.summary)} <a href="${D.esc(m.cgpj_url)}" target="_blank" rel="noopener">Consultar Repositorio CGPJ →</a>`;
    initFilters();
    renderCharts();
    renderCases();
  }).catch((err) => console.error(err));
})();
