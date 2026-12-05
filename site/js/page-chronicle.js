/* Crónica y Contexto — Structured editorial dispatches + live auto-detected La Moncloa wire */
(() => {
  "use strict";
  const D = window.DVH;

  function renderDispatches(chronicle, data) {
    const byId = Object.fromEntries(data.promises.map((p) => [p.id, p]));
    D.$("#dispatches").innerHTML = chronicle.dispatches.map((d, idx) => {
      const linkedPills = (d.related_promise_ids || []).map((id) => {
        const p = byId[id];
        if (!p) return "";
        return `<a class="pill" href="${D.pageUrl("promesas", { gov: p.government, p: p.id })}">${D.ICON[p.status]} ${D.esc(D.cleanTitle(p).slice(0, 48))}${p.title.length > 48 ? "…" : ""}</a>`;
      }).join("");
      const sourcePills = (d.sources || []).map((s) =>
        `<a class="pill" href="${D.esc(s.url)}" target="_blank" rel="noopener">${D.esc(s.label)} · ${D.fmtDate(s.date)}</a>`
      ).join("");

      return `<article class="dispatch" id="${D.esc(d.id)}">
        <div class="row" style="display:flex;gap:8px 12px;align-items:center;flex-wrap:wrap;margin-bottom:4px">
          ${D.chip(d.status, data.statuses)}
          <span class="kicker" style="margin:0">${D.esc(d.kicker)}</span>
        </div>
        <h2>${D.esc(d.title)}</h2>
        <div class="dispatch-meta">${D.fmtDate(d.date)} · ${D.esc(d.place)} · ${D.esc(d.who)}</div>
        <p class="${idx === 0 ? "dropcap" : ""}" style="margin:0 0 10px">${D.esc(d.summary)}</p>
        <div class="pull-quote"><strong>Lo prometido:</strong> ${D.esc(d.what_promised)}</div>
        <div class="dispatch-cols">
          <div class="dispatch-box">
            <h4>Cómo llegamos aquí</h4>
            <ul>${d.how_we_got_here.map((item) => `<li>${D.esc(item)}</li>`).join("")}</ul>
          </div>
          <div class="dispatch-box">
            <h4>Qué implica ahora</h4>
            <ul>${d.what_it_means.map((item) => `<li>${D.esc(item)}</li>`).join("")}</ul>
          </div>
        </div>
        ${linkedPills ? `<div class="pill-row" style="margin-top:12px"><span class="label" style="margin:0;align-self:center">Promesas enlazadas:</span>${linkedPills}</div>` : ""}
        <div class="pill-row" style="margin-top:8px">${sourcePills}</div>
      </article>`;
    }).join("");
  }

  function renderRadar(data) {
    const items = data.promises.filter((p) => p.origin === "auto")
      .sort((a, b) => (b.made_on > a.made_on ? 1 : -1))
      .slice(0, 8);
    D.$("#auto-radar").innerHTML = items.length ? items.map((p) => `<li>
      <time datetime="${p.made_on}">${D.fmtDate(p.made_on)} · ${D.esc(p.made_at)}</time>
      <span class="st-${p.status}" aria-hidden="true">${D.ICON[p.status]}</span>
      <a href="${D.pageUrl("promesas", { gov: p.government, p: p.id })}">${D.esc(D.cleanTitle(p))}</a>
    </li>`).join("") : `<li class="empty">Sin detecciones automáticas recientes.</li>`;
  }

  D.initChrome("cronica", "Crónica y contexto de las últimas promesas");
  Promise.all([D.loadData(), D.loadChronicle()]).then(([d, ch]) => {
    D.setUpdated(d);
    renderDispatches(ch, d);
    renderRadar(d);
  }).catch((err) => console.error(err));
})();
