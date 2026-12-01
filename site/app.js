/* Dicho vs. Hecho — front end. No dependencies; reads data/data.json. */
(() => {
  "use strict";

  const CORE = ["achieved", "partial", "in_progress", "not_achieved"];
  const STATUS_ORDER = [...CORE, "pending"];
  const ICON = { achieved: "✓", partial: "◑", in_progress: "◔", not_achieved: "✕", pending: "…" };
  const COLOR = { achieved: "var(--good)", partial: "var(--serious)", in_progress: "var(--warning)", not_achieved: "var(--critical)", pending: "var(--muted)" };
  const PAGE = 20;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (iso) => iso ? new Date(iso + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "";
  const fmtMonth = (ym) => new Date(ym + "-15T12:00:00").toLocaleDateString("es-ES", { month: "short", year: "2-digit" });
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  let DATA, state = { gov: null, area: "", status: "", q: "", shown: PAGE };

  const statusChip = (s) => `<span class="st st-${s}"><i aria-hidden="true">${ICON[s]}</i>${esc(DATA.statuses[s])}</span>`;

  // ---- tooltip -----------------------------------------------------------
  const tip = $("#tip");
  function showTip(evt, html) {
    tip.innerHTML = html; tip.hidden = false;
    const x = Math.min(evt.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
    const y = Math.min(evt.clientY + 14, window.innerHeight - tip.offsetHeight - 8);
    tip.style.left = x + "px"; tip.style.top = y + "px";
  }
  const hideTip = () => { tip.hidden = true; };

  function bindTips(root) {
    root.querySelectorAll("[data-tip]").forEach((el) => {
      el.addEventListener("mousemove", (e) => showTip(e, el.dataset.tip));
      el.addEventListener("mouseleave", hideTip);
      el.addEventListener("focus", (e) => { const r = el.getBoundingClientRect(); showTip({ clientX: r.right, clientY: r.top }, el.dataset.tip); });
      el.addEventListener("blur", hideTip);
    });
  }

  // ---- data helpers --------------------------------------------------------
  const govPromises = () => DATA.promises.filter((p) => !state.gov || p.government === state.gov);
  const gov = (id) => DATA.governments.find((g) => g.id === id) || null;
  const govName = (id) => (gov(id) || {}).name || id;
  const counts = (list) => Object.fromEntries(STATUS_ORDER.map((s) => [s, list.filter((p) => p.status === s).length]));

  // ---- government selector ------------------------------------------------
  function renderGovs() {
    const nav = $("#govs");
    // Hide past governments that have no promises recorded yet.
    const govs = [...DATA.governments].reverse()
      .filter((g) => g.projected || !g.end || DATA.promises.some((p) => p.government === g.id));
    const btn = (id, label, n) =>
      `<button type="button" data-gov="${id}" aria-pressed="${state.gov === id}">${esc(label)}<small>${n}</small></button>`;
    nav.innerHTML = govs
      .map((g) => btn(g.id, g.name + (g.projected ? " (en negociación)" : g.end ? "" : " (en funciones)"), DATA.promises.filter((p) => p.government === g.id).length))
      .join("") + btn("", "Todos", DATA.promises.length);
    nav.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      state.gov = b.dataset.gov || null; state.shown = PAGE; renderAll();
    }));
    nav.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String((b.dataset.gov || null) === state.gov)));
  }

  // ---- summary --------------------------------------------------------------
  function renderSummary() {
    const list = govPromises();
    const c = counts(list), total = list.length;
    const who = state.gov ? `El Gobierno ${esc(govName(state.gov))}` : "Los Gobiernos de España";
    const auto = list.filter((p) => p.auto).length;
    if (!total) {
      $("#summary").innerHTML = `<div class="card empty">Todavía no hay promesas registradas para este Gobierno.</div>`;
      return;
    }
    const g = gov(state.gov);
    if (g && g.projected) {
      const byWho = {};
      list.forEach((p) => { byWho[p.who] = (byWho[p.who] || 0) + 1; });
      $("#summary").innerHTML = `
        <div class="card projected-note">
          <p class="headline">${esc(g.name)}: ${total} promesas registradas, a la espera de gobernar.</p>
          <p class="note" style="margin-top:0">${esc(g.note || "")}</p>
          <p class="note">${Object.entries(byWho).map(([w, n]) => `${esc(w)}: ${n}`).join(" · ")}. Cuando el nuevo Gobierno tome posesión, estas promesas empezarán a evaluarse igual que las demás.</p>
        </div>`;
      return;
    }
    const seg = CORE.filter((s) => c[s]).map((s) =>
      `<div class="bg-${s}" style="flex:${c[s]}" tabindex="0" data-tip="<b>${esc(DATA.statuses[s])}</b><br>${c[s]} de ${total} (${pct(c[s], total)}%)"></div>`).join("");
    $("#summary").innerHTML = `
      <div class="card">
        <p class="headline">${who} ha cumplido <span class="pct">${c.achieved} de ${total}</span> promesas (${pct(c.achieved, total)}%)${c.partial ? `, y ${c.partial} solo en parte` : ""}.</p>
        <div class="segbar" role="img" aria-label="${STATUS_ORDER.map((s) => `${DATA.statuses[s]}: ${c[s]}`).join(", ")}">${seg}</div>
        <div class="tiles">
          ${CORE.map((s) => `<button class="tile card" type="button" data-status="${s}" style="text-align:left;font:inherit;color:inherit;cursor:pointer">
            <div class="n">${c[s]}</div><div class="l">${statusChip(s)} · ${pct(c[s], total)}%</div></button>`).join("")}
        </div>
        ${auto ? `<p class="note">${auto} de ${total} estados aún no los ha revisado una persona (asignados automáticamente o a partir de fuentes enlazadas).</p>` : ""}
      </div>`;
    $("#summary").querySelectorAll("[data-status]").forEach((b) => b.addEventListener("click", () => {
      state.status = b.dataset.status; $("#f-status").value = state.status; state.shown = PAGE; renderList();
      $("#promises").scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    bindTips($("#summary"));
  }

  // ---- chart: by area (horizontal stacked bars) ------------------------------
  function renderByArea() {
    const fig = $("#by-area"), list = govPromises();
    const rows = Object.keys(DATA.areas)
      .map((a) => { const l = list.filter((p) => p.areas.includes(a)); return { a, label: DATA.areas[a], n: l.length, c: counts(l) }; })
      .filter((r) => r.n).sort((x, y) => y.n - x.n);
    if (!rows.length) { fig.querySelector(".plot").innerHTML = `<p class="empty-chart">Sin datos</p>`; fig.querySelector(".table").innerHTML = ""; return; }
    const W = 460, labelW = 150, rowH = 30, barH = 16, max = Math.max(...rows.map((r) => r.n));
    const H = rows.length * rowH + 8, scale = (W - labelW - 40) / max;
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Promesas por tema y estado">`;
    rows.forEach((r, i) => {
      const y = i * rowH + 6;
      svg += `<text x="${labelW - 10}" y="${y + barH / 2 + 4}" text-anchor="end">${esc(r.label)}</text>`;
      let x = labelW;
      const segs = STATUS_ORDER.filter((s) => r.c[s]);
      segs.forEach((s, k) => {
        const w = Math.max(r.c[s] * scale - (k < segs.length - 1 ? 2 : 0), 2);
        const last = k === segs.length - 1;
        const tipHtml = `<b>${esc(r.label)}</b><br>${esc(DATA.statuses[s])}: ${r.c[s]} de ${r.n}`;
        svg += last
          ? `<path d="M${x},${y}h${Math.max(w - 4, 0)}a4,4 0 0 1 4,4v${barH - 8}a4,4 0 0 1 -4,4h-${Math.max(w - 4, 0)}z" style="fill:${COLOR[s]}" tabindex="0" data-tip="${esc(tipHtml)}"/>`
          : `<rect x="${x}" y="${y}" width="${w}" height="${barH}" style="fill:${COLOR[s]}" tabindex="0" data-tip="${esc(tipHtml)}"/>`;
        x += w + 2;
      });
      svg += `<text x="${x + 4}" y="${y + barH / 2 + 4}" class="muted">${r.n}</text>`;
    });
    svg += `</svg>`;
    fig.querySelector(".plot").innerHTML = svg + legend();
    fig.querySelector(".table").innerHTML = `<table><thead><tr><th>Tema</th>${STATUS_ORDER.map((s) => `<th class="num">${DATA.statuses[s]}</th>`).join("")}<th class="num">Total</th></tr></thead><tbody>${
      rows.map((r) => `<tr><td>${esc(r.label)}</td>${STATUS_ORDER.map((s) => `<td class="num">${r.c[s]}</td>`).join("")}<td class="num">${r.n}</td></tr>`).join("")}</tbody></table>`;
    bindTips(fig);
  }

  const legend = () => `<div class="legend">${STATUS_ORDER.filter((s) => govPromises().some((p) => p.status === s)).map((s) => `<span><i class="dot bg-${s}"></i>${ICON[s]} ${DATA.statuses[s]}</span>`).join("")}</div>`;

  // ---- chart: over time (cumulative lines, one axis) ---------------------------
  function renderOverTime() {
    const fig = $("#over-time"), list = govPromises();
    if (!list.length) { fig.querySelector(".plot").innerHTML = `<p class="empty-chart">Sin datos</p>`; fig.querySelector(".table").innerHTML = ""; return; }
    const months = [];
    const first = list.reduce((m, p) => (p.made_on < m ? p.made_on : m), list[0].made_on).slice(0, 7);
    const last = new Date().toISOString().slice(0, 7);
    for (let d = new Date(first + "-01T12:00:00"); d.toISOString().slice(0, 7) <= last; d.setMonth(d.getMonth() + 1)) months.push(d.toISOString().slice(0, 7));
    const made = months.map((m) => list.filter((p) => p.made_on.slice(0, 7) <= m).length);
    const done = months.map((m) => list.filter((p) => p.status === "achieved" && p.achieved_on && p.achieved_on.slice(0, 7) <= m).length);
    const W = 460, H = 220, L = 34, R = 12, T = 10, B = 26;
    const max = Math.max(1, ...made), n = months.length;
    const xs = (i) => L + (n === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1));
    const ys = (v) => T + (H - T - B) * (1 - v / max);
    const path = (arr) => arr.map((v, i) => `${i ? "L" : "M"}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join("");
    const ticks = niceTicks(max);
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Promesas hechas y cumplidas, acumuladas por mes">`;
    ticks.forEach((t) => { svg += `<line x1="${L}" x2="${W - R}" y1="${ys(t)}" y2="${ys(t)}" style="stroke:var(--grid)"/><text x="${L - 6}" y="${ys(t) + 4}" text-anchor="end" class="muted">${t}</text>`; });
    svg += `<line x1="${L}" x2="${W - R}" y1="${ys(0)}" y2="${ys(0)}" style="stroke:var(--axis)"/>`;
    const step = Math.max(1, Math.ceil(n / 6));
    months.forEach((m, i) => { if ((i % step === 0 && n - 1 - i >= step / 2) || i === n - 1) svg += `<text x="${xs(i)}" y="${H - 6}" text-anchor="middle" class="muted">${fmtMonth(m)}</text>`; });
    svg += `<path d="${path(made)}" style="fill:none;stroke:var(--promised);stroke-width:2;stroke-dasharray:5 3"/>`;
    svg += `<path d="${path(done)}" style="fill:none;stroke:var(--good);stroke-width:2"/>`;
    if (n === 1) svg += `<circle cx="${xs(0)}" cy="${ys(made[0])}" r="4" style="fill:var(--promised)"/><circle cx="${xs(0)}" cy="${ys(done[0])}" r="4" style="fill:var(--good)"/>`;
    svg += `<line class="xh" y1="${T}" y2="${H - B}" style="stroke:var(--axis)" visibility="hidden"/>`;
    svg += `<rect class="hit" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent"/>`;
    svg += `</svg>`;
    fig.querySelector(".plot").innerHTML = svg + `<div class="legend"><span><svg width="22" height="8"><line x1="0" x2="22" y1="4" y2="4" style="stroke:var(--promised);stroke-width:2;stroke-dasharray:5 3"/></svg>Prometidas</span><span><svg width="22" height="8"><line x1="0" x2="22" y1="4" y2="4" style="stroke:var(--good);stroke-width:2"/></svg>Cumplidas</span></div>`;
    const el = fig.querySelector("svg"), xh = el.querySelector(".xh");
    el.querySelector(".hit").addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(n - 1, Math.round(((x - L) / (W - L - R)) * (n - 1))));
      xh.setAttribute("x1", xs(i)); xh.setAttribute("x2", xs(i)); xh.setAttribute("visibility", "visible");
      showTip(e, `<b>${fmtMonth(months[i])}</b><br>Prometidas: ${made[i]}<br>Cumplidas: ${done[i]}`);
    });
    el.querySelector(".hit").addEventListener("mouseleave", () => { xh.setAttribute("visibility", "hidden"); hideTip(); });
    fig.querySelector(".table").innerHTML = `<table><thead><tr><th>Mes</th><th class="num">Prometidas (acum.)</th><th class="num">Cumplidas (acum.)</th></tr></thead><tbody>${
      months.map((m, i) => `<tr><td>${fmtMonth(m)}</td><td class="num">${made[i]}</td><td class="num">${done[i]}</td></tr>`).join("")}</tbody></table>`;
  }

  function niceTicks(max) {
    const raw = max / 4, mag = 10 ** Math.floor(Math.log10(raw || 1));
    const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) || mag;
    const out = []; for (let v = 0; v <= max; v += Math.max(1, step)) out.push(v);
    return out;
  }

  // ---- list ---------------------------------------------------------------------
  function filtered() {
    const q = state.q.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    return govPromises().filter((p) =>
      (!state.area || p.areas.includes(state.area)) &&
      (!state.status || p.status === state.status) &&
      (!q || (p.title + " " + (p.quote || "")).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(q)));
  }

  function promiseCard(p) {
    const ev = p.evidence || [];
    const evHtml = ev.length ? `<details><summary>${ev.length === 1 ? "1 prueba" : ev.length + " pruebas"}</summary><ul>${ev.map((e) =>
      `<li>${fmtDate(e.date)} · <a href="${esc(e.url)}" rel="noopener" target="_blank">${esc(e.title)}</a>${e.strong ? "" : " <span class=\"badge\">posible relación</span>"}</li>`).join("")}</ul></details>` : "";
    const quote = p.quote && p.quote !== p.title ? `<blockquote>${esc(p.quote.slice(0, 400))}${p.quote.length > 400 ? "…" : ""}</blockquote>` : "";
    const mentions = (p.mentions || []).length > 1 ? ` · repetida ${p.mentions.length} veces` : "";
    const deadline = p.deadline && p.deadline !== "term" ? ` · plazo: ${p.deadline.slice(0, 4)}` : p.deadline === "term" ? " · plazo: esta legislatura" : "";
    return `<li class="promise card">
      <div class="row">${statusChip(p.status)}
        <span class="tags">${p.areas.map((a) => `<span class="tag">${esc(DATA.areas[a] || a)}</span>`).join("")}
        ${p.researched ? `<span class="badge" title="Estado basado en las fuentes enlazadas; pendiente de revisión editorial">Con fuentes · sin revisar</span>`
          : p.auto ? `<span class="badge" title="Estado asignado por el sistema, sin revisión humana">Estado automático</span>` : `<span class="badge ok">✓ Revisada</span>`}</span></div>
      <h3>${esc(p.title)}</h3>
      <div class="meta">Dicho el ${fmtDate(p.made_on)}${p.made_at ? " · " + esc(p.made_at) : ""}${p.who ? " · " + esc(p.who) : ""}${deadline}${mentions}${!state.gov ? " · " + esc(govName(p.government)) : ""}</div>
      <p class="reason">${esc(p.status_reason || "")}</p>
      ${evHtml}
      <details><summary>Fuente original</summary>${quote}<a href="${esc(p.source.url)}" rel="noopener" target="_blank">${esc(p.source.name)}</a></details>
    </li>`;
  }

  function renderList() {
    const list = filtered();
    $("#count").textContent = `${list.length} ${list.length === 1 ? "promesa" : "promesas"}`;
    $("#promises").innerHTML = list.length
      ? list.slice(0, state.shown).map(promiseCard).join("")
      : `<li class="card empty">No hay promesas con estos filtros.</li>`;
    $("#more").hidden = list.length <= state.shown;
  }

  // ---- economy: on arrival vs now / on leaving ----------------------------------------
  const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
  function periodBounds(p) {
    let y = +p.slice(0, 4), m1 = 1, m2 = 12;
    if (/Q\d$/.test(p)) { const q = +p.slice(-1); m1 = (q - 1) * 3 + 1; m2 = q * 3; }
    else if (/^\d{4}-\d{2}$/.test(p)) { m1 = m2 = +p.slice(5); }
    const last = new Date(Date.UTC(y, m2, 0)).getUTCDate();
    return [`${y}-${String(m1).padStart(2, "0")}-01`, `${y}-${String(m2).padStart(2, "0")}-${last}`];
  }
  function fmtPeriod(p) {
    if (/Q\d$/.test(p)) return `T${p.slice(-1)} ${p.slice(0, 4)}`;
    if (/^\d{4}-\d{2}$/.test(p)) return `${MONTHS[+p.slice(5) - 1]} ${p.slice(0, 4)}`;
    return p;
  }
  // last observation whose period had finished on `date`
  const valueAt = (series, date) => [...series].reverse().find(([p]) => periodBounds(p)[1] <= date);
  // latest observation already in force on `date` (skips e.g. next year's minimum wage)
  const latestBy = (series, date) => [...series].reverse().find(([p]) => periodBounds(p)[0] <= date);
  function fmtNum(v, ind) {
    return v.toLocaleString("es-ES", { minimumFractionDigits: ind.decimals, maximumFractionDigits: ind.decimals });
  }
  function fmtDelta(d, ind) {
    const unit = ind.unit === "%" || ind.unit === "% PIB" ? " p.p." : ind.unit === "€/mes" ? " €" : ` ${ind.unit}`;
    const arrow = d > 0 ? "▲" : d < 0 ? "▼" : "=";
    return `${arrow} ${d > 0 ? "+" : ""}${fmtNum(d, ind)}${unit}`;
  }

  function renderEconomy() {
    const sec = $("#economy"), g = gov(state.gov);
    if (!g || !DATA.indicators) { sec.hidden = true; return; }
    sec.hidden = false;
    const today = new Date().toISOString().slice(0, 10);
    const startDate = g.projected ? null : g.start;
    const endDate = g.end || today;
    $("#eco-title").textContent = g.projected ? "La economía: el punto de partida" : g.end ? "La economía: al llegar y al irse" : "La economía: al llegar y ahora";
    $("#eco-sub").textContent = g.projected
      ? "Últimos datos oficiales. Servirán de referencia para medir al próximo Gobierno."
      : `Último dato disponible antes de que el Gobierno ${g.name} tomara posesión (${fmtDate(g.start)}) frente al ${g.end ? `último antes de su salida (${fmtDate(g.end)})` : "último publicado"}.`;
    $("#eco-grid").innerHTML = Object.entries(DATA.indicators).map(([k, ind]) => {
      const s = ind.series || [];
      const pick = ind.in_force ? latestBy : valueAt;  // a minimum wage is "in force", not "finished"
      const now = g.end ? pick(s, endDate) : latestBy(s, today);
      const then = startDate ? pick(s, startDate) : null;
      if (!now) return "";
      const unit = ind.unit === "M" ? " M" : ` ${ind.unit}`;
      const fromHtml = startDate
        ? (then ? `<div class="from">Al llegar: ${fmtNum(then[1], ind)}${esc(unit)} <span class="p">(${fmtPeriod(then[0])})</span></div>
                   <div class="d">${fmtDelta(now[1] - then[1], ind)}</div>`
                : `<div class="from">Al llegar: sin dato</div>`)
        : "";
      return `<div class="eco card">
        <div class="k">${esc(ind.label)}</div>
        <div class="v">${fmtNum(now[1], ind)}<small>${esc(ind.unit)}</small></div>
        <div class="p">${g.end ? "Al irse · " : ""}${fmtPeriod(now[0])} · ${esc(ind.note)}</div>
        ${fromHtml}
        <div class="src"><a href="${esc(ind.url)}" target="_blank" rel="noopener">${esc(ind.source)}</a></div>
      </div>`;
    }).join("");
  }

  function renderAll() {
    renderGovs(); renderSummary(); renderEconomy(); renderByArea(); renderOverTime(); renderList();
  }

  // ---- boot -------------------------------------------------------------------
  function initFilters() {
    const areaSel = $("#f-area");
    Object.entries(DATA.areas).forEach(([k, v]) => areaSel.insertAdjacentHTML("beforeend", `<option value="${k}">${esc(v)}</option>`));
    STATUS_ORDER.forEach((s) => $("#f-status").insertAdjacentHTML("beforeend", `<option value="${s}">${esc(DATA.statuses[s])}</option>`));
    areaSel.addEventListener("change", (e) => { state.area = e.target.value; state.shown = PAGE; renderList(); });
    $("#f-status").addEventListener("change", (e) => { state.status = e.target.value; state.shown = PAGE; renderList(); });
    $("#f-q").addEventListener("input", (e) => { state.q = e.target.value; state.shown = PAGE; renderList(); });
    $("#more").addEventListener("click", () => { state.shown += PAGE; renderList(); });
  }

  fetch("data/data.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then((d) => {
      DATA = d;
      const current = d.governments.find((g) => !g.end && !g.projected);
      state.gov = current ? current.id : null;
      const when = new Date(d.generated_at);
      $("#updated").textContent = `Actualizado: ${when.toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short" })}`;
      const c = d.coverage;
      $("#coverage").textContent = `Datos actuales: ${c.statements} comunicados oficiales leídos desde ${fmtDate(c.statements_from)}; BOE revisado del ${fmtDate(c.boe_from)} al ${fmtDate(c.boe_to)}.`;
      initFilters(); renderAll();
    })
    .catch(() => { $("#summary").innerHTML = `<div class="card empty">No se han podido cargar los datos. Inténtalo de nuevo en unos minutos.</div>`; });
})();
