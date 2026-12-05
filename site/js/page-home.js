/* Portada — Front page controller */
(() => {
  "use strict";
  const D = window.DVH;
  const C = window.DVHCharts;
  const KEY_ECON = ["pib", "paro", "ipc", "smi", "vivienda"];

  let DATA, HISTORY, CHRONICLE, currentGov = null;

  const govPromises = () => DATA.promises.filter((p) => !currentGov || p.government === currentGov);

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

  function renderHero() {
    const list = govPromises(), c = D.counts(list), total = list.length, g = D.govById(DATA, currentGov);
    const kicker = D.$("#kicker"), h1 = D.$("#headline"), deck = D.$("#deck");
    if (!total) {
      kicker.textContent = g ? g.name : "";
      h1.textContent = "Sin promesas registradas";
      deck.textContent = "Selecciona otro Gobierno o visita el archivo completo.";
      D.$("#waffle").hidden = true;
      D.$("#hero-donut").innerHTML = "";
      return;
    }

    if (g && g.projected) {
      const byWho = {}; list.forEach((p) => { byWho[p.who] = (byWho[p.who] || 0) + 1; });
      kicker.textContent = `${g.name} · Gobierno en formación`;
      h1.textContent = `${g.name}: ${total} promesas a la espera de gobernar`;
      deck.innerHTML = `${D.esc(g.note || "")} ${Object.entries(byWho).map(([w, n]) => `${D.esc(w)}: ${n}`).join(" · ")}.`;
    } else {
      const who = g ? g.name : "Los Gobiernos (2000–2026)";
      const span = g ? `${g.start.slice(0, 4)}–${g.end ? g.end.slice(0, 4) : "hoy"}` : "serie histórica";
      kicker.textContent = g ? `Balance · ${g.president} (${span})${g.end ? "" : " · en funciones"}` : "Balance global de legislaturas";
      const evaluable = total - c.pending;
      h1.textContent = `${who} ${g ? "ha" : "han"} cumplido ${c.achieved} de ${evaluable} promesas${c.pending ? " evaluables" : ""}`;
      const parts = [];
      if (c.partial) parts.push(`${c.partial} ${c.partial === 1 ? "se cumplió" : "se cumplieron"} en parte`);
      if (c.in_progress) parts.push(`${c.in_progress} ${c.in_progress === 1 ? "sigue" : "siguen"} en curso`);
      if (c.not_achieved) parts.push(`${c.not_achieved} no ${c.not_achieved === 1 ? "se cumplió" : "se cumplieron"}`);
      if (c.pending) parts.push(`${c.pending} ${c.pending === 1 ? "espera" : "esperan"} investidura`);
      const auto = list.filter((p) => p.auto).length;
      deck.textContent = (parts.length ? `Además, ${D.joinEs(parts)}. ` : "") +
        `Cada ficha enlaza a su prueba oficial${auto ? ` (${auto} de ${total} pendientes de revisión editorial)` : ""}.`;
    }

    C.renderWaffle(D.$("#waffle"), list, DATA, g, null);

    // Compact Donut KPI in left column to balance hero height
    const segs = D.STATUS_ORDER.map((s) => ({
      label: DATA.statuses[s],
      short: DATA.statuses[s],
      value: c[s],
      fill: D.fill(s),
      color: `var(--c-${s})`,
      stroke: s === "pending" ? "var(--c-pending)" : "var(--paper)"
    }));
    const evalN = total - c.pending;
    C.renderDonut(D.$("#hero-donut"), segs, {
      compact: true,
      centerValue: evalN ? `${D.pct(c.achieved, evalN)}%` : total,
      centerLabel: evalN ? "cumplidas" : "pendientes",
      title: "Proporción por estado",
      caption: g && g.projected ? "Programas electorales listos para auditar." : `${c.achieved + c.partial} con cumplimiento total o parcial sobre ${evalN} evaluables.`
    });

    // Latest chronicle dispatch teaser
    const box = D.$("#hero-dispatch");
    const leadDispatch = CHRONICLE?.dispatches?.[0];
    if (leadDispatch) {
      box.hidden = false;
      box.innerHTML = `<p class="label">${D.esc(leadDispatch.kicker)}</p>
        <h3>${D.esc(leadDispatch.title)}</h3>
        <p>${D.esc(leadDispatch.summary)}</p>
        <a class="section-link" href="cronica.html#${D.esc(leadDispatch.id)}">Leer análisis completo →</a>`;
    }
  }

  function renderEconomyRail() {
    const w = D.econWindow(DATA, currentGov), g = w.g;
    D.$("#eco-title").textContent = !w.start ? "Los últimos datos" : g.end ? "Al llegar y al irse" : "Al llegar y ahora";
    D.$("#eco-sub").textContent = !w.start
      ? (g && g.projected ? "Punto de partida que heredará el próximo Gobierno." : "Últimos datos oficiales publicados.")
      : `Antes de ${g.name} (${D.fmtDate(g.start)}) frente al ${g.end ? `cierre (${D.fmtDate(g.end)})` : "último dato"}.`;
    C.renderDumbbells(D.$("#eco-grid"), DATA.indicators, w, KEY_ECON);
    D.$("#eco-more-link").href = D.pageUrl("economia", { gov: currentGov });
  }

  function renderFeatured() {
    const list = govPromises(), box = D.$("#featured");
    const picks = pickFeatured(list);
    D.$("#all-promises-link").href = D.pageUrl("promesas", { gov: currentGov });
    if (!picks.length) { box.innerHTML = `<p class="empty">Sin promesas destacadas para este Gobierno.</p>`; return; }
    box.innerHTML = picks.map((p) => {
      const quote = (p.quote || D.cleanTitle(p)).replace(/^[«"“]|[»"”]$/g, "");
      const ev = (p.evidence || []).slice(0, 2);
      const url = D.pageUrl("promesas", { gov: p.government, p: p.id });
      return `<article class="fcard">
        <div class="fcard-head">
          ${D.stamp(p.status, DATA.statuses)}
          <div>
            <p class="label">${p.areas.map((a) => D.esc(DATA.areas[a] || a)).join(" · ")}</p>
            <h3><a href="${url}">${D.esc(D.cleanTitle(p))}</a></h3>
          </div>
        </div>
        <p class="said">«${D.esc(quote.slice(0, 190))}${quote.length > 190 ? "…" : ""}»
          <span class="pill-row"><a class="pill" href="${D.esc(p.source.url)}" target="_blank" rel="noopener">${D.esc(p.who || "Fuente")} · ${D.fmtDate(p.made_on)}</a></span>
        </p>
        <p class="done">${D.esc(p.status === "pending" ? "Aún no gobierna: se evaluará al tomar posesión." : p.status_reason || "")}
          ${ev.length ? `<span class="pill-row">${ev.map(D.sourcePill).join("")}</span>` : ""}
        </p>
      </article>`;
    }).join("");
  }

  function renderWire() {
    const items = [...govPromises()]
      .sort((a, b) => (b.made_on > a.made_on ? 1 : b.made_on < a.made_on ? -1 : 0))
      .slice(0, 5);
    D.$("#wire").innerHTML = items.length ? items.map((p) => {
      const title = D.cleanTitle(p);
      return `<li><time datetime="${p.made_on}">${D.fmtDate(p.made_on)}${p.made_at ? " · " + D.esc(p.made_at) : ""}</time>
        <span class="st-${p.status}" aria-hidden="true">${D.ICON[p.status]}</span>
        <a href="${D.pageUrl("promesas", { gov: p.government, p: p.id })}">${D.esc(title.slice(0, 110))}${title.length > 110 ? "…" : ""}</a></li>`;
    }).join("") : `<li class="empty">Sin promesas todavía.</li>`;
  }

  function renderTopics() {
    const list = govPromises();
    D.$("#topics").innerHTML = D.DISPLAY_AREAS.map((a) => {
      const l = list.filter((p) => p.areas.includes(a)), c = D.counts(l), n = l.length;
      const mini = n ? D.STATUS_ORDER.filter((s) => c[s]).map((s) => `<span style="flex:${c[s]};background:var(--c-${s})"></span>`).join("") : "";
      const href = n ? D.pageUrl("promesas", { gov: currentGov, area: a }) : "#";
      return `<a class="topic" href="${href}" ${n ? "" : 'aria-disabled="true" tabindex="-1"'} aria-label="${D.esc(DATA.areas[a])}: ${D.plural(n, "promesa", "promesas")}, ${D.plural(c.achieved, "cumplida", "cumplidas")}">
        ${D.topicArt(a)}
        <span class="name">${D.esc(DATA.areas[a])}</span>
        <span class="n">${n ? `<span>${D.plural(n, "promesa", "promesas")}</span><span>${D.plural(c.achieved, "cumplida", "cumplidas")}</span>` : "<span>Sin promesas</span>"}</span>
        <span class="mini" aria-hidden="true">${mini}</span>
      </a>`;
    }).join("");
  }

  function renderDirectory() {
    const latestElec = HISTORY?.elections?.[HISTORY.elections.length - 1];
    const latestCpi = HISTORY?.cpi?.series?.[HISTORY.cpi.series.length - 1];
    const casesCount = HISTORY?.judicial_cases?.length || 11;
    D.$("#edition-directory").innerHTML = `
      <div class="ed-card">
        <p class="label">Hemeroteca económica</p>
        <div class="kpi-num">2000–2026</div>
        <h3>Economía en serie larga</h3>
        <p>Compara paro, PIB, inflación, deuda, vivienda y SMI desde Aznar II hasta hoy con bandas de legislatura.</p>
        <a class="section-link" href="${D.pageUrl("economia", { gov: currentGov })}">Abrir Economía →</a>
      </div>
      <div class="ed-card">
        <p class="label">10 elecciones generales</p>
        <div class="kpi-num">${latestElec ? `${latestElec.turnout.toFixed(1).replace(".", ",")}%` : "350"}</div>
        <h3>Partidos y Hemiciclo</h3>
        <p>Reparto interactivo de los 350 escaños del Congreso desde 2000 hasta el 29-N y balance por partido.</p>
        <a class="section-link" href="partidos.html">Abrir Partidos →</a>
      </div>
      <div class="ed-card">
        <p class="label">Tribunales y transparencia</p>
        <div class="kpi-num">${casesCount} causas</div>
        <h3>Justicia y corrupción</h3>
        <p>Macrocausas con sentencia firme o en instrucción, condenados a prisión e índice IPC (${latestCpi ? latestCpi.score + "/100" : "55/100"}).</p>
        <a class="section-link" href="justicia.html">Abrir Justicia →</a>
      </div>
      <div class="ed-card">
        <p class="label">Suplemento de análisis</p>
        <div class="kpi-num">${CHRONICLE?.dispatches?.length || 4} dosieres</div>
        <h3>Crónica y contexto</h3>
        <p>Qué se prometió esta semana, qué antecedentes llevaron hasta aquí y qué implicaciones tiene en el BOE.</p>
        <a class="section-link" href="cronica.html">Abrir Crónica →</a>
      </div>`;
  }

  function renderAll() {
    D.renderGovs(D.$("#govs"), DATA, currentGov, (id) => {
      currentGov = id;
      D.updateQuery({ gov: id });
      renderAll();
    });
    renderHero();
    renderEconomyRail();
    renderFeatured();
    renderWire();
    renderTopics();
  }

  D.initChrome("index");
  Promise.all([D.loadData(), D.loadHistory().catch(() => null), D.loadChronicle().catch(() => null)])
    .then(([d, h, ch]) => {
      DATA = d; HISTORY = h; CHRONICLE = ch;
      D.setUpdated(d);
      const qGov = D.getParam("gov");
      const current = d.governments.find((g) => !g.end && !g.projected);
      currentGov = qGov !== null ? (qGov || null) : (current ? current.id : null);
      const c = d.coverage;
      D.$("#coverage").textContent = `${c.statements} comunicados leídos desde ${D.fmtDate(c.statements_from)}; BOE del ${D.fmtDate(c.boe_from)} al ${D.fmtDate(c.boe_to)}.`;
      renderDirectory();
      renderAll();
    })
    .catch((err) => {
      console.error(err);
      D.$("#headline").textContent = "No se han podido cargar los datos";
    });
})();
