/* Dicho vs. Hecho — Hand-crafted SVG visualization library (zero dependencies). */
window.DVHCharts = (() => {
  "use strict";
  const D = window.DVH;

  function niceTicks(max, count = 4) {
    const raw = max / count, mag = 10 ** Math.floor(Math.log10(raw || 1));
    const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) || mag;
    const out = [];
    for (let v = 0; v <= max + 1e-9; v += Math.max(1, step)) out.push(Math.round(v * 100) / 100);
    return out;
  }

  // ---- 1. Waffle Thermometer ----------------------------------------------------
  function renderWaffle(figEl, list, data, govObj, onClickPromise) {
    if (!figEl) return;
    const c = D.counts(list), total = list.length;
    if (!total) { figEl.hidden = true; return; }
    figEl.hidden = false;
    const sorted = D.sortByStatus(list);
    const cols = total > 65 ? 20 : total > 35 ? 14 : 10;
    const colsMob = total > 45 ? 10 : 8;
    const w = figEl.querySelector(".waffle");
    w.style.setProperty("--cols", cols);
    w.style.setProperty("--cols-mob", colsMob);
    w.innerHTML = sorted.map((p) => {
      const title = D.cleanTitle(p);
      const href = onClickPromise ? `#p-${D.esc(p.id)}` : D.pageUrl("promesas", { gov: p.government, p: p.id });
      return `<a href="${href}" data-open="${D.esc(p.id)}" data-tip="<b>${D.esc(data.statuses[p.status])}</b><br>${D.esc(title.slice(0, 140))}${title.length > 140 ? "…" : ""}" aria-label="${D.esc(data.statuses[p.status])}: ${D.esc(title.slice(0, 100))}">
        <svg viewBox="0 0 30 30"><rect x="1" y="1" width="28" height="28" fill="${D.fill(p.status)}" ${p.status === "pending" ? 'stroke="var(--c-pending)" stroke-width="1.5"' : ""}/></svg></a>`;
    }).join("");

    figEl.querySelector(".legend").innerHTML = D.STATUS_ORDER.filter((s) => c[s])
      .map((s) => `<span>${D.swatch(s)}${D.esc(data.statuses[s])} <b>${c[s]}</b></span>`).join("");

    const evaluable = total - c.pending, share = D.pct(c.achieved, evaluable);
    const noteEl = figEl.querySelector(".annot");
    if (noteEl) {
      noteEl.textContent = govObj && govObj.projected
        ? "Ninguna se puntúa hasta que el nuevo Gobierno tome posesión."
        : c.achieved
          ? `${share < 50 ? "Menos de la mitad" : "Más de la mitad"}: ${c.achieved} de ${evaluable} promesas evaluables cumplidas (${share} %). Pulsa un cuadro para ver la ficha.`
          : "Ninguna promesa registrada cumplida todavía. Pulsa un cuadro para abrir su ficha.";
    }
    D.bindTips(w);
    if (onClickPromise) {
      w.querySelectorAll("[data-open]").forEach((a) => a.addEventListener("click", (e) => {
        e.preventDefault(); D.hideTip(); onClickPromise(a.dataset.open);
      }));
    }
  }

  // ---- 2. SVG Donut / Pie Chart -------------------------------------------------
  function renderDonut(container, segments, opts = {}) {
    if (!container) return;
    const total = segments.reduce((s, d) => s + d.value, 0);
    if (!total) { container.innerHTML = `<p class="empty-chart">Sin datos</p>`; return; }
    const cx = 90, cy = 90, rOuter = 78, rInner = opts.pie ? 0 : 48;
    let angle = -Math.PI / 2;
    const arcs = segments.filter((d) => d.value > 0).map((d) => {
      const frac = d.value / total;
      const a0 = angle;
      const a1 = angle + frac * Math.PI * 2;
      angle = a1;
      if (frac > 0.999) {
        return `<circle cx="${cx}" cy="${cy}" r="${(rOuter + rInner) / 2}" fill="${rInner ? "none" : d.fill}" stroke="${d.fill}" stroke-width="${rOuter - rInner}" data-tip="<b>${D.esc(d.label)}</b><br>${d.value} de ${total} (${D.pct(d.value, total)} %)" tabindex="0"/>`;
      }
      const x0 = cx + rOuter * Math.cos(a0), y0 = cy + rOuter * Math.sin(a0);
      const x1 = cx + rOuter * Math.cos(a1), y1 = cy + rOuter * Math.sin(a1);
      const large = frac > 0.5 ? 1 : 0;
      let path;
      if (rInner) {
        const ix0 = cx + rInner * Math.cos(a1), iy0 = cy + rInner * Math.sin(a1);
        const ix1 = cx + rInner * Math.cos(a0), iy1 = cy + rInner * Math.sin(a0);
        path = `M${x0.toFixed(2)},${y0.toFixed(2)} A${rOuter},${rOuter} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)} L${ix0.toFixed(2)},${iy0.toFixed(2)} A${rInner},${rInner} 0 ${large} 0 ${ix1.toFixed(2)},${iy1.toFixed(2)} Z`;
      } else {
        path = `M${cx},${cy} L${x0.toFixed(2)},${y0.toFixed(2)} A${rOuter},${rOuter} 0 ${large} 1 ${x1.toFixed(2)},${y1.toFixed(2)} Z`;
      }
      const stroke = d.stroke || "var(--paper)";
      return `<path d="${path}" fill="${d.fill}" stroke="${stroke}" stroke-width="1.5" tabindex="0" data-tip="<b>${D.esc(d.label)}</b><br>${d.value} de ${total} (${D.pct(d.value, total)} %)"/>`;
    }).join("");

    const centerHtml = rInner ? `
      <text x="${cx}" y="${cy - 2}" text-anchor="middle" style="font-family:var(--serif-display);font-size:24px;font-weight:800;fill:var(--ink)">${D.esc(opts.centerValue ?? total)}</text>
      <text x="${cx}" y="${cy + 15}" text-anchor="middle" style="font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;fill:var(--ink-muted)">${D.esc(opts.centerLabel || "total")}</text>` : "";

    const svg = `<svg viewBox="0 0 180 180" role="img" aria-label="${D.esc(opts.aria || "Gráfico circular")}">${arcs}${centerHtml}</svg>`;

    if (opts.compact) {
      container.innerHTML = `<div class="hero-donut-box">${svg}<div>
        <p class="label">${D.esc(opts.title || "Resumen visual")}</p>
        <p style="margin:0 0 8px;font-size:.92rem;line-height:1.38">${D.esc(opts.caption || "")}</p>
        <div class="legend">${segments.filter((d) => d.value > 0).map((d) =>
          `<span><i style="display:inline-block;width:10px;height:10px;background:${d.color || d.fill};border:1px solid var(--rule-strong)"></i>${D.esc(d.short || d.label)} <b>${D.pct(d.value, total)}%</b></span>`).join("")}</div>
      </div></div>`;
    } else {
      container.innerHTML = `<div class="donut-wrap">${svg}
        <ul class="donut-list">${segments.filter((d) => d.value > 0).map((d) => `<li>
          <span><i style="display:inline-block;width:12px;height:12px;background:${d.color || d.fill};border:1px solid var(--rule-strong)"></i>${D.esc(d.label)}</span>
          <b>${d.value} (${D.pct(d.value, total)} %)</b>
        </li>`).join("")}</ul></div>`;
    }
    D.bindTips(container);
  }

  // ---- 3. 100% Stacked Horizontal Bars by Topic ---------------------------------
  function renderStackedBars(figEl, list, data) {
    if (!figEl) return;
    const rows = Object.keys(data.areas)
      .map((a) => { const l = list.filter((p) => p.areas.includes(a)); return { a, label: data.areas[a], n: l.length, c: D.counts(l) }; })
      .filter((r) => r.n)
      .sort((x, y) => (y.c.achieved + y.c.partial / 2) / y.n - (x.c.achieved + x.c.partial / 2) / x.n || y.n - x.n);
    if (!rows.length) {
      figEl.querySelector(".plot").innerHTML = `<p class="empty-chart">Sin datos</p>`;
      const tbl = figEl.querySelector(".table"); if (tbl) tbl.innerHTML = "";
      return;
    }
    const W = 620, labelW = 196, rowH = 34, barH = 18, R = 44, H = rows.length * rowH + 22;
    const x = (v) => labelW + v * (W - labelW - R);
    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Porcentaje de promesas de cada tema según su estado">`;
    [0, .25, .5, .75, 1].forEach((t) => {
      svg += `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 18}" stroke="var(--grid)"/><text x="${x(t)}" y="${H - 4}" text-anchor="middle">${t * 100} %</text>`;
    });
    rows.forEach((r, i) => {
      const y = i * rowH + 6;
      svg += `<text x="${labelW - 10}" y="${y + barH / 2 + 4}" text-anchor="end" class="ink">${D.esc(r.label)}</text>`;
      let acc = 0;
      D.STATUS_ORDER.filter((s) => r.c[s]).forEach((s) => {
        const x0 = x(acc / r.n), x1 = x((acc + r.c[s]) / r.n); acc += r.c[s];
        const t = `<b>${D.esc(r.label)}</b><br>${D.esc(data.statuses[s])}: ${r.c[s]} de ${r.n} (${D.pct(r.c[s], r.n)} %)`;
        svg += `<rect x="${x0}" y="${y}" width="${Math.max(x1 - x0 - 1, 1)}" height="${barH}" fill="${D.fill(s)}" ${s === "pending" ? 'stroke="var(--c-pending)"' : ""} tabindex="0" data-tip="${D.esc(t)}"/>`;
      });
      svg += `<text x="${W - R + 8}" y="${y + barH / 2 + 4}">${r.n}</text>`;
    });
    svg += `</svg>`;
    figEl.querySelector(".plot").innerHTML = svg + `<div class="legend">${D.STATUS_ORDER.filter((s) => list.some((p) => p.status === s)).map((s) => `<span>${D.swatch(s)}${D.esc(data.statuses[s])}</span>`).join("")}<span>· total a la derecha</span></div>`;
    const best = rows.filter((r) => r.c.achieved).sort((a, b) => b.c.achieved / b.n - a.c.achieved / a.n)[0];
    const annot = figEl.querySelector(".annot");
    if (annot) {
      annot.textContent = best
        ? `${best.label} concentra la mayor tasa de cumplimiento completo: ${best.c.achieved} de ${best.n} (${D.pct(best.c.achieved, best.n)} %).`
        : list.every((p) => p.status === "pending")
          ? "Promesas registradas, pendientes de toma de posesión."
          : "Ningún tema registra todavía promesas cumplidas del todo.";
    }
    const tbl = figEl.querySelector(".table");
    if (tbl) {
      tbl.innerHTML = `<div class="table-scroll"><table><thead><tr><th>Tema</th>${D.STATUS_ORDER.map((s) => `<th class="num">${D.esc(data.statuses[s])}</th>`).join("")}<th class="num">Total</th></tr></thead><tbody>${
        rows.map((r) => `<tr><td>${D.esc(r.label)}</td>${D.STATUS_ORDER.map((s) => `<td class="num">${r.c[s]}</td>`).join("")}<td class="num">${r.n}</td></tr>`).join("")}</tbody></table></div>`;
    }
    D.bindTips(figEl);
  }

  // ---- 4. Cumulative Promises Over Time ("Ritmo") -------------------------------
  function renderOverTime(figEl, list) {
    if (!figEl) return;
    if (!list.length) {
      figEl.querySelector(".plot").innerHTML = `<p class="empty-chart">Sin datos</p>`;
      const tbl = figEl.querySelector(".table"); if (tbl) tbl.innerHTML = "";
      return;
    }
    const months = [];
    const first = list.reduce((m, p) => (p.made_on < m ? p.made_on : m), list[0].made_on).slice(0, 7);
    const last = D.today().slice(0, 7);
    for (let d = new Date(first + "-01T12:00:00"); d.toISOString().slice(0, 7) <= last; d.setMonth(d.getMonth() + 1)) {
      months.push(d.toISOString().slice(0, 7));
    }
    const made = months.map((m) => list.filter((p) => p.made_on.slice(0, 7) <= m).length);
    const done = months.map((m) => list.filter((p) => p.status === "achieved" && p.achieved_on && p.achieved_on.slice(0, 7) <= m).length);
    const W = 500, H = 250, L = 34, R = 86, T = 20, B = 28;
    const max = Math.max(1, ...made), n = months.length;
    const xs = (i) => L + (n === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (n - 1));
    const ys = (v) => T + (H - T - B) * (1 - v / max);
    const path = (arr) => arr.map((v, i) => `${i ? "L" : "M"}${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join("");

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Promesas hechas y cumplidas, acumuladas por mes">`;
    niceTicks(max).forEach((t) => {
      svg += `<line x1="${L}" x2="${W - R}" y1="${ys(t)}" y2="${ys(t)}" stroke="var(--grid)"/><text x="${L - 6}" y="${ys(t) + 4}" text-anchor="end">${t}</text>`;
    });
    svg += `<line x1="${L}" x2="${W - R}" y1="${ys(0)}" y2="${ys(0)}" stroke="var(--ink)"/>`;

    // Annotate automatic scraping start (2026-11) when present in range so spike is self-explanatory.
    const autoIdx = months.indexOf("2026-11");
    if (autoIdx > 0 && list.some((p) => p.origin === "auto")) {
      const ax = xs(autoIdx);
      svg += `<line x1="${ax}" x2="${ax}" y1="${T}" y2="${H - B}" stroke="var(--ink-muted)" stroke-dasharray="2 2"/>
        <text x="${ax - 4}" y="${T - 5}" text-anchor="end" style="font-size:10px">Rastreo automático 3h →</text>`;
    }

    const step = Math.max(1, Math.ceil(n / 5));
    months.forEach((m, i) => {
      if ((i % step === 0 && n - 1 - i >= step / 2) || i === n - 1) {
        svg += `<text x="${xs(i)}" y="${H - 6}" text-anchor="middle">${D.fmtMonth(m)}</text>`;
      }
    });
    svg += `<path d="${path(made)}" fill="none" stroke="var(--ink)" stroke-width="1.7" stroke-dasharray="5 3"/>`;
    svg += `<path d="${path(done)}" fill="none" stroke="var(--c-achieved)" stroke-width="2.4"/>`;
    const lm = made[n - 1], ld = done[n - 1], gap = Math.abs(ys(lm) - ys(ld)) < 14;
    svg += `<text x="${xs(n - 1) + 6}" y="${ys(lm) + 4 - (gap ? 6 : 0)}" class="ink">${lm} prometidas</text>`;
    svg += `<text x="${xs(n - 1) + 6}" y="${ys(ld) + 4 + (gap ? 8 : 0)}" style="fill:var(--t-achieved);font-weight:600">${ld} cumplidas</text>`;
    svg += `<line class="xh" y1="${T}" y2="${H - B}" stroke="var(--ink-muted)" visibility="hidden"/>`;
    svg += `<rect class="hit" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent"/></svg>`;
    figEl.querySelector(".plot").innerHTML = svg;

    const el = figEl.querySelector("svg"), xh = el.querySelector(".xh");
    const move = (clientX, e) => {
      const r = el.getBoundingClientRect(), x = ((clientX - r.left) / r.width) * W;
      const i = Math.max(0, Math.min(n - 1, Math.round(((x - L) / (W - L - R)) * (n - 1))));
      xh.setAttribute("x1", xs(i)); xh.setAttribute("x2", xs(i)); xh.setAttribute("visibility", "visible");
      D.showTip(e, `<b>${D.fmtMonth(months[i])}</b><br>Prometidas: ${made[i]}<br>Cumplidas: ${done[i]}`);
    };
    el.querySelector(".hit").addEventListener("mousemove", (e) => move(e.clientX, e));
    el.querySelector(".hit").addEventListener("mouseleave", () => { xh.setAttribute("visibility", "hidden"); D.hideTip(); });

    const tbl = figEl.querySelector(".table");
    if (tbl) {
      // Show months where a change occurred (plus first & last) so table is concise and readable.
      const rows = months.map((m, i) => ({ m, made: made[i], done: done[i], changed: i === 0 || i === n - 1 || made[i] !== made[i - 1] || done[i] !== done[i - 1] }))
        .filter((r) => r.changed);
      tbl.innerHTML = `<div class="table-scroll"><table><thead><tr><th>Mes (con cambios)</th><th class="num">Prometidas (acum.)</th><th class="num">Cumplidas (acum.)</th></tr></thead><tbody>${
        rows.map((r) => `<tr><td>${D.fmtMonth(r.m)}</td><td class="num">${r.made}</td><td class="num">${r.done}</td></tr>`).join("")}</tbody></table></div>`;
    }
  }

  // ---- 5. Generic Horizontal or Diverging Bar Chart -----------------------------
  function renderBarChart(container, items, opts = {}) {
    if (!container) return;
    if (!items.length) { container.innerHTML = `<p class="empty-chart">Sin datos</p>`; return; }
    const W = opts.width || 620;
    const labelW = opts.labelW ?? 148;
    const R = opts.rightW ?? 72;
    const rowH = opts.rowH || 34, barH = 18;
    const H = items.length * rowH + 24;
    const vals = items.map((d) => d.value);
    const minV = opts.diverging ? Math.min(0, ...vals) : 0;
    const maxV = opts.diverging ? Math.max(0, ...vals) : Math.max(1, ...vals);
    const span = (maxV - minV) || 1;
    const x = (v) => labelW + ((v - minV) / span) * (W - labelW - R);
    const zeroX = x(0);

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${D.esc(opts.aria || "Gráfico de barras")}">`;
    svg += `<line x1="${zeroX}" x2="${zeroX}" y1="0" y2="${H - 18}" stroke="var(--ink)" stroke-width="1"/>`;
    if (opts.xTicks) {
      opts.xTicks.forEach((t) => {
        if (t >= minV && t <= maxV) {
          svg += `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 18}" stroke="var(--grid)"/><text x="${x(t)}" y="${H - 4}" text-anchor="middle">${t}${D.esc(opts.unit || "")}</text>`;
        }
      });
    }
    items.forEach((d, i) => {
      const y = i * rowH + 6;
      const vx = x(d.value);
      const bx = Math.min(zeroX, vx);
      const bw = Math.max(Math.abs(vx - zeroX), 2);
      const fill = d.fill || (d.value >= 0 ? "var(--ink)" : "var(--ink-muted)");
      svg += `<text x="${labelW - 10}" y="${y + barH / 2 + 4}" text-anchor="end" class="ink">${D.esc(d.label)}</text>`;
      svg += `<rect x="${bx}" y="${y}" width="${bw}" height="${barH}" fill="${fill}" tabindex="0" data-tip="${D.esc(d.tip || `<b>${d.label}</b><br>${d.valueLabel || d.value}`)}"/>`;
      const tx = d.value >= 0 ? vx + 6 : zeroX + 6;
      svg += `<text x="${tx}" y="${y + barH / 2 + 4}" text-anchor="start" class="ink">${D.esc(d.valueLabel ?? d.value)}</text>`;
    });
    svg += `</svg>`;
    container.innerHTML = svg;
    D.bindTips(container);
  }

  // ---- 6. Multi-series Historical Line Chart ------------------------------------
  function renderLineSeries(container, seriesList, opts = {}) {
    if (!container) return;
    const allPts = seriesList.flatMap((s) => s.points);
    if (allPts.length < 2) { container.innerHTML = `<p class="empty-chart">Sin datos</p>`; return; }
    const W = opts.width || 760, H = opts.height || 276;
    const L = opts.leftW ?? 44, R = opts.rightW ?? 82, T = 24, B = 34;
    const xsAll = allPts.map((p) => p.x);
    const ysAll = allPts.map((p) => p.y);
    const minX = opts.minX ?? Math.min(...xsAll), maxX = opts.maxX ?? Math.max(...xsAll);
    let minY = opts.minY ?? Math.min(...ysAll), maxY = opts.maxY ?? Math.max(...ysAll);
    if (minY > 0 && minY / (maxY || 1) < 0.25 && opts.zeroBase !== false) minY = 0;
    if (maxY - minY < 1e-9) { minY -= 1; maxY += 1; }
    const padY = (maxY - minY) * 0.08;
    if (opts.minY === undefined && minY !== 0) minY -= padY;
    if (opts.maxY === undefined) maxY += padY;

    const X = (v) => L + ((v - minX) / ((maxX - minX) || 1)) * (W - L - R);
    const Y = (v) => T + (1 - (v - minY) / ((maxY - minY) || 1)) * (H - T - B);

    let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${D.esc(opts.aria || "Serie temporal")}">`;

    // Shaded government / era bands
    if (opts.bands) {
      opts.bands.forEach((b) => {
        const x0 = Math.max(L, X(b.x0)), x1 = Math.min(W - R, X(b.x1));
        if (x1 > x0) {
          svg += `<rect x="${x0}" y="${T}" width="${x1 - x0}" height="${H - T - B}" fill="${b.color || "var(--ink)"}" opacity="${b.opacity ?? 0.06}"/>`;
          if (b.label && x1 - x0 > 34) {
            svg += `<text x="${(x0 + x1) / 2}" y="${T + 11}" text-anchor="middle" style="font-size:9.5px">${D.esc(b.label)}</text>`;
          }
        }
      });
    }

    // Y grid ticks
    const tickCount = 4;
    for (let i = 0; i <= tickCount; i++) {
      const v = minY + (i / tickCount) * (maxY - minY);
      const y = Y(v);
      svg += `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--grid)"/>
        <text x="${L - 6}" y="${y + 4}" text-anchor="end">${opts.fmtY ? opts.fmtY(v) : v.toFixed(0)}</text>`;
    }
    if (minY < 0 && maxY > 0) {
      svg += `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--ink-muted)" stroke-dasharray="3 3"/>`;
    }

    // Vertical event markers
    if (opts.events) {
      opts.events.forEach((ev, idx) => {
        if (ev.x < minX || ev.x > maxX) return;
        const ex = X(ev.x);
        const ey = H - B - 8 - (idx % 2) * 14;
        const anchor = ex > W - R - 55 ? "end" : "start";
        const tx = anchor === "end" ? ex - 4 : ex + 4;
        svg += `<line x1="${ex}" x2="${ex}" y1="${T}" y2="${H - B}" stroke="var(--ink-muted)" stroke-dasharray="2 3"/>
          <text x="${tx}" y="${ey}" text-anchor="${anchor}" style="font-size:9.5px">${D.esc(ev.label)}</text>`;
      });
    }

    // X ticks
    const xTicks = opts.xTicks || [];
    xTicks.forEach((t) => {
      svg += `<text x="${X(t.x)}" y="${H - 10}" text-anchor="middle">${D.esc(t.label)}</text>`;
    });

    // Lines
    seriesList.forEach((s) => {
      const d = s.points.map((p, i) => `${i ? "L" : "M"}${X(p.x).toFixed(1)},${Y(p.y).toFixed(1)}`).join("");
      svg += `<path d="${d}" fill="none" stroke="${s.color || "var(--ink)"}" stroke-width="${s.width || 2.1}" ${s.dashed ? 'stroke-dasharray="5 3"' : ""} stroke-linejoin="round"/>`;
      const last = s.points[s.points.length - 1];
      svg += `<circle cx="${X(last.x)}" cy="${Y(last.y)}" r="3.8" fill="${s.color || "var(--ink)"}"/>`;
      if (s.endLabel) {
        svg += `<text x="${X(last.x) + 6}" y="${Y(last.y) + 4}" style="fill:${s.color || "var(--ink)"};font-weight:700">${D.esc(s.endLabel)}</text>`;
      }
      if (opts.dots) {
        s.points.forEach((p) => {
          svg += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="4" fill="${s.color || "var(--ink)"}" stroke="var(--paper)" stroke-width="1.2" tabindex="0" data-tip="${D.esc(p.tip || `${s.name}: ${p.y}`)}"/>`;
        });
      }
    });

    svg += `<line class="xh" y1="${T}" y2="${H - B}" stroke="var(--ink-muted)" visibility="hidden"/>`;
    if (!opts.dots && opts.scrubber !== false) {
      svg += `<rect class="hit" x="${L}" y="${T}" width="${W - L - R}" height="${H - T - B}" fill="transparent"/>`;
    }
    svg += `</svg>`;
    container.innerHTML = svg;

    const el = container.querySelector("svg");
    const hit = el.querySelector(".hit"), xh = el.querySelector(".xh");
    if (hit && seriesList.length) {
      const refPts = seriesList[0].points;
      hit.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect(), mx = ((e.clientX - r.left) / r.width) * W;
        const targetX = minX + ((mx - L) / (W - L - R)) * (maxX - minX);
        let best = refPts[0], bestDist = Infinity;
        refPts.forEach((p) => { const d = Math.abs(p.x - targetX); if (d < bestDist) { bestDist = d; best = p; } });
        xh.setAttribute("x1", X(best.x)); xh.setAttribute("x2", X(best.x)); xh.setAttribute("visibility", "visible");
        const lines = seriesList.map((s) => {
          const match = s.points.reduce((a, b) => Math.abs(b.x - best.x) < Math.abs(a.x - best.x) ? b : a);
          return `${s.name}: <b>${opts.fmtTip ? opts.fmtTip(match.y, match) : match.y}</b>`;
        });
        D.showTip(e, `<b>${D.esc(best.label || Math.floor(best.x))}</b><br>${lines.join("<br>")}`);
      });
      hit.addEventListener("mouseleave", () => { xh.setAttribute("visibility", "hidden"); D.hideTip(); });
    }
    D.bindTips(container);
  }

  // ---- 7. Macro Dumbbells -------------------------------------------------------
  function renderDumbbells(gridEl, indicators, w, keys = null) {
    if (!gridEl || !indicators) return;
    const entries = keys ? keys.map((k) => [k, indicators[k]]).filter(([, v]) => v) : Object.entries(indicators);
    gridEl.innerHTML = entries.map(([, ind]) => {
      const { now, then } = D.econPoints(ind, w);
      if (!now) return "";
      const s = ind.series || [];
      const from = w.start || `${+w.end.slice(0, 4) - 3}${w.end.slice(4)}`;
      const inTerm = s.filter(([p]) => D.periodBounds(p)[1] >= from && D.periodBounds(p)[0] <= w.end).map(([, v]) => v);
      const vals = [...inTerm, now[1], ...(then ? [then[1]] : [])];
      let lo = Math.min(...vals), hi = Math.max(...vals);
      if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
      const X = (v) => (((v - lo) / (hi - lo)) * 100).toFixed(2) + "%";
      let svg = `<svg height="18" aria-hidden="true"><line x1="${X(Math.min(...vals))}" x2="${X(Math.max(...vals))}" y1="9" y2="9" stroke="var(--rule-hairline)" stroke-width="5"/>`;
      if (then) svg += `<line x1="${X(then[1])}" x2="${X(now[1])}" y1="9" y2="9" stroke="var(--ink)" stroke-width="1.6"/>
        <circle cx="${X(then[1])}" cy="9" r="5" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.6"/>`;
      svg += `<circle cx="${X(now[1])}" cy="9" r="5.5" fill="var(--ink)"/></svg>`;
      return `<div class="dumb" role="group" aria-label="${D.esc(ind.label)}">
        <div class="top"><span class="dk">${D.esc(ind.label)}</span><span class="v">${D.fmtNum(now[1], ind)}<small>${D.esc(ind.unit)}</small></span></div>
        ${svg}
        <div class="dp"><span>${then ? `${D.fmtNum(then[1], ind)} (${D.fmtPeriod(then[0])}) → ${D.fmtPeriod(now[0])}` : `${D.fmtPeriod(now[0])} · ${D.esc(ind.note)}`}</span>
          ${then ? `<span class="delta">${D.fmtDelta(now[1] - then[1], ind)}</span>` : `<a href="${D.esc(ind.url)}" target="_blank" rel="noopener">${D.esc(ind.source)}</a>`}</div>
      </div>`;
    }).join("");
  }

  // ---- 8. Aligned Small Multiples ----------------------------------------------
  function renderSmallMultiples(gridEl, indicators, w, opts = {}) {
    if (!gridEl || !indicators) return;
    const endY = D.dateYear(w.end);
    const fullHistory = !!opts.fullHistory;
    const fromY = fullHistory ? 2000 : (w.start ? Math.min(D.dateYear(w.start) - 2, endY - 4) : endY - 8);
    const W = 300, H = 108, L = 4, R = 42, T = 8, B = 18;

    gridEl.innerHTML = Object.entries(indicators).map(([, ind]) => {
      const pts = (ind.series || []).map(([p, v]) => [D.periodYear(p), v, p]).filter(([y, , p]) => y >= fromY && D.periodBounds(p)[0] <= w.end);
      if (pts.length < 2) return "";
      const { now, then } = D.econPoints(ind, w);
      let lo = Math.min(...pts.map((d) => d[1])), hi = Math.max(...pts.map((d) => d[1]));
      if (lo > 0 && lo / (hi || 1) < 0.35) lo = 0;
      if (hi - lo < 1e-9) { lo -= 1; hi += 1; }
      const pad = (hi - lo) * 0.08; lo -= pad; hi += pad;
      const x0 = pts[0][0], x1 = pts[pts.length - 1][0];
      const X = (y) => L + ((y - x0) / (x1 - x0 || 1)) * (W - L - R);
      const Y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
      let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${D.esc(ind.label)}: evolución desde ${D.fmtPeriod(pts[0][2])} hasta ${D.fmtPeriod(pts[pts.length - 1][2])}">`;
      if (w.start) {
        const bx0 = Math.max(L, X(Math.max(D.dateYear(w.start), x0))), bx1 = Math.min(W - R, X(Math.min(endY, x1)));
        if (bx1 > bx0) svg += `<rect x="${bx0}" y="${T}" width="${bx1 - bx0}" height="${H - T - B}" fill="var(--ink)" opacity="0.08"/>`;
      }
      if (lo < 0 && hi > 0) svg += `<line x1="${L}" x2="${W - R}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--ink-muted)" stroke-dasharray="2 2"/><text x="${L + 2}" y="${Y(0) - 3}">0</text>`;
      const hiV = Math.max(...pts.map((d) => d[1])), loV = Math.min(...pts.map((d) => d[1]));
      svg += `<text x="${W - R + 4}" y="${Y(hiV) + 4}">${D.fmtNum(hiV, ind)}</text><text x="${W - R + 4}" y="${Y(loV) + 4}">${D.fmtNum(loV, ind)}</text>`;
      // Fix: show actual start and actual end year of the plotted series (e.g. 2025 for annual deficit)
      svg += `<text x="${L}" y="${H - 4}">${pts[0][2].slice(0, 4)}</text><text x="${W - R}" y="${H - 4}" text-anchor="end">${pts[pts.length - 1][2].slice(0, 4)}</text>`;
      const d = pts.map(([y, v], i) => `${i ? "L" : "M"}${X(y).toFixed(1)},${Y(v).toFixed(1)}`).join("");
      svg += `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="1.65" stroke-linejoin="round"/>`;
      if (then && D.periodYear(then[0]) >= x0) svg += `<circle cx="${X(D.periodYear(then[0]))}" cy="${Y(then[1])}" r="3.6" fill="var(--paper)" stroke="var(--ink)" stroke-width="1.6"/>`;
      if (now) svg += `<circle cx="${X(Math.min(D.periodYear(now[0]), x1))}" cy="${Y(now[1])}" r="4" fill="var(--ink)"/>`;
      svg += `</svg>`;
      const deltaStr = then && now ? `${D.fmtDelta(now[1] - then[1], ind)} desde ${D.fmtPeriod(then[0])}` : `Último dato: ${now ? D.fmtPeriod(now[0]) : ""}`;
      return `<div class="panel">
        <h3>${D.esc(ind.label)} <span>${now ? `${D.fmtNum(now[1], ind)} ${D.esc(ind.unit)}` : ""}</span></h3>
        <p>${D.esc(ind.note)} · <a href="${D.esc(ind.url)}" target="_blank" rel="noopener">${D.esc(ind.source)}</a></p>
        <div class="panel-delta">${D.esc(deltaStr)}</div>
        ${svg}
      </div>`;
    }).join("");
  }

  // ---- 9. 350-Seat Congress Hemicycle SVG ---------------------------------------
  function renderHemicycle(container, election) {
    if (!container || !election) return;
    // Order parties along left-to-right ideological spectrum for authentic Parliament seating.
    const ORDER = ["bildu", "erc", "up", "iu", "psoe", "pnv", "otros", "ciu", "junts", "upyd", "cs", "pp", "vox"];
    const ordered = [...election.parties].sort((a, b) => {
      const ia = ORDER.indexOf(a.id), ib = ORDER.indexOf(b.id);
      return (ia < 0 ? 50 : ia) - (ib < 0 ? 50 : ib);
    });
    const seatOwners = [];
    ordered.forEach((p) => { for (let i = 0; i < p.seats; i++) seatOwners.push(p); });

    // Generate 350 coordinates across 9 concentric semicircular rows.
    const rows = [23, 27, 31, 35, 39, 43, 47, 51, 54]; // sum = 350
    const cx = 260, cy = 248, rStart = 88, rStep = 17;
    const coords = [];
    rows.forEach((count, ri) => {
      const r = rStart + ri * rStep;
      for (let i = 0; i < count; i++) {
        const theta = Math.PI - (i / (count - 1)) * Math.PI;
        coords.push({ x: cx + r * Math.cos(theta), y: cy - r * Math.sin(theta), theta });
      }
    });
    // Sort by angle left-to-right (PI -> 0) so each party forms a clean radial wedge.
    coords.sort((a, b) => b.theta - a.theta || a.x - b.x);

    const dots = coords.map((pt, i) => {
      const p = seatOwners[i] || { name: "Otros", color: "#7A7770", seats: 0, pct: 0 };
      return `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.8" fill="${p.color}" data-tip="<b>${D.esc(p.name)}</b><br>${p.seats} escaños (${p.pct} %)" tabindex="0"/>`;
    }).join("");

    const svg = `<svg class="hemicycle-svg" viewBox="0 0 520 272" role="img" aria-label="Hemiciclo de 350 escaños · ${D.esc(election.label)}">
      ${dots}
      <line x1="${cx}" y1="24" x2="${cx}" y2="${cy - rStart + 8}" stroke="var(--ink-muted)" stroke-dasharray="3 3"/>
      <text x="${cx}" y="15" text-anchor="middle" style="font-size:11px;font-weight:600">Mayoría absoluta: ${election.majority}</text>
      <text x="${cx}" y="${cy - 18}" text-anchor="middle" style="font-family:var(--serif-display);font-size:30px;font-weight:800;fill:var(--ink)">350</text>
      <text x="${cx}" y="${cy + 2}" text-anchor="middle" style="font-size:11px;text-transform:uppercase;letter-spacing:.08em;fill:var(--ink-muted)">Participación ${election.turnout.toFixed(1).replace(".", ",")} %</text>
    </svg>`;

    const tableRows = election.parties.map((p) => `<tr>
      <td><span class="party-dot" style="background:${p.color}"></span><strong>${D.esc(p.name)}</strong></td>
      <td class="num"><strong>${p.seats}</strong></td>
      <td class="num">${p.pct.toFixed(2).replace(".", ",")} %</td>
    </tr>`).join("");

    container.innerHTML = `<div class="hemicycle-grid">
      <div>${svg}<p class="annot">${D.esc(election.outcome_note)} <a href="${D.esc(election.source_url)}" target="_blank" rel="noopener">Fuente oficial</a></p></div>
      <div class="table-scroll" style="max-height:330px"><table class="party-table"><thead><tr><th>Candidatura</th><th class="num">Escaños</th><th class="num">Votos %</th></tr></thead><tbody>${tableRows}</tbody></table></div>
    </div>`;
    D.bindTips(container);
  }

  return {
    niceTicks, renderWaffle, renderDonut, renderStackedBars, renderOverTime,
    renderBarChart, renderLineSeries, renderDumbbells, renderSmallMultiples, renderHemicycle
  };
})();
