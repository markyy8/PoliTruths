/* Partidos y Elecciones — 2000–2026 hemicycle, multi-party trend, turnout, party comparison */
(() => {
  "use strict";
  const D = window.DVH;
  const C = window.DVHCharts;

  let DATA, HISTORY, activeElecId = "2026";

  function renderElectionSelector() {
    const elections = HISTORY.elections;
    D.$("#elec-tabs").innerHTML = elections.map((e) =>
      `<button type="button" class="seg-btn" data-elec="${D.esc(e.id)}" aria-pressed="${e.id === activeElecId}">${D.esc(e.label)}</button>`
    ).join("");
    D.$("#elec-tabs").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      activeElecId = b.dataset.elec;
      renderElectionSelector();
      renderActiveElection();
    }));
  }

  function renderActiveElection() {
    const e = HISTORY.elections.find((x) => x.id === activeElecId) || HISTORY.elections[HISTORY.elections.length - 1];
    D.$("#elec-leg").textContent = `${e.legislature} · Participación ${e.turnout.toFixed(2).replace(".", ",")} %`;
    D.$("#hemi-title").textContent = `Congreso · Elecciones del ${e.label}`;
    C.renderHemicycle(D.$("#hemicycle-box"), e);
  }

  function renderTrends() {
    const elecs = HISTORY.elections;
    const xTicks = elecs.map((e, i) => ({ x: i, label: e.id === "2019-04" ? "19A" : e.id === "2019-11" ? "19N" : e.id.slice(2) }));
    const seatsFor = (idList) => elecs.map((e, i) => {
      const s = e.parties.filter((p) => idList.includes(p.id)).reduce((acc, p) => acc + p.seats, 0);
      return { x: i, y: s, label: e.label };
    });

    C.renderLineSeries(D.$("#seats-trend .plot"), [
      { name: "PP", color: "#1E6BB8", points: seatsFor(["pp"]), endLabel: "PP 132" },
      { name: "PSOE", color: "#D42B2B", points: seatsFor(["psoe"]), endLabel: "PSOE 116" },
      { name: "Vox", color: "#5CA438", points: seatsFor(["vox"]), endLabel: "Vox 52" },
      { name: "IU/UP/Sumar/FA", color: "#6E3FA3", points: seatsFor(["iu", "up"]), endLabel: "Izq. 10" },
    ], {
      xTicks, minY: 0, maxY: 200,
      fmtTip: (v) => `${v} escaños`,
      aria: "Evolución de escaños por partido desde 2000"
    });

    // Turnout bar chart
    const turnoutItems = elecs.map((e) => ({
      label: e.label,
      value: e.turnout,
      valueLabel: `${e.turnout.toFixed(1).replace(".", ",")} %`,
      fill: e.id === activeElecId ? "var(--ink)" : "var(--ink-muted)",
      tip: `<b>${D.esc(e.label)}</b><br>Participación: ${e.turnout.toFixed(2).replace(".", ",")} %<br>Ganador: ${D.esc(e.winner)}`
    }));
    C.renderBarChart(D.$("#turnout-chart .plot"), turnoutItems, {
      labelW: 100, rightW: 66, xTicks: [0, 25, 50, 75, 100], unit: "%",
      aria: "Participación electoral entre 2000 y 2026"
    });
  }

  function renderComparison() {
    // Promise achievement by governing party (curated + auto evaluable)
    const groups = [
      { label: "Gobiernos PP (2000–04, 11–18)", match: (g) => g.party === "PP", color: "#1E6BB8" },
      { label: "Gobiernos PSOE (2004–11, 18–20)", match: (g) => g.party === "PSOE", color: "#D42B2B" },
      { label: "Coalición PSOE–UP / Sumar (2020–26)", match: (g) => g.party.startsWith("PSOE–"), color: "#A23B72" },
    ];
    const items = groups.map((gr) => {
      const govIds = new Set(DATA.governments.filter(gr.match).map((g) => g.id));
      const list = DATA.promises.filter((p) => govIds.has(p.government) && p.status !== "pending");
      const c = D.counts(list);
      const share = D.pct(c.achieved, list.length);
      return {
        label: gr.label,
        value: share,
        valueLabel: `${share}% (${c.achieved}/${list.length})`,
        fill: gr.color,
        tip: `<b>${D.esc(gr.label)}</b><br>Cumplidas: ${c.achieved} · Parciales: ${c.partial} · En curso: ${c.in_progress} · No cumplidas: ${c.not_achieved}`
      };
    });
    C.renderBarChart(D.$("#party-promises .plot"), items, {
      labelW: 210, rightW: 86, xTicks: [0, 25, 50, 75, 100], unit: "%",
      aria: "Tasa de promesas cumplidas por partido gobernante"
    });

    // Latest election bloc donut
    const latest = HISTORY.elections[HISTORY.elections.length - 1];
    const seatSum = (ids) => latest.parties.filter((p) => ids.includes(p.id)).reduce((s, p) => s + p.seats, 0);
    C.renderDonut(D.$("#bipartisan-donut .plot"), [
      { label: "PP + Vox (184)", value: seatSum(["pp", "vox"]), fill: "#1E6BB8", color: "#1E6BB8" },
      { label: "PSOE + Izquierda (126)", value: seatSum(["psoe", "up"]), fill: "#D42B2B", color: "#D42B2B" },
      { label: "Resto territoriales (40)", value: seatSum(["erc", "bildu", "junts", "pnv", "otros"]), fill: "#7A7770", color: "#7A7770" },
    ], {
      centerValue: "184", centerLabel: "PP + Vox",
      aria: "Bloques en el Congreso tras el 29-N"
    });

    // Party profiles table
    D.$("#party-table-box").innerHTML = `<table>
      <thead><tr><th>Partido / Espacio</th><th class="num">Años en Gobierno (desde 2000)</th><th>Mandatos</th><th class="num">Techo escaños</th><th class="num">29-N 2026</th><th>Hitos legislativos destacados</th></tr></thead>
      <tbody>${HISTORY.party_profiles.map((p) => `<tr>
        <td><strong>${D.esc(p.party)}</strong></td>
        <td class="num">${p.years_in_gov_since_2000.toFixed(1).replace(".", ",")} años</td>
        <td>${p.governments.length ? D.esc(p.governments.join(", ")) : "—"}</td>
        <td class="num">${D.esc(p.peak_seats_since_2000)}</td>
        <td class="num"><strong>${p.latest_seats_2026}</strong></td>
        <td>${D.esc(p.milestones)}</td>
      </tr>`).join("")}</tbody>
    </table>`;
  }

  D.initChrome("partidos", "Elecciones y equilibrio parlamentario · 2000–2026");
  Promise.all([D.loadData(), D.loadHistory()]).then(([d, h]) => {
    DATA = d; HISTORY = h;
    D.setUpdated(d);
    renderElectionSelector();
    renderActiveElection();
    renderTrends();
    renderComparison();
  }).catch((err) => console.error(err));
})();
