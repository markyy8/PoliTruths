/* Dicho vs. Hecho — Shared newspaper chrome, helpers, data loaders, and SVG defs. */
window.DVH = (() => {
  "use strict";

  const CORE = ["achieved", "partial", "in_progress", "not_achieved"];
  const STATUS_ORDER = [...CORE, "pending"];
  const ICON = { achieved: "✓", partial: "◐", in_progress: "◷", not_achieved: "✕", pending: "○" };
  const STAMP_TEXT = { achieved: "CUMPLIDA", partial: "PARCIAL", in_progress: "EN CURSO", not_achieved: "NO CUMPLIDA", pending: "PENDIENTE" };
  const DISPLAY_AREAS = [
    "social", "sanidad", "educacion", "economia", "medioambiente",
    "infraestructuras", "instituciones", "seguridad", "exterior", "legislativo"
  ];
  const WEBP_TOPICS = new Set(["social", "economia", "medioambiente", "infraestructuras", "instituciones", "exterior", "legislativo"]);
  const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

  const PAGES = [
    { id: "index", href: "index.html", label: "Portada", icon: `<path d="M3 10.5L12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>` },
    { id: "promesas", href: "promesas.html", label: "Promesas", icon: `<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>` },
    { id: "economia", href: "economia.html", label: "Economía", icon: `<path d="M3 3v18h18"/><path d="M7 14l4-4 4 3 5-6"/>` },
    { id: "partidos", href: "partidos.html", label: "Partidos", icon: `<path d="M3 20a9 9 0 0 1 18 0"/><path d="M7 20a5 5 0 0 1 10 0"/><line x1="12" y1="6" x2="12" y2="20"/>` },
    { id: "justicia", href: "justicia.html", label: "Justicia", icon: `<line x1="12" y1="3" x2="12" y2="21"/><path d="M5 7h14"/><path d="M3 13l2-6 2 6a2.5 2.5 0 0 1-4 0z"/><path d="M17 13l2-6 2 6a2.5 2.5 0 0 1-4 0z"/><line x1="8" y1="21" x2="16" y2="21"/>` },
    { id: "cronica", href: "cronica.html", label: "Crónica", icon: `<path d="M4 4h16v16H4z"/><line x1="8" y1="9" x2="16" y2="9"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>` }
  ];

  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmtDate = (iso) => iso ? new Date(iso + "T12:00:00").toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" }) : "";
  const fmtMonth = (ym) => new Date(ym + "-15T12:00:00").toLocaleDateString("es-ES", { month: "short", year: "2-digit" });
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const fill = (s) => `url(#pat-${s})`;
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const today = () => new Date().toISOString().slice(0, 10);

  function cleanTitle(p) {
    let t = String(p.title || "").replace(/\s+([,.;:!?])/g, "$1").replace(/\s{2,}/g, " ").trim();
    if (p.origin === "auto") {
      t = t.replace(/^(Y,\s*por supuesto,\s*|Por tanto,\s*|Además,\s*)/i, "");
      if (t) t = t[0].toUpperCase() + t.slice(1);
    }
    return t;
  }

  function joinEs(parts) {
    return parts.length < 2 ? parts.join("") : parts.slice(0, -1).join(", ") + " y " + parts[parts.length - 1];
  }

  // ---- URL params & shared navigation -------------------------------------------
  function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
  }
  function pageUrl(page, params = {}) {
    const usp = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => { if (v !== null && v !== undefined && v !== "") usp.set(k, v); });
    const q = usp.toString();
    return `${page}.html${q ? "?" + q : ""}`;
  }
  function updateQuery(params) {
    const usp = new URLSearchParams(window.location.search);
    Object.entries(params).forEach(([k, v]) => {
      if (v === null || v === undefined || v === "") usp.delete(k);
      else usp.set(k, v);
    });
    const q = usp.toString();
    history.replaceState(null, "", window.location.pathname + (q ? "?" + q : "") + window.location.hash);
  }

  // ---- SVG shared definitions ---------------------------------------------------
  function ensureDefs() {
    if (document.getElementById("dvh-svg-defs")) return;
    document.body.insertAdjacentHTML("afterbegin", `
      <svg id="dvh-svg-defs" class="defs" aria-hidden="true" focusable="false">
        <defs>
          <pattern id="pat-achieved" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="var(--c-achieved)"/>
          </pattern>
          <pattern id="pat-partial" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="var(--c-partial)"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--pat-line)" stroke-width="2.2"/>
          </pattern>
          <pattern id="pat-in_progress" width="5" height="5" patternUnits="userSpaceOnUse">
            <rect width="5" height="5" fill="var(--c-in_progress)"/><circle cx="2.5" cy="2.5" r="1.1" fill="var(--pat-line)"/>
          </pattern>
          <pattern id="pat-not_achieved" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="var(--c-not_achieved)"/><path d="M0 0L6 6M6 0L0 6" stroke="var(--pat-line)" stroke-width="1.1"/>
          </pattern>
          <pattern id="pat-pending" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)">
            <rect width="6" height="6" fill="var(--paper-elevated)"/><line x1="0" y1="0" x2="0" y2="6" stroke="var(--c-pending)" stroke-width="1"/>
          </pattern>
          <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" result="n"/>
            <feDisplacementMap in="SourceGraphic" in2="n" scale="1.2" result="d"/>
            <feTurbulence type="fractalNoise" baseFrequency="0.35" numOctaves="1" seed="9" result="m"/>
            <feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 2.05" result="holes"/>
            <feComposite in="d" in2="holes" operator="in"/>
          </filter>
        </defs>
      </svg>`);
  }

  // ---- Status chips, swatches, stamps, topic woodcuts ---------------------------
  const chip = (s, statuses) => `<span class="chip st-${s}"><i aria-hidden="true">${ICON[s]}</i>${esc((statuses && statuses[s]) || STAMP_TEXT[s])}</span>`;
  const swatch = (s) => `<svg viewBox="0 0 14 14" aria-hidden="true"><rect x=".5" y=".5" width="13" height="13" fill="${fill(s)}" stroke="var(--${s === "pending" ? "c-pending" : "rule-strong"})" stroke-width="${s === "pending" ? 1 : 0}"/></svg>`;

  const STAMP_SYMBOL = {
    achieved: `<path d="M44 45l11 11 22-24" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`,
    partial: `<circle cx="60" cy="43" r="13" stroke-width="4.5" fill="none"/><path d="M60 30a13 13 0 0 1 0 26z" fill="currentColor" stroke="none"/>`,
    in_progress: `<path d="M49 29h22M49 58h22M51 29c0 11 18 11 18 14.5S51 47 51 58M69 29c0 11-18 11-18 14.5S69 47 69 58" stroke-width="4.2" fill="none" stroke-linecap="round"/>`,
    not_achieved: `<path d="M48 31l24 24M72 31L48 55" stroke-width="6.5" stroke-linecap="round"/>`,
    pending: `<circle cx="60" cy="43" r="13" stroke-width="4.5" fill="none"/><path d="M60 34v10l6 4" stroke-width="3.8" stroke-linecap="round" fill="none"/>`,
  };

  function stamp(s, statuses) {
    const text = STAMP_TEXT[s] || s;
    const size = text.length > 9 ? 11.5 : text.length > 7 ? 14.5 : 16;
    const label = (statuses && statuses[s]) || text;
    return `<svg class="stamp stamp-${s}" viewBox="0 0 120 120" role="img" aria-label="Sello: ${esc(label)}">
      <g filter="url(#ink)" stroke="currentColor" fill="none">
        <circle cx="60" cy="60" r="55" stroke-width="4.5"/><circle cx="60" cy="60" r="47" stroke-width="1.6"/>
        ${STAMP_SYMBOL[s] || STAMP_SYMBOL.pending}
        <text x="60" y="86" text-anchor="middle" font-size="${size}" fill="currentColor" stroke="none">${text}</text>
      </g></svg>`;
  }

  const EXTRA_TOPIC_SVG = {
    sanidad: `<svg class="topic-svg" viewBox="0 0 100 100" aria-hidden="true">
      <rect x="20" y="20" width="60" height="60" stroke-width="2.2"/>
      <rect x="25" y="25" width="50" height="50" stroke-width="1"/>
      <path d="M44 33h12v11h11v12H56v11H44V56H33V44h11z" stroke-width="2"/>
      <path d="M25 75l8-8m42 8l-8-8M25 25l8 8m42-8l-8 8" stroke-width="1" opacity=".6"/>
    </svg>`,
    educacion: `<svg class="topic-svg" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M16 74c12-4 22-4 34 0 12-4 22-4 34 0V30c-12-4-22-4-34 0-12-4-22-4-34 0z" stroke-width="2.2"/>
      <line x1="50" y1="30" x2="50" y2="74" stroke-width="1.6"/>
      <path d="M23 40h18M23 48h18M23 56h14M59 40h18M59 48h18M59 56h14" stroke-width="1.3"/>
      <path d="M50 14l14 6-14 6-14-6z" stroke-width="1.8"/>
    </svg>`,
    seguridad: `<svg class="topic-svg" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M50 14L22 25v24c0 19 12 31 28 37 16-6 28-18 28-37V25z" stroke-width="2.2"/>
      <path d="M50 22L29 30v19c0 14 9 24 21 29 12-5 21-15 21-29V30z" stroke-width="1.1"/>
      <path d="M50 31v38M36 47h28" stroke-width="1.8"/>
      <circle cx="50" cy="47" r="6" stroke-width="1.5"/>
    </svg>`
  };

  function topicArt(area) {
    if (WEBP_TOPICS.has(area)) {
      return `<div class="topic-art-box"><img class="art" src="assets/topic-${area}.webp" width="360" height="360" alt="" loading="lazy"></div>`;
    }
    return `<div class="topic-art-box">${EXTRA_TOPIC_SVG[area] || EXTRA_TOPIC_SVG.seguridad}</div>`;
  }

  function sourcePill(e) {
    const u = e.url || "";
    const kind = /boe\.es/.test(u) ? "BOE" : /lamoncloa|gob\.es|congreso|senado|poderjudicial|tribunalconstitucional/.test(u) ? "Oficial" : "Medio citado";
    return `<a class="pill" href="${esc(u)}" target="_blank" rel="noopener" title="${esc(e.title || "")}">${kind}${e.date ? " · " + fmtDate(e.date) : ""}</a>`;
  }

  function ornamentRule(symbol = "⁂") {
    return `<div class="ornament-rule" aria-hidden="true"><span>${symbol}</span></div>`;
  }

  // ---- Tooltips (desktop hover + mobile tap) ------------------------------------
  let tipEl;
  function getTip() {
    if (!tipEl) {
      tipEl = document.getElementById("tip");
      if (!tipEl) {
        document.body.insertAdjacentHTML("beforeend", `<div class="tip" id="tip" role="tooltip" hidden></div>`);
        tipEl = document.getElementById("tip");
      }
      document.addEventListener("click", (e) => {
        if (!e.target.closest("[data-tip]")) hideTip();
      });
    }
    return tipEl;
  }
  function showTip(evt, html) {
    const t = getTip();
    t.innerHTML = html;
    t.hidden = false;
    const cx = evt.clientX ?? window.innerWidth / 2;
    const cy = evt.clientY ?? window.innerHeight / 2;
    const x = Math.max(8, Math.min(cx + 12, window.innerWidth - t.offsetWidth - 8));
    const y = Math.max(8, Math.min(cy + 12, window.innerHeight - t.offsetHeight - 8));
    t.style.left = x + "px";
    t.style.top = y + "px";
  }
  function hideTip() {
    if (tipEl) tipEl.hidden = true;
  }
  function bindTips(root = document) {
    root.querySelectorAll("[data-tip]").forEach((el) => {
      if (el.dataset.tipBound) return;
      el.dataset.tipBound = "1";
      el.addEventListener("mousemove", (e) => showTip(e, el.dataset.tip));
      el.addEventListener("mouseleave", hideTip);
      el.addEventListener("focus", () => {
        const r = el.getBoundingClientRect();
        showTip({ clientX: r.left + r.width / 2, clientY: r.bottom }, el.dataset.tip);
      });
      el.addEventListener("blur", hideTip);
      el.addEventListener("click", (e) => {
        if (window.matchMedia("(hover: none)").matches && el.tagName !== "A") {
          const r = el.getBoundingClientRect();
          showTip({ clientX: r.left + r.width / 2, clientY: r.top - 10 }, el.dataset.tip);
          e.stopPropagation();
        }
      });
    });
  }

  // ---- Shared newspaper chrome --------------------------------------------------
  function initChrome(activePage, subline = "¿Cumple el Gobierno lo que promete?") {
    ensureDefs();
    const todayStr = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    const headerHost = document.getElementById("chrome-top");
    if (headerHost) {
      headerHost.innerHTML = `
        <div class="utility wrap">
          <span id="today">${esc(todayStr)}</span>
          <span id="updated">Cargando edición…</span>
          <button type="button" id="edition" class="edition"></button>
        </div>
        <header class="masthead wrap">
          <div class="mast-row">
            <div class="ear-box"><strong>Archivo 2000–2026</strong>Promesas · BOE · Macro</div>
            <a class="mast" href="index.html">Dicho <span>vs.</span> Hecho</a>
            <div class="ear-box right"><strong>Edición abierta</strong>Datos CC BY 4.0 · 3h</div>
          </div>
          <p class="dateline"><span>Edición España</span><span>${esc(subline)}</span><span>Actualizado cada 3 horas</span></p>
        </header>
        <nav class="section-nav wrap" aria-label="Secciones del diario">
          ${PAGES.map((p) => `<a href="${p.href}"${p.id === activePage ? ' aria-current="page"' : ""}>${esc(p.label)}</a>`).join("")}
        </nav>
        <div class="sticky-bar" id="sticky-bar" aria-hidden="true">
          <div class="sticky-inner">
            <a class="sticky-brand" href="index.html">Dicho <span>vs.</span> Hecho</a>
            <nav class="sticky-links" aria-label="Navegación rápida">
              ${PAGES.map((p) => `<a href="${p.href}"${p.id === activePage ? ' aria-current="page"' : ""}>${esc(p.label)}</a>`).join("")}
            </nav>
            <div class="sticky-actions">
              <button type="button" class="top-btn" id="sticky-edition"></button>
              <button type="button" class="top-btn" id="to-top" aria-label="Subir arriba">↑ Arriba</button>
            </div>
          </div>
        </div>
        <nav class="mobile-dock" aria-label="Menú inferior">
          ${PAGES.map((p) => `<a href="${p.href}"${p.id === activePage ? ' aria-current="page"' : ""}>
            <svg viewBox="0 0 24 24" aria-hidden="true">${p.icon}</svg><span>${esc(p.label)}</span>
          </a>`).join("")}
        </nav>`;
    }

    const footerHost = document.getElementById("chrome-footer");
    if (footerHost) {
      footerHost.innerHTML = `
        <footer class="colophon wrap">
          <p class="mast-small">Dicho vs. Hecho</p>
          <p>Fuentes: <a href="https://www.lamoncloa.gob.es" target="_blank" rel="noopener">La Moncloa</a>, <a href="https://www.boe.es/datosabiertos/" target="_blank" rel="noopener">datos abiertos del BOE</a>, <a href="https://www.ine.es" target="_blank" rel="noopener">INE</a>, <a href="https://ec.europa.eu/eurostat" target="_blank" rel="noopener">Eurostat</a>, <a href="https://infoelectoral.interior.gob.es/" target="_blank" rel="noopener">Ministerio del Interior</a> y <a href="https://www.poderjudicial.es/" target="_blank" rel="noopener">CGPJ</a>.</p>
          <p>Proyecto independiente sin afiliación partidista · <a href="https://github.com/markyy8/PoliTruths/issues/new/choose" target="_blank" rel="noopener">Avísanos</a> · <a href="https://github.com/markyy8/PoliTruths" target="_blank" rel="noopener">Código y datos abiertos</a> · <a href="https://github.com/markyy8/PoliTruths/blob/main/data/LICENSE.md" target="_blank" rel="noopener">CC BY 4.0</a></p>
        </footer>`;
    }

    initEdition();
    initSticky();
  }

  function initEdition() {
    const syncLabels = () => {
      const night = document.documentElement.dataset.theme === "night";
      const compact = window.innerWidth < 520;
      const b = $("#edition");
      const sb = $("#sticky-edition");
      if (b) b.textContent = night ? (compact ? "☀ Día" : "☀ Edición de día") : (compact ? "☾ Noche" : "☾ Edición de noche");
      if (sb) sb.textContent = night ? "☀ Día" : "☾ Noche";
    };
    const toggle = () => {
      const t = document.documentElement.dataset.theme === "night" ? "day" : "night";
      document.documentElement.dataset.theme = t;
      try { localStorage.setItem("edition", t); } catch (e) { /* private mode */ }
      const meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.content = t === "night" ? "#161513" : "#F4F0E6";
      syncLabels();
    };
    syncLabels();
    window.addEventListener("resize", syncLabels, { passive: true });
    $("#edition")?.addEventListener("click", toggle);
    $("#sticky-edition")?.addEventListener("click", toggle);
  }

  function initSticky() {
    const mast = $(".masthead");
    const bar = $("#sticky-bar");
    if (!mast || !bar) return;
    $("#to-top")?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(([entry]) => {
        const show = !entry.isIntersecting;
        bar.classList.toggle("visible", show);
        bar.setAttribute("aria-hidden", show ? "false" : "true");
      }, { threshold: 0 });
      io.observe(mast);
    }
  }

  function setUpdated(data) {
    const el = $("#updated");
    if (el && data?.generated_at) {
      el.textContent = `Datos actualizados: ${new Date(data.generated_at).toLocaleString("es-ES", { dateStyle: "long", timeStyle: "short" })}`;
    }
  }

  // ---- Government switcher ------------------------------------------------------
  function renderGovs(navEl, data, currentGov, onSelect, opts = {}) {
    if (!navEl || !data) return;
    const { includeAll = true, onlyWithPromises = false } = opts;
    const govs = [...data.governments].reverse().filter((g) => {
      if (!onlyWithPromises) return true;
      return g.projected || !g.end || data.promises.some((p) => p.government === g.id);
    });
    const btn = (id, label, n) =>
      `<button type="button" data-gov="${id}" aria-pressed="${(id || null) === currentGov}">${esc(label)}${n !== null ? `<small>${n}</small>` : ""}</button>`;
    navEl.innerHTML = govs.map((g) => {
      const suffix = g.projected ? " · en neg." : g.end ? ` (${g.start.slice(0, 4)}–${g.end.slice(0, 4)})` : " · en funciones";
      const n = data.promises.filter((p) => p.government === g.id).length;
      return btn(g.id, g.name + suffix, opts.hideCounts ? null : n);
    }).join("") + (includeAll ? btn("", "Todos", opts.hideCounts ? null : data.promises.length) : "");

    navEl.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      onSelect(b.dataset.gov || null);
    }));
  }

  // ---- Data helpers -------------------------------------------------------------
  const cache = {};
  function fetchJson(path) {
    if (!cache[path]) cache[path] = fetch(path, { cache: "no-cache" }).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status} for ${path}`);
      return r.json();
    });
    return cache[path];
  }
  const loadData = () => fetchJson("data/data.json");
  const loadHistory = () => fetchJson("data/history.json");
  const loadChronicle = () => fetchJson("data/chronicle.json");

  const govById = (data, id) => data.governments.find((g) => g.id === id) || null;
  const counts = (list) => Object.fromEntries(STATUS_ORDER.map((s) => [s, list.filter((p) => p.status === s).length]));
  const sortByStatus = (list) => [...list].sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));

  // ---- Economy date/value helpers ----------------------------------------------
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
  function periodYear(p) {
    const y = +p.slice(0, 4);
    if (/Q\d$/.test(p)) return y + (+p.slice(-1) - 0.5) / 4;
    if (/^\d{4}-\d{2}$/.test(p)) return y + (+p.slice(5) - 0.5) / 12;
    return y + 0.5;
  }
  const dateYear = (iso) => {
    const d = new Date(iso + "T12:00:00Z");
    return d.getUTCFullYear() + (d.getUTCMonth() + d.getUTCDate() / 31) / 12;
  };
  const valueAt = (series, date) => [...series].reverse().find(([p]) => periodBounds(p)[1] <= date);
  const latestBy = (series, date) => [...series].reverse().find(([p]) => periodBounds(p)[0] <= date);
  const fmtNum = (v, ind) => v.toLocaleString("es-ES", { minimumFractionDigits: ind.decimals, maximumFractionDigits: ind.decimals });
  function fmtDelta(d, ind) {
    const unit = ind.unit === "%" || ind.unit === "% PIB" ? " p.p." : ind.unit === "€/mes" ? " €" : ` ${ind.unit}`;
    const arrow = d > 0 ? "▲" : d < 0 ? "▼" : "=";
    return `${arrow} ${d > 0 ? "+" : d < 0 ? "−" : ""}${fmtNum(Math.abs(d), ind)}${unit}`;
  }
  function econWindow(data, govId) {
    const g = govById(data, govId), t = today();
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

  return {
    CORE, STATUS_ORDER, ICON, STAMP_TEXT, DISPLAY_AREAS,
    $, $$, esc, fmtDate, fmtMonth, fmtPeriod, pct, fill, plural, today,
    cleanTitle, joinEs, getParam, pageUrl, updateQuery,
    chip, swatch, stamp, topicArt, sourcePill, ornamentRule,
    showTip, hideTip, bindTips,
    initChrome, setUpdated, renderGovs,
    loadData, loadHistory, loadChronicle,
    govById, counts, sortByStatus,
    periodBounds, periodYear, dateYear, valueAt, latestBy, fmtNum, fmtDelta, econWindow, econPoints
  };
})();
