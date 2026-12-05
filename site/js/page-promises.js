/* Promesas — Full analytics + filterable CSS Grid promise archive */
(() => {
  "use strict";
  const D = window.DVH;
  const C = window.DVHCharts;
  const PAGE = 20;

  let DATA, state = { gov: null, area: "", status: "", origin: "", q: "", shown: PAGE };

  const govPromises = () => DATA.promises.filter((p) => !state.gov || p.government === state.gov);

  function filtered() {
    const q = state.q.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    return govPromises().filter((p) =>
      (!state.area || p.areas.includes(state.area)) &&
      (!state.status || p.status === state.status) &&
      (!state.origin || p.origin === state.origin) &&
      (!q || (p.title + " " + (p.quote || "") + " " + (p.status_reason || "")).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q)));
  }

  function renderHeader() {
    const g = D.govById(DATA, state.gov);
    const list = govPromises();
    D.$("#p-kicker").textContent = g ? `${g.name} · ${g.president}` : "Todas las legislaturas (2000–2026)";
    D.$("#p-title").textContent = g ? `Promesas de ${g.name}` : "Archivo completo de promesas";
    D.$("#p-sub").textContent = g
      ? `${list.length} promesas registradas (${g.start ? g.start.slice(0, 4) : "programa"}–${g.end ? g.end.slice(0, 4) : g.projected ? "pendiente" : "hoy"}). Cada estado enlaza a su prueba oficial.`
      : `${list.length} promesas contrastadas entre Aznar II (2000) y las candidaturas del 29-N.`;
  }

  function renderCharts() {
    const list = govPromises(), c = D.counts(list), total = list.length;
    const evalN = total - c.pending;

    // 1. Donut chart
    const segs = D.STATUS_ORDER.map((s) => ({
      label: DATA.statuses[s],
      value: c[s],
      fill: D.fill(s),
      color: `var(--c-${s})`,
      stroke: s === "pending" ? "var(--c-pending)" : "var(--paper)"
    }));
    C.renderDonut(D.$("#donut-fig .plot"), segs, {
      centerValue: evalN ? `${D.pct(c.achieved, evalN)}%` : total,
      centerLabel: evalN ? "cumplidas" : "sin iniciar",
      aria: "Distribución de promesas por estado"
    });
    D.$("#donut-fig .annot").textContent = evalN
      ? `${c.achieved} cumplidas íntegramente y ${c.partial} parciales sobre ${evalN} evaluables.`
      : "Gobierno en negociación: todas las promesas permanecen en espera.";

    // 2. Cross-government comparison bar chart (2000–2026)
    const govItems = DATA.governments.filter((g) => !g.projected).map((g) => {
      const gl = DATA.promises.filter((p) => p.government === g.id);
      const gc = D.counts(gl), ev = gl.length - gc.pending;
      const share = ev ? D.pct(gc.achieved, ev) : 0;
      return {
        label: `${g.name} (${g.start.slice(0, 4)})`,
        value: share,
        valueLabel: `${share}% (${gc.achieved}/${ev})`,
        fill: g.id === state.gov ? "var(--c-achieved)" : "var(--ink)",
        tip: `<b>${D.esc(g.name)} (${D.esc(g.party)})</b><br>Cumplidas: ${gc.achieved} de ${ev} (${share}%)<br>Parciales: ${gc.partial} · No cumplidas: ${gc.not_achieved}`
      };
    });
    C.renderBarChart(D.$("#gov-compare .plot"), govItems, {
      labelW: 132, rightW: 84, xTicks: [0, 25, 50, 75, 100], unit: "%",
      aria: "Porcentaje de promesas cumplidas por Gobierno desde 2000"
    });

    // 3. Stacked Bars by area & 4. Over time
    C.renderStackedBars(D.$("#by-area"), list, DATA);
    C.renderOverTime(D.$("#over-time"), list);
  }

  function renderQuickStatus() {
    const list = govPromises(), c = D.counts(list);
    D.$("#quick-status").innerHTML = `<button type="button" class="seg-btn" data-st="" aria-pressed="${!state.status}">Todas (${list.length})</button>` +
      D.STATUS_ORDER.filter((s) => c[s]).map((s) =>
        `<button type="button" class="seg-btn" data-st="${s}" aria-pressed="${state.status === s}">${D.ICON[s]} ${D.esc(DATA.statuses[s])} (${c[s]})</button>`
      ).join("");
    D.$("#quick-status").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      state.status = b.dataset.st;
      state.shown = PAGE;
      D.$("#f-status").value = state.status;
      D.updateQuery({ status: state.status });
      renderQuickStatus();
      renderList();
    }));
  }

  function promiseCard(p) {
    const ev = p.evidence || [];
    const evHtml = ev.length ? `<details><summary>${ev.length === 1 ? "1 prueba" : ev.length + " pruebas"}</summary><ul>${ev.map((e) =>
      `<li>${D.fmtDate(e.date)} · <a href="${D.esc(e.url)}" rel="noopener" target="_blank">${D.esc(e.title)}</a>${e.strong ? "" : ' <span class="badge">posible relación</span>'}</li>`).join("")}</ul></details>` : "";
    const quote = p.quote && p.quote !== p.title ? `<blockquote>${D.esc(p.quote.slice(0, 400))}${p.quote.length > 400 ? "…" : ""}</blockquote>` : "";
    const mentions = (p.mentions || []).length > 1 ? ` · repetida ${p.mentions.length} veces` : "";
    const deadline = p.deadline && p.deadline !== "term" ? ` · plazo: ${p.deadline.slice(0, 4)}` : p.deadline === "term" ? " · plazo: esta legislatura" : "";
    const review = p.researched
      ? `<span class="badge">Con fuentes · sin revisar</span>`
      : p.auto ? `<span class="badge">Estado automático</span>` : `<span class="badge ok">✓ Revisada</span>`;
    const showReason = p.status_reason && !(p.origin === "auto" && p.status_reason.startsWith("Pendiente: aún no hay pruebas"));
    return `<li class="promise" id="p-${D.esc(p.id)}">
      <div class="row">${D.chip(p.status, DATA.statuses)}<span class="areas">${p.areas.map((a) => D.esc(DATA.areas[a] || a)).join(" · ")}</span>${review}</div>
      <h3>${D.esc(D.cleanTitle(p))}</h3>
      <div class="meta">Dicho el ${D.fmtDate(p.made_on)}${p.made_at ? " · " + D.esc(p.made_at) : ""}${p.who ? " · " + D.esc(p.who) : ""}${deadline}${mentions}${!state.gov ? " · " + D.esc((D.govById(DATA, p.government) || {}).name || p.government) : ""}</div>
      ${showReason ? `<p class="reason">${D.esc(p.status_reason)}</p>` : ""}
      ${evHtml}
      <details><summary>Fuente original</summary>${quote}<a href="${D.esc(p.source.url)}" rel="noopener" target="_blank">${D.esc(p.source.name)}</a></details>
    </li>`;
  }

  function renderList() {
    const list = D.sortByStatus(filtered());
    D.$("#count").textContent = D.plural(list.length, "promesa", "promesas");
    D.$("#promises").innerHTML = list.length
      ? list.slice(0, state.shown).map(promiseCard).join("")
      : `<li class="empty">No hay promesas con estos filtros.</li>`;
    D.$("#more").hidden = list.length <= state.shown;
  }

  function focusPromise(id) {
    if (!id) return;
    const idx = D.sortByStatus(filtered()).findIndex((p) => p.id === id);
    if (idx < 0) return;
    state.shown = Math.max(state.shown, idx + 1);
    renderList();
    const el = document.getElementById("p-" + id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
    }
  }

  function renderAll() {
    D.renderGovs(D.$("#govs"), DATA, state.gov, (id) => {
      state.gov = id;
      state.shown = PAGE;
      D.updateQuery({ gov: id });
      renderAll();
    });
    renderHeader();
    renderCharts();
    renderQuickStatus();
    renderList();
  }

  function initFilters() {
    const areaSel = D.$("#f-area"), statusSel = D.$("#f-status"), origSel = D.$("#f-origin");
    Object.entries(DATA.areas).forEach(([k, v]) => areaSel.insertAdjacentHTML("beforeend", `<option value="${k}">${D.esc(v)}</option>`));
    D.STATUS_ORDER.forEach((s) => statusSel.insertAdjacentHTML("beforeend", `<option value="${s}">${D.esc(DATA.statuses[s])}</option>`));
    areaSel.value = state.area;
    statusSel.value = state.status;

    areaSel.addEventListener("change", (e) => { state.area = e.target.value; state.shown = PAGE; D.updateQuery({ area: state.area }); renderList(); });
    statusSel.addEventListener("change", (e) => { state.status = e.target.value; state.shown = PAGE; D.updateQuery({ status: state.status }); renderQuickStatus(); renderList(); });
    origSel.addEventListener("change", (e) => { state.origin = e.target.value; state.shown = PAGE; renderList(); });
    D.$("#f-q").addEventListener("input", (e) => { state.q = e.target.value; state.shown = PAGE; renderList(); });
    D.$("#more").addEventListener("click", () => { state.shown += PAGE; renderList(); });
  }

  D.initChrome("promesas", "Archivo histórico de promesas · 2000–2026");
  D.loadData().then((d) => {
    DATA = d;
    D.setUpdated(d);
    const qGov = D.getParam("gov");
    const current = d.governments.find((g) => !g.end && !g.projected);
    state.gov = qGov !== null ? (qGov || null) : (current ? current.id : null);
    state.area = D.getParam("area") || "";
    state.status = D.getParam("status") || "";
    initFilters();
    renderAll();
    focusPromise(D.getParam("p"));
  }).catch((err) => {
    console.error(err);
    D.$("#p-title").textContent = "No se pudieron cargar las promesas";
  });
})();
