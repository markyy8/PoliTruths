/* Dicho vs. Hecho — broadsheet front end. No dependencies; reads data/data.json. */
(() => {
  "use strict";

  const CORE = ["achieved", "partial", "in_progress", "not_achieved"];
  const STATUS_ORDER = [...CORE, "pending"];
  const ICON = { achieved: "✓", partial: "◐", in_progress: "◷", not_achieved: "✕", pending: "○" };
  const STAMP_TEXT = { achieved: "CUMPLIDA", partial: "PARCIAL", in_progress: "EN CURSO", not_achieved: "NO CUMPLIDA", pending: "PENDIENTE" };
  const TOPIC_ART = ["social", "economia", "medioambiente", "infraestructuras", "instituciones", "exterior", "legislativo"];
  const PAGE = 20;
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (iso) => iso ? new Date(iso + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "";
  const fmtMonth = (ym) => new Date(ym + "-15T12:00:00").toLocaleDateString("es-ES", { month: "short", year: "2-digit" });
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const fill = (s) => `url(#pat-${s})`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const today = () => new Date().toISOString().slice(0, 10);

  let DATA, state = { gov: null, area: "", status: "", q: "", shown: PAGE };

  const chip = (s) => `<span class="chip st-${s}"><i aria-hidden="true">${ICON[s]}</i>${esc(DATA.statuses[s])}</span>`;
  const swatch = (s) => `<svg viewBox="0 0 14 14" aria-hidden="true"><rect x=".5" y=".5" width="13" height="13" fill="${fill(s)}" stroke="var(--${s === "pending" ? "c-pending" : "rule-strong"})" stroke-width="${s === "pending" ? 1 : 0}"/></svg>`;

  // ---- rubber stamp (SVG, inked through the shared #ink filter) -------------------------
  const STAMP_SYMBOL = {
    achieved: `<path d="M44 46l11 11 22-24" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    partial: `<circle cx="60" cy="44" r="14" stroke-width="5" fill="none"/><path d="M60 30a14 14 0 0 1 0 28z" fill="currentColor" stroke="none"/>`,
    in_progress: `<path d="M49 29h22M49 61h22M51 29c0 12 18 12 18 16s-18 4-18 16M69 29c0 12-18 12-18 16s18 4 18 16" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
    not_achieved: `<path d="M47 32l26 26M73 32L47 58" stroke-width="7" stroke-linecap="round"/>`,
    pending: `<circle cx="60" cy="45" r="14" stroke-width="5" fill="none"/><path d="M60 36v10l7 5" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  };
  function stamp(s) {
    const text = STAMP_TEXT[s], size = text.length > 9 ? 14 : 17;
    return `<svg class="stamp stamp-${s}" viewBox="0 0 120 120" role="img" aria-label="Sello: ${esc(DATA.statuses[s])}">
      <g filter="url(#ink)" stroke="currentColor" fill="none">
        <circle cx="60" cy="60" r="55" stroke-width="5"/><circle cx="60" cy="60" r="48" stroke-width="1.8"/>
        ${STAMP_SYMBOL[s]}
        <text x="60" y="91" text-anchor="middle" font-size="${size}" fill="currentColor" stroke="none">${text}</text>
      </g></svg>`;
  }

  // ---- tooltip ---------------------------------------------------------------------------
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
      el.addEventListener("focus", () => { const r = el.getBoundingClientRect(); showTip({ clientX: r.right, clientY: r.top }, el.dataset.tip); });
      el.addEventListener("blur", hideTip);
    });
  }

  // ---- data helpers ------------------------------------------------------------------------
  const govPromises = () => DATA.promises.filter((p) => !state.gov || p.government === state.gov);
  const gov = (id) => DATA.governments.find((g) => g.id === id) || null;
  const govName = (id) => (gov(id) || {}).name || id;
  const counts = (list) => Object.fromEntries(STATUS_ORDER.map((s) => [s, list.filter((p) => p.status === s).length]));
  const sortByStatus = (list) => [...list].sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));

  // Jump to one promise in the archive, clearing filters that would hide it.
  function openPromise(id) {
    state.area = ""; state.status = ""; state.q = "";
    $("#f-area").value = ""; $("#f-status").value = ""; $("#f-q").value = "";
    const i = filtered().findIndex((p) => p.id === id);
    if (i < 0) return;
    state.shown = Math.max(state.shown, i + 1);
    renderList();
    const el = document.getElementById("p-" + id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
  }
  function bindOpen(root) {
    root.querySelectorAll("[data-open]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); hideTip(); openPromise(a.dataset.open); }));
  }

  // ---- government selector ------------------------------------------------------------------
  function renderGovs() {
    const nav = $("#govs");
    const govs = [...DATA.governments].reverse()
      .filter((g) => g.projected || !g.end || DATA.promises.some((p) => p.government === g.id));
    const btn = (id, label, n) =>
      `<button type="button" data-gov="${id}" aria-pressed="${(id || null) === state.gov}">${esc(label)}<small>${n}</small></button>`;
    nav.innerHTML = govs
      .map((g) => btn(g.id, g.name + (g.projected ? " · en negociación" : g.end ? "" : " · en funciones"), DATA.promises.filter((p) => p.government === g.id).length))
      .join("") + btn("", "Todos", DATA.promises.length);
    nav.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      state.gov = b.dataset.gov || null; state.shown = PAGE; renderAll();
    }));
  }

  // ---- lead story: headline + waffle ------------------------------------------------------------
  function renderLead() {
    const list = govPromises(), c = counts(list), total = list.length, g = gov(state.gov);
    const kicker = $("#kicker"), h1 = $("#headline"), deck = $("#deck");
    if (!total) {
      kicker.textContent = g ? g.name : "";
      h1.textContent = "Todavía no hay promesas registradas";
      deck.textContent = "Cuando el sistema detecte promesas de este Gobierno, aparecerán aquí.";
      $("#waffle").hidden = true; return;
    }
    $("#waffle").hidden = false;
    if (g && g.projected) {
      const byWho = {}; list.forEach((p) => { byWho[p.who] = (byWho[p.who] || 0) + 1; });
      kicker.textContent = `${g.name} · Gobierno en formación`;
      h1.textContent = `${g.name}: ${total} promesas a la espera de gobernar`;
      deck.innerHTML = `${esc(g.note || "")} ${Object.entries(byWho).map(([w, n]) => `${esc(w)}: ${n}`).join(" · ")}. Cuando tome posesión, se evaluarán igual que las demás.`;
    } else {
      const who = g ? g.name : "Los Gobiernos de España";
      kicker.textContent = g ? `Balance de legislatura · ${g.president}${g.end ? "" : " · en funciones"}` : "Balance de todos los Gobiernos";
      const evaluable = total - c.pending;
      h1.textContent = `${who} ${g ? "ha" : "han"} cumplido ${c.achieved} de ${evaluable} promesas${c.pending ? " evaluables" : ""}`;
      const parts = [];
      if (c.partial) parts.push(`${plural(c.partial, "se cumplió", "se cumplieron")} solo en parte`.replace(/^(\d+) /, "$1 "));
      if (c.in_progress) parts.push(`${c.in_progress} ${c.in_progress === 1 ? "sigue" : "siguen"} en curso`);
      if (c.not_achieved) parts.push(`${c.not_achieved} no ${c.not_achieved === 1 ? "se cumplió" : "se cumplieron"}`);
      if (c.pending) parts.push(`${c.pending} ${c.pending === 1 ? "espera" : "esperan"} a que su Gobierno tome posesión`);
      const auto = list.filter((p) => p.auto).length;
      deck.textContent = (parts.length ? `De las demás, ${joinEs(parts)}. ` : "") +
        `Cada estado enlaza a su prueba${auto === total ? "; ninguno lo ha revisado aún una persona" : auto ? `; ${auto} de ${total} aún no los ha revisado una persona` : ""}.`;
    }
    // Waffle: one square per promise, in status order. Colour + pattern + tooltip.
    const sorted = sortByStatus(list), cols = total > 60 ? 20 : total > 30 ? 15 : 10;
    const w = $("#waffle .waffle");
    w.style.setProperty("--cols", cols);
    w.innerHTML = sorted.map((p) => `<a href="#p-${esc(p.id)}" data-open="${esc(p.id)}" data-tip="<b>${esc(DATA.statuses[p.status])}</b><br>${esc(p.title.slice(0, 140))}${p.title.length > 140 ? "…" : ""}" aria-label="${esc(DATA.statuses[p.status])}: ${esc(p.title.slice(0, 100))}">
      <svg viewBox="0 0 30 30"><rect x="1" y="1" width="28" height="28" fill="${fill(p.status)}" ${p.status === "pending" ? 'stroke="var(--c-pending)" stroke-width="1.5"' : ""}/></svg></a>`).join("");
    $("#waffle .legend").innerHTML = STATUS_ORDER.filter((s) => c[s]).map((s) => `<span>${swatch(s)}${esc(DATA.statuses[s])} <b>${c[s]}</b></span>`).join("");
    const evaluable = total - c.pending, share = pct(c.achieved, evaluable);
    $("#waffle-note").textContent = g && g.projected
      ? "Ninguna se puntúa hasta que el nuevo Gobierno tome posesión."
      : c.achieved ? `${share < 50 ? "Menos de la mitad" : "Más de la mitad"}: ${c.achieved} de ${evaluable} promesas evaluables se han cumplido del todo (${share} %). Pulsa un cuadro para ver la promesa.`
        : "Ninguna promesa registrada se ha cumplido del todo todavía. Pulsa un cuadro para ver la promesa.";
    bindTips(w); bindOpen(w);
  }
  function joinEs(parts) {
    return parts.length < 2 ? parts.join("") : parts.slice(0, -1).join(", ") + " y " + parts[parts.length - 1];
  }

  // ---- featured: "lo dicho y lo hecho" ---------------------------------------------------------
  function pickFeatured(list) {
    const curated = list.filter((p) => p.origin !== "auto" || (p.evidence || []).length);
    const pool = curated.length >= 3 ? curated : list;
    const out = [];
    for (const s of ["achieved", "partial", "not_achieved", "in_progress", "pending"]) {
      const cand = pool.filter((p) => p.status === s && !out.includes(p))
        .sort((a, b) => (b.evidence || []).length - (a.evidence || []).length || (b.made_on > a.made_on ? 1 : -1));
      if (cand[0]) out.push(cand[0]);
      if (out.length === 3) break;
    }
    for (const p of pool) { if (out.length >= 3) break; if (!out.includes(p)) out.push(p); }
    return out;
  }
  function sourcePill(e) {
    const u = e.url || "";
    const kind = /boe\.es/.test(u) ? "BOE" : /lamoncloa|gob\.es|congreso|senado/.test(u) ? "Declaración oficial" : "Medio citado";
    return `<a class="pill" href="${esc(u)}" target="_blank" rel="noopener" title="${esc(e.title || "")}">${kind} · ${fmtDate(e.date)}</a>`;
  }
  function renderFeatured() {
    const list = govPromises(), box = $("#featured");
    const picks = pickFeatured(list);
    if (!picks.length) { box.innerHTML = `<p class="empty">Sin promesas destacadas para este Gobierno.</p>`; return; }
    box.innerHTML = picks.map((p) => {
      const quote = (p.quote || p.title).replace(/^[«"“]|[»"”]$/g, "");
      const ev = (p.evidence || []).slice(0, 3);
      return `<article class="fcard">
        ${stamp(p.status)}
        <p class="label">${p.areas.map((a) => esc(DATA.areas[a] || a)).join(" · ")}</p>
        <h3><a href="#p-${esc(p.id)}" data-open="${esc(p.id)}">${esc(p.title)}</a></h3>
        <p class="said">«${esc(quote.slice(0, 220))}${quote.length > 220 ? "…" : ""}» <span class="pill-row"><a class="pill" href="${esc(p.source.url)}" target="_blank" rel="noopener">${esc(p.who || "Fuente")} · ${fmtDate(p.made_on)}</a></span></p>
        <p class="done">${esc(p.status === "pending" ? "Aún no gobierna: se evaluará cuando tome posesión." : p.status_reason || "")}
          ${ev.length ? `<span class="pill-row">${ev.map(sourcePill).join("")}</span>` : ""}</p>
      </article>`;
    }).join("");
    bindOpen(box);
  }

  function renderWire() {
    const items = [...govPromises()].sort((a, b) => (b.made_on > a.made_on ? 1 : b.made_on < a.made_on ? -1 : 0)).slice(0, 7);
    $("#wire").innerHTML = items.length ? items.map((p) => `<li><time datetime="${p.made_on}">${fmtDate(p.made_on)}${p.made_at ? " · " + esc(p.made_at) : ""}</time>
      <span class="st-${p.status}" aria-hidden="true">${ICON[p.status]}</span> <a href="#p-${esc(p.id)}" data-open="${esc(p.id)}">${esc(p.title.slice(0, 120))}${p.title.length > 120 ? "…" : ""}</a></li>`).join("")
      : `<li class="empty">Sin promesas todavía.</li>`;
    bindOpen($("#wire"));
  }

  // ---- topic strip ---------------------------------------------------------------------------------
  function renderTopics() {
    const list = govPromises();
    $("#topics").innerHTML = TOPIC_ART.map((a) => {
      const l = list.filter((p) => p.areas.includes(a)), c = counts(l), n = l.length;
      const mini = n ? STATUS_ORDER.filter((s) => c[s]).map((s) => `<span style="flex:${c[s]};background:var(--c-${s})"></span>`).join("") : "";
      return `<button type="button" class="topic" data-area="${a}" ${n ? "" : "disabled"} aria-label="${esc(DATA.areas[a])}: ${plural(n, "promesa", "promesas")}, ${c.achieved} cumplidas">
        <img class="art" src="assets/topic-${a}.webp" width="360" height="360" alt="" loading="lazy">
        <span class="name">${esc(DATA.areas[a])}</span>
        <span class="n">${n ? `${plural(n, "promesa", "promesas")} · ${c.achieved} cumplidas` : "Sin promesas"}</span>
        <span class="mini" aria-hidden="true">${mini}</span>
      </button>`;
    }).join("");
    $("#topics").querySelectorAll("[data-area]").forEach((b) => b.addEventListener("click", () => {
      state.area = b.dataset.area; state.status = ""; state.shown = PAGE;
      $("#f-area").value = state.area; $("#f-status").value = "";
      renderList(); $("#list-title").scrollIntoView({ behavior: "smooth", block: "start" });
    }));
  }

  // ---- chart: 100% stacked bars by area ---------------------------------------------------------------
  function renderByArea() {
    const fig = $("#by-area"), list = govPromises();
    const rows = Object.keys(DATA.areas)
      .map((a) => { const l = list.filter((p) => p.areas.includes(a)); return { a, label: DATA.areas[a], n: l.length, c: counts(l) }; })
      .filter((r) => r.n)
      .sort((x, y) => (y.c.achieved + y.c.partial / 2) / y.n - (x.c.achieved + x.c.partial / 2) / x.n || y.n - x.n);
    if (!rows.length) { fig.querySelector(".plot").innerHTML = `<p class="empty-chart">Sin datos</p>`; fig.querySelector(".table").innerHTML = ""; fig.querySelector(".annot").textContent = ""; return; }
    const W = 620, labelW = 196, rowH = 34, barH = 18, R = 44, H = rows.length * rowH + 22;
    const x = (v) => labelW + v * (W - labelW - R);
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Porcentaje de promesas de cada tema según su estado">`;
    [0, .25, .5, .75, 1].forEach((t) => {
      svg += `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 18}" stroke="var(--grid)"/><text x="${x(t)}" y="${H - 4}" text-anchor="middle">${t * 100} %</text>`;
    });
    rows.forEach((r, i) => {
      const y = i * rowH + 6;
      svg += `<text x="${labelW - 10}" y="${y + barH / 2 + 4}" text-anchor="end" class="ink">${esc(r.label)}</text>`;
      let acc = 0;
      STATUS_ORDER.filter((s) => r.c[s]).forEach((s) => {
        const x0 = x(acc / r.n), x1 = x((acc + r.c[s]) / r.n); acc += r.c[s];
        const t = `<b>${esc(r.label)}</b><br>${esc(DATA.statuses[s])}: ${r.c[s]} de ${r.n} (${pct(r.c[s], r.n)} %)`;
        svg += `<rect x="${x0}" y="${y}" width="${Math.max(x1 - x0 - 1, 1)}" height="${barH}" fill="${fill(s)}" ${s === "pending" ? 'stroke="var(--c-pending)"' : ""} tabindex="0" data-tip="${esc(t)}"/>`;
      });
      svg += `<text x="${W - R + 8}" y="${y + barH / 2 + 4}">${r.n}</text>`;
    });
    svg += `</svg>`;
    fig.querySelector(".plot").innerHTML = svg + `<div class="legend">${STATUS_ORDER.filter((s) => list.some((p) => p.status === s)).map((s) => `<span>${swatch(s)}${esc(DATA.statuses[s])}</span>`).join("")}<span>· número de promesas a la derecha</span></div>`;
    const best = rows.filter((r) => r.c.achieved).sort((a, b) => b.c.achieved / b.n - a.c.achieved / a.n)[0];
    fig.querySelector(".annot").textContent = best
      ? `${best.label} es el tema con mayor parte cumplida: ${best.c.achieved} de ${best.n} (${pct(best.c.achieved, best.n)} %).`
      : list.every((p) => p.status === "pending") ? "Promesas registradas, pendientes de que su Gobierno empiece." : "Ningún tema tiene aún promesas cumplidas del todo.";
    fig.querySelector(".table").innerHTML = `<table><thead><tr><th>Tema</th>${STATUS_ORDER.map((s) => `<th class="num">${DATA.statuses[s]}</th>`).join("")}<th class="num">Total</th></tr></thead><tbody>${
      rows.map((r) => `<tr><td>${esc(r.label)}</td>${STATUS_ORDER.map((s) => `<td class="num">${r.c[s]}</td>`).join("")}<td class="num">${r.n}</td></tr>`).join("")}</tbody></table>`;
    bindTips(fig);
  }

  // ---- chart: promised vs achieved over time --------------------------------------------------------
  function renderOverTime() {
    const fig = $("#over-time"), list = govPromises();
    if (!list.length) { fig.querySelector(".plot").innerHTML = `<p class="empty-chart">Sin datos</p>`; fig.querySelector(".table").innerHTML = ""; return; }
    const months = [];
    const first = list.reduce((m, p) => (p.made_on < m ? p.made_on : m), list[0].made_on).slice(0, 7);
    const last = today().slice(0, 7);
    for (let d = new Date(first + "-01T12:00:00"); d.toISOString().slice(0, 7) <= last; d.setMonth(d.getMonth() + 1)) months.push(d.toISOString().slice(0, 7));
    const made = months.map((m) => list.filter((p) => p.made_on.slice(0, 7) <= m).length);
    const done = months.map((m) => list.filter((p) => p.status === "achieved" && p.achieved_on && p.achieved_on.slice(0, 7) <= m).length);
    const W = 460, H = 250, L = 34, R = 74, T = 12, B = 26;
    const max = Math.max(1, ...made), n = months.length;
    const xs = (i) => L + (n === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1));
    const ys = (v) => T + (H - T - B) * (1 - v / max);
    const path = (arr) => arr.map((v, i) => `${i ? "L" : "M"}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join("");
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Promesas hechas y cumplidas, acumuladas por mes">`;
    niceTicks(max).forEach((t) => { svg += `<line x1="${L}" x2="${W - R}" y1="${ys(t)}" y2="${ys(t)}" stroke="var(--grid)"/><text x="${L - 6}" y="${ys(t) + 4}" text-anchor="end">${t}</text>`; });
    svg += `<line x1="${L}" x2="${W - R}" y1="${ys(0)}" y2="${ys(0)}" stroke="var(--ink)"/>`;
    const step = Math.max(1, Math.ceil(n / 5));
    months.forEach((m, i) => { if ((i % step === 0 && n - 1 - i >= step / 2) || i === n - 1) svg += `<text x="${xs(i)}" y="${H - 6}" text-anchor="middle">${fmtMonth(m)}</text>`; });
    svg += `<path d="${path(made)}" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-dasharray="5 3"/>`;
    svg += `<path d="${path(done)}" fill="none" stroke="var(--c-achieved)" stroke-width="2.4"/>`;
    // Direct labels at the line ends instead of a legend.
    const lm = made[n - 1], ld = done[n - 1], gap = Math.abs(ys(lm) - ys(ld)) < 14;
    svg += `<text x="${xs(n - 1) + 6}" y="${ys(lm) + 4 - (gap ? 6 : 0)}" class="ink">${lm} prometidas</text>`;
    svg += `<text x="${xs(n - 1) + 6}" y="${ys(ld) + 4 + (gap ? 8 : 0)}" style="fill:var(--t-achieved);font-weight:600">${ld} cumplidas</text>`;
    svg += `<line class="xh" y1="${T}" y2="${H - B}" stroke="var(--ink-muted)" visibility="hidden"/>`;
    svg += `<rect class="hit" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent"/></svg>`;
    fig.querySelector(".plot").innerHTML = svg;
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

  // ---- archive list -----------------------------------------------------------------------------------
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
      `<li>${fmtDate(e.date)} · <a href="${esc(e.url)}" rel="noopener" target="_blank">${esc(e.title)}</a>${e.strong ? "" : ' <span class="badge">posible relación</span>'}</li>`).join("")}</ul></details>` : "";
    const quote = p.quote && p.quote !== p.title ? `<blockquote>${esc(p.quote.slice(0, 400))}${p.quote.length > 400 ? "…" : ""}</blockquote>` : "";
    const mentions = (p.mentions || []).length > 1 ? ` · repetida ${p.mentions.length} veces` : "";
    const deadline = p.deadline && p.deadline !== "term" ? ` · plazo: ${p.deadline.slice(0, 4)}` : p.deadline === "term" ? " · plazo: esta legislatura" : "";
    const review = p.researched ? `<span class="badge" title="Estado basado en las fuentes enlazadas; pendiente de revisión editorial">Con fuentes · sin revisar</span>`
      : p.auto ? `<span class="badge" title="Estado asignado por el sistema, sin revisión humana">Estado automático</span>` : `<span class="badge ok">✓ Revisada</span>`;
    return `<li class="promise" id="p-${esc(p.id)}">
      <div class="row">${chip(p.status)}<span class="areas">${p.areas.map((a) => esc(DATA.areas[a] || a)).join(" · ")}</span>${review}</div>
      <h3>${esc(p.title)}</h3>
      <div class="meta">Dicho el ${fmtDate(p.made_on)}${p.made_at ? " · " + esc(p.made_at) : ""}${p.who ? " · " + esc(p.who) : ""}${deadline}${mentions}${!state.gov ? " · " + esc(govName(p.government)) : ""}</div>
      <p class="reason">${esc(p.status_reason || "")}</p>
      ${evHtml}
      <details><summary>Fuente original</summary>${quote}<a href="${esc(p.source.url)}" rel="noopener" target="_blank">${esc(p.source.name)}</a></details>
    </li>`;
  }

  function renderList() {
    const list = sortByStatus(filtered());
    $("#count").textContent = plural(list.length, "promesa", "promesas");
    $("#promises").innerHTML = list.length
      ? list.slice(0, state.shown).map(promiseCard).join("")
      : `<li class="empty">No hay promesas con estos filtros.</li>`;
    $("#more").hidden = list.length <= state.shown;
  }

  // ---- economy ------------------------------------------------------------------------------------------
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
  // Period as a decimal year, at the middle of the period.
  function periodYear(p) {
    const y = +p.slice(0, 4);
    if (/Q\d$/.test(p)) return y + (+p.slice(-1) - 0.5) / 4;
    if (/^\d{4}-\d{2}$/.test(p)) return y + (+p.slice(5) - 0.5) / 12;
    return y + 0.5;
  }
  const dateYear = (iso) => { const d = new Date(iso + "T12:00:00Z"); return d.getUTCFullYear() + (d.getUTCMonth() + d.getUTCDate() / 31) / 12; };
  const valueAt = (series, date) => [...series].reverse().find(([p]) => periodBounds(p)[1] <= date);
  const latestBy = (series, date) => [...series].reverse().find(([p]) => periodBounds(p)[0] <= date);
  const fmtNum = (v, ind) => v.toLocaleString("es-ES", { minimumFractionDigits: ind.decimals, maximumFractionDigits: ind.decimals });
  function fmtDelta(d, ind) {
    const unit = ind.unit === "%" || ind.unit === "% PIB" ? " p.p." : ind.unit === "€/mes" ? " €" : ` ${ind.unit}`;
    const arrow = d > 0 ? "▲" : d < 0 ? "▼" : "=";
    return `${arrow} ${d > 0 ? "+" : d < 0 ? "−" : ""}${fmtNum(Math.abs(d), ind)}${unit}`;
  }
  const unitLabel = (ind) => (ind.unit === "M" ? "M" : ind.unit);

  // Window of the selected government: [start, end-or-today]; null start for projected / all.
  function econWindow() {
    const g = gov(state.gov), t = today();
    if (!g || g.projected) return { g, start: null, end: t, live: true };
    return { g, start: g.start, end: g.end || t, live: !g.end };
  }
  function econPoints(ind, w) {
    const s = ind.series || [];
    const pick = ind.in_force ? latestBy : valueAt;
    const now = w.live ? latestBy(s, w.end) : pick(s, w.end);
    const then = w.start ? pick(s, w.start) : null;
    return { now, then };
  }

  function renderEconomy() {
    const sec = $("#economy");
    if (!DATA.indicators) { sec.hidden = true; return; }
    sec.hidden = false;
    const w = econWindow(), g = w.g;
    $("#eco-title").textContent = !w.start ? "Los últimos datos" : g.end ? "Al llegar y al irse" : "Al llegar y ahora";
    $("#eco-sub").textContent = !w.start
      ? (g && g.projected ? "El punto de partida que heredará el próximo Gobierno." : "Últimos datos oficiales publicados.")
      : `Último dato antes de que ${g.name} tomara posesión (${fmtDate(g.start)}) frente al ${g.end ? `último antes de su salida (${fmtDate(g.end)})` : "último publicado"}.`;
    $("#eco-grid").innerHTML = Object.entries(DATA.indicators).map(([k, ind]) => {
      const { now, then } = econPoints(ind, w);
      if (!now) return "";
      const s = ind.series || [];
      // Scale: min..max of the series during the term (or the last 3 years when there is no term).
      const from = w.start || `${+w.end.slice(0, 4) - 3}${w.end.slice(4)}`;
      const inTerm = s.filter(([p]) => periodBounds(p)[1] >= from && periodBounds(p)[0] <= w.end).map(([, v]) => v);
      const vals = [...inTerm, now[1], ...(then ? [then[1]] : [])];
      let lo = Math.min(...vals), hi = Math.max(...vals);
      if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
      const X = (v) => (((v - lo) / (hi - lo)) * 100).toFixed(2) + "%";
      let svg = `<svg aria-hidden="true">
        <line x1="${X(Math.min(...vals))}" x2="${X(Math.max(...vals))}" y1="9" y2="9" stroke="var(--rule-hairline)" stroke-width="5"/>`;
      if (then) svg += `<line x1="${X(then[1])}" x2="${X(now[1])}" y1="9" y2="9" stroke="var(--ink)" stroke-width="1.6"/>
        <circle cx="${X(then[1])}" cy="9" r="5" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.6"/>`;
      svg += `<circle cx="${X(now[1])}" cy="9" r="5.5" fill="var(--ink)"/></svg>`;
      const label = `${ind.label}: ${then ? `al llegar ${fmtNum(then[1], ind)}, ` : ""}ahora ${fmtNum(now[1], ind)} ${unitLabel(ind)}`;
      return `<div class="dumb" role="group" aria-label="${esc(label)}">
        <div class="top"><span class="dk">${esc(ind.label)}</span><span class="v">${fmtNum(now[1], ind)}<small>${esc(unitLabel(ind))}</small></span></div>
        ${svg}
        <div class="dp"><span>${then ? `${fmtNum(then[1], ind)} (${fmtPeriod(then[0])}) → ${fmtPeriod(now[0])}` : `${fmtPeriod(now[0])} · ${esc(ind.note)}`}</span>
          ${then ? `<span class="delta">${fmtDelta(now[1] - then[1], ind)}</span>` : `<a href="${esc(ind.url)}" target="_blank" rel="noopener">${esc(ind.source)}</a>`}</div>
      </div>`;
    }).join("");
  }

  // ---- small multiples: each indicator over time, own scale --------------------------------------------
  function renderMultiples() {
    const sec = $("#multiples");
    if (!DATA.indicators) { sec.hidden = true; return; }
    sec.hidden = false;
    const w = econWindow(), g = w.g;
    const endY = dateYear(w.end);
    const fromY = w.start ? Math.min(dateYear(w.start) - 2, endY - 4) : endY - 8;
    $("#mult-sub").textContent = w.start
      ? `Desde dos años antes de que ${g.name} tomara posesión. La franja sombreada es su mandato; ○ al llegar, ● último dato. Cada panel tiene su propia escala.`
      : "Los últimos ocho años. ● último dato. Cada panel tiene su propia escala.";
    const W = 300, H = 110, L = 4, R = 40, T = 8, B = 18;
    sec.querySelector(".mult-grid").innerHTML = Object.entries(DATA.indicators).map(([k, ind]) => {
      const pts = (ind.series || []).map(([p, v]) => [periodYear(p), v, p]).filter(([y, , p]) => y >= fromY && periodBounds(p)[0] <= w.end);
      if (pts.length < 2) return "";
      const { now, then } = econPoints(ind, w);
      let lo = Math.min(...pts.map((d) => d[1])), hi = Math.max(...pts.map((d) => d[1]));
      if (lo > 0 && lo / (hi || 1) < 0.35) lo = 0;
      if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
      const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
      const x0 = pts[0][0], x1 = Math.max(endY, pts[pts.length - 1][0]);
      const X = (y) => L + ((y - x0) / (x1 - x0 || 1)) * (W - L - R);
      const Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
      let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(ind.label)}: evolución desde ${fmtPeriod(pts[0][2])} hasta ${fmtPeriod(pts[pts.length - 1][2])}">`;
      if (w.start) svg += `<rect x="${X(Math.max(dateYear(w.start), x0))}" y="${T}" width="${X(endY) - X(Math.max(dateYear(w.start), x0))}" height="${H - T - B}" fill="var(--ink)" opacity="0.07"/>`;
      if (lo < 0 && hi > 0) svg += `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--ink-muted)" stroke-dasharray="2 2"/><text x="${L + 2}" y="${Y(0) - 3}">0</text>`;
      const hiV = Math.max(...pts.map((d) => d[1])), loV = Math.min(...pts.map((d) => d[1]));
      svg += `<text x="${W - R + 4}" y="${Y(hiV) + 4}">${fmtNum(hiV, ind)}</text><text x="${W - R + 4}" y="${Y(loV) + 4}">${fmtNum(loV, ind)}</text>`;
      svg += `<text x="${L}" y="${H - 4}">${Math.floor(x0)}</text><text x="${W - R}" y="${H - 4}" text-anchor="end">${Math.floor(x1)}</text>`;
      const d = pts.map(([y, v], i) => `${i ? "L" : "M"}${X(y).toFixed(1)},${Y(v).toFixed(1)}`).join("");
      svg += `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="1.6" stroke-linejoin="round"/>`;
      if (then && periodYear(then[0]) >= x0) svg += `<circle cx="${X(periodYear(then[0]))}" cy="${Y(then[1])}" r="3.6" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.6"/>`;
      if (now) svg += `<circle cx="${X(Math.min(periodYear(now[0]), x1))}" cy="${Y(now[1])}" r="4" fill="var(--ink)"/>`;
      svg += `</svg>`;
      return `<div class="panel">
        <h3>${esc(ind.label)} <span>${now ? `${fmtNum(now[1], ind)} ${esc(unitLabel(ind))}` : ""}</span></h3>
        <p>${esc(ind.note)} · <a href="${esc(ind.url)}" target="_blank" rel="noopener">${esc(ind.source)}</a></p>
        ${svg}
      </div>`;
    }).join("");
  }

  function renderAll() {
    renderGovs(); renderLead(); renderEconomy(); renderFeatured(); renderWire(); renderTopics();
    renderByArea(); renderOverTime(); renderMultiples(); renderList();
  }

  // ---- edition (day / night) --------------------------------------------------------------------------
  function initEdition() {
    const b = $("#edition");
    const label = () => { b.textContent = document.documentElement.dataset.theme === "night" ? "☀ Edición de día" : "☾ Edición de noche"; };
    label();
    b.addEventListener("click", () => {
      const t = document.documentElement.dataset.theme === "night" ? "day" : "night";
      document.documentElement.dataset.theme = t;
      try { localStorage.setItem("edition", t); } catch (e) { /* private mode */ }
      document.querySelector('meta[name="theme-color"]').content = t === "night" ? "#161513" : "#F4F0E6";
      label();
    });
  }

  // ---- boot -------------------------------------------------------------------------------------------------
  function initFilters() {
    const areaSel = $("#f-area");
    Object.entries(DATA.areas).forEach(([k, v]) => areaSel.insertAdjacentHTML("beforeend", `<option value="${k}">${esc(v)}</option>`));
    STATUS_ORDER.forEach((s) => $("#f-status").insertAdjacentHTML("beforeend", `<option value="${s}">${esc(DATA.statuses[s])}</option>`));
    areaSel.addEventListener("change", (e) => { state.area = e.target.value; state.shown = PAGE; renderList(); });
    $("#f-status").addEventListener("change", (e) => { state.status = e.target.value; state.shown = PAGE; renderList(); });
    $("#f-q").addEventListener("input", (e) => { state.q = e.target.value; state.shown = PAGE; renderList(); });
    $("#more").addEventListener("click", () => { state.shown += PAGE; renderList(); });
  }

  initEdition();
  $("#today").textContent = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  fetch("data/data.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then((d) => {
      DATA = d;
      const current = d.governments.find((g) => !g.end && !g.projected);
      state.gov = current ? current.id : null;
      $("#updated").textContent = `Datos actualizados: ${new Date(d.generated_at).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short" })}`;
      const c = d.coverage;
      $("#coverage").textContent = `Datos actuales: ${c.statements} comunicados oficiales leídos desde ${fmtDate(c.statements_from)}; BOE revisado del ${fmtDate(c.boe_from)} al ${fmtDate(c.boe_to)}.`;
      initFilters(); renderAll();
    })
    .catch((err) => {
      console.error(err);
      $("#headline").textContent = "No se han podido cargar los datos";
      $("#deck").textContent = "Inténtalo de nuevo en unos minutos.";
    });
})();
