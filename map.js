// Sala II · Mapa de proyectos. Colombia por departamentos (map-geo.js). Al tocar una región la cámara se acerca,
// la región se pinta con su color, se eleva con sombra en su contorno, a sus lados salen dos insignias
// (map-icons.js) y encima aparece un mazo de cartas coleccionables, una por proyecto (map-data.js), que se
// voltean para ver la ficha técnica. Las fotos del mosaico se amplían en un visor a pantalla completa.
(() => {
  "use strict";
  const G = window.MAP_GEO, D = window.MAP_DATA, IC = window.MAP_ICONS || {}, PAIRS = window.MAP_ICON_PAIRS || {};
  if (!G || !D) return;

  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmt = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
  let O = { lang: () => "es", coarse: false, reduce: false };
  const L = () => O.lang(), U = () => D.ui[L()] || D.ui.es;

  /* ---------- datos derivados ---------- */
  const geo = c => c === "SAP" ? G.inset : G.dep[c];
  const BY = {};
  const PROJ = D.projects.map((p, i) => ({ ...p, i }));
  PROJ.forEach(p => { (BY[p.r] = BY[p.r] || []).push(p); p.code = p.r + "-" + BY[p.r].length; });
  let ods = null;                                   // filtro de ODS (número) o null = todos
  const list = c => (BY[c] || []).filter(p => ods == null || p.ods.includes(ods));
  const rname = c => D.regions[c].n[L()];
  const count = n => { const u = U(); return n === 0 ? u.c0 : n === 1 ? u.c1 : fmt(u.cn, { n }); };
  const num = v => { const es = L() === "es", [a, b] = String(v).split("."), A = a.replace(/\B(?=(\d{3})+(?!\d))/g, es ? "." : ","); return b ? A + (es ? "," : ".") + b : A; };
  const photos = p => Array.from({ length: p.ph }, (_, j) => `bdc-${p.code.toLowerCase()}-${j + 1}`);
  // tamaño pedido para cada foto del mosaico (el visor reutiliza la misma URL mientras carga la grande)
  const tileSrc = (seed, j, m) => j === 0 ? IMG(seed, 600, 420) : m === 2 ? IMG(seed, 600, 260) : IMG(seed, 280, 280);

  /* ---------- color de cada región ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const B = rgb(b); return "#" + rgb(a).map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const rgba = (h, a) => `rgba(${rgb(h).join(",")},${a})`;
  const pal = c => ({ c, c1: mix(c, "#ffffff", .32), c2: mix(c, "#05060c", .38), b1: mix("#f6d27c", c, .3), b3: mix(c, "#6b5bd6", .5) });
  const cardVars = c => { const P = pal(c); return `--c:${P.c};--c1:${P.c1};--b1:${P.b1};--b3:${P.b3}`; };

  /* ---------- formas de la carta (como las coleccionables: banda de color con una S) ---------- */
  const PI = Math.PI;
  const bez = (a, b, c, d, n) => Array.from({ length: n + 1 }, (_, k) => { const t = k / n, m = 1 - t; return [0, 1].map(i => m * m * m * a[i] + 3 * m * m * t * b[i] + 3 * m * t * t * c[i] + t * t * t * d[i]); });
  const arc = (cx, cy, rx, ry, a0, a1) => Array.from({ length: 6 }, (_, k) => { const a = a0 + (a1 - a0) * k / 5; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
  const poly = P => "polygon(" + P.map(([x, y]) => x.toFixed(2) + "% " + y.toFixed(2) + "%").join(",") + ")";
  // ventana de fotos: esquina superior derecha recortada en S donde la banda se ensancha
  const NOTCH = poly([...arc(2.8, 2.3, 2.8, 2.3, PI, PI * 1.5), ...arc(89.3, 2.3, 2.8, 2.3, PI * 1.5, PI * 2), ...bez([92.1, 48.3], [92.1, 52.5], [100, 52.5], [100, 56.8], 10), ...arc(97.2, 97.7, 2.8, 2.3, 0, PI / 2), ...arc(2.8, 97.7, 2.8, 2.3, PI / 2, PI)]);
  const NOTCH_D = "M2.8 0H89.3A2.8 2.3 0 0 1 92.1 2.3V48.3C92.1 52.5 100 52.5 100 56.8V97.7A2.8 2.3 0 0 1 97.2 100H2.8A2.8 2.3 0 0 1 0 97.7V2.3A2.8 2.3 0 0 1 2.8 0Z";
  const BAND_F = poly([[80.7, -1], [101, -1], [101, 101], [87, 101], ...bez([87, 42.6], [87, 39.7], [80.7, 39.7], [80.7, 36.8], 10)]);
  const BAND_B = poly([[-1, -1], [19.7, -1], ...bez([19.7, 40.1], [19.7, 42.6], [12.3, 42.6], [12.3, 45.1], 10), [12.3, 101], [-1, 101]]);
  const MARK = (() => { if (typeof SHAPES === "undefined") return ""; const s = SHAPES.find(x => !String(x.n).startsWith("outline")); return s ? `<svg viewBox="${s.vb}" aria-hidden="true">${s.i}</svg>` : ""; })();
  const TURN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12.5a7.5 7.5 0 1 1-2.2-5.8M19.6 3.6v4.2h-4.2"/></svg>';
  const LINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.2 4.2 0 0 0-6-6l-1.1 1.1M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.2 4.2 0 0 0 6 6l1.1-1.1"/></svg>';
  const XICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const ARW = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d ? "M9 5l7 7-7 7" : "M15 5l-7 7 7 7"}"/></svg>`;

  /* ---------- mapa de la página ---------- */
  let host, box, svg, pins, hov, hsh, hrg, tip, sel, sum, odsBar, hint, hovC = null;
  function regionPaths() {
    let s = "", i = 0;
    for (const c in G.dep) s += `<path class="rg" data-r="${c}" d="${G.dep[c].d}" style="--i:${i++}"/>`;
    const [x, y, w, h] = G.inset.box;
    return s + `<g class="ins"><rect class="ins-box" data-r="SAP" x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/><path class="rg" data-r="SAP" d="${G.inset.d}" style="--i:${i}"/></g>`;
  }
  function buildPage() {
    host = document.getElementById("mp"); if (!host) return false;
    const [x, y, w, h] = G.inset.box;
    host.innerHTML = `<p class="mp-sum" id="mpSum" aria-live="polite"></p>
      <div class="mp-ods" id="mpOds" role="toolbar"></div>
      <div class="mp-box" id="mpBox">
        <svg id="map" viewBox="0 0 ${G.w} ${G.h}" role="img">
          <defs>
            <linearGradient id="mpLand" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${G.w}" y2="${G.h}"><stop offset="0" stop-color="#1e2659"/><stop offset=".55" stop-color="#131943"/><stop offset="1" stop-color="#0b0f28"/></linearGradient>
            <filter id="mpSh" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10"/></filter>
          </defs>
          <g class="mp-regs">${regionPaths()}</g>
          <path class="mp-ol" pathLength="1" d="${G.outline}"/>
          <g class="mp-hov" aria-hidden="true"><path class="mp-hsh" filter="url(#mpSh)"/><path class="mp-hrg"/></g>
        </svg>
        <div class="mp-pins" id="mpPins"></div>
        <span class="mp-inl" id="mpInl" style="left:${(x / G.w * 100).toFixed(2)}%;width:${(w / G.w * 100).toFixed(2)}%;top:${((y + h) / G.h * 100 + .6).toFixed(2)}%"></span>
      </div>
      <div class="mp-tools"><p class="mp-hint" id="mpHint"></p><select id="mpSel" class="mp-sel"></select></div>`;
    box = $("#mpBox"); svg = $("#map"); pins = $("#mpPins"); sel = $("#mpSel"); sum = $("#mpSum"); odsBar = $("#mpOds"); hint = $("#mpHint");
    hov = $(".mp-hov", svg); hsh = $(".mp-hsh", svg); hrg = $(".mp-hrg", svg);
    tip = document.createElement("div"); tip.className = "mp-tip"; tip.setAttribute("aria-hidden", "true"); document.body.append(tip);

    svg.addEventListener("click", e => { const r = e.target.closest("[data-r]"); if (r) { setHover(null); open(r.dataset.r, null); } });
    svg.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const r = e.target.closest("[data-r]"); setHover(r ? r.dataset.r : null, e); });
    svg.addEventListener("pointerleave", () => setHover(null));
    pins.addEventListener("click", e => { const b = e.target.closest(".mp-pin"); if (b) { setHover(null); open(b.dataset.r, b); } });
    pins.addEventListener("pointerover", e => { const b = e.target.closest(".mp-pin"); if (b && e.pointerType === "mouse") setHover(b.dataset.r, e); });
    pins.addEventListener("pointerout", e => { if (e.pointerType === "mouse" && !e.relatedTarget?.closest?.("#map")) setHover(null); });
    sel.addEventListener("change", () => { const v = sel.value; if (v) { open(v, sel); sel.value = ""; } });
    odsBar.addEventListener("click", e => {
      const b = e.target.closest(".mp-o"); if (!b) return;
      ods = b.dataset.o ? +b.dataset.o : null; renderOds(); renderPins(); renderSum(); renderSel();
    });
    return true;
  }
  // escritorio: al pasar el puntero la región se pinta con su color y se levanta un poco
  function setHover(c, e) {
    if (c !== hovC) {
      hovC = c;
      if (c) {
        const d = geo(c).d; hsh.setAttribute("d", d); hrg.setAttribute("d", d);
        hov.style.setProperty("--rc", D.regions[c].c); hov.classList.remove("on"); void hov.getBoundingClientRect(); hov.classList.add("on");
        const n = list(c).length; tip.innerHTML = `<b>${esc(rname(c))}</b><span>${esc(count(n))}</span>`; tip.style.setProperty("--rc", D.regions[c].c);
      } else hov.classList.remove("on");
      tip.classList.toggle("on", !!c);
    }
    if (c && e) { tip.style.left = e.clientX + "px"; tip.style.top = e.clientY + "px"; }
  }
  function renderOds() {
    const l = L(), u = U(), used = [...new Set(PROJ.flatMap(p => p.ods))].sort((a, b) => a - b);
    odsBar.setAttribute("aria-label", u.ods_bar);
    odsBar.innerHTML = `<button type="button" class="mp-o all${ods == null ? " on" : ""}" aria-pressed="${ods == null}" data-o=""><span>${esc(u.all)}</span></button>` +
      used.map(o => `<button type="button" class="mp-o${ods === o ? " on" : ""}" aria-pressed="${ods === o}" data-o="${o}" style="--o:${D.ods[o].c}"><i>${o}</i><span>${esc(D.ods[o][l])}</span></button>`).join("");
  }
  function renderPins() {
    const keep = new Map($$(".mp-pin", pins).map(b => [b.dataset.r, b]));
    Object.keys(BY).forEach((c, k) => {
      let b = keep.get(c);
      if (!b) {
        const p = geo(c).p; b = document.createElement("button"); b.type = "button"; b.className = "mp-pin"; b.dataset.r = c;
        b.style.cssText = `left:${(p[0] / G.w * 100).toFixed(2)}%;top:${(p[1] / G.h * 100).toFixed(2)}%;--rc:${D.regions[c].c};--k:${k}`;
        b.innerHTML = "<b></b>"; pins.append(b);
      }
      const n = list(c).length;
      b.firstChild.textContent = n; b.classList.toggle("off", n === 0); b.tabIndex = n ? 0 : -1;
      b.setAttribute("aria-label", rname(c) + ": " + count(n));
    });
  }
  function renderSum() {
    const u = U(), regs = Object.keys(BY).filter(c => list(c).length), n = regs.reduce((a, c) => a + list(c).length, 0);
    sum.textContent = fmt(u.sum, { p: n, r: regs.length }) + (ods != null ? " · ODS " + ods : "");
  }
  function renderSel() {
    const u = U(), l = L(), codes = Object.keys(D.regions).sort((a, b) => rname(a).localeCompare(rname(b), l));
    sel.setAttribute("aria-label", u.go);
    sel.innerHTML = `<option value="">${esc(u.go)}</option>` + codes.map(c => { const n = list(c).length; return `<option value="${c}">${esc(rname(c))}${n ? " · " + n : ""}</option>`; }).join("");
  }
  function renderPageText() {
    const u = U();
    hint.textContent = O.coarse ? u.hint_t : u.hint_m;
    svg.setAttribute("aria-label", u.map_a);
    $("#mpInl").textContent = u.inset;
    renderOds(); renderPins(); renderSum(); renderSel();
  }

  /* ---------- foco: la región elevada, sus insignias y el mazo de cartas ---------- */
  let F = null, cur = null, deckI = 0, seq = 0;
  const GAP = 14;
  function buildFocus() {
    const f = document.createElement("div");
    f.className = "mf"; f.hidden = true;
    f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-labelledby", "mfName");
    f.style.cssText = `--notch:${NOTCH};--bandF:${BAND_F};--bandB:${BAND_B}`;
    f.innerHTML = `<div class="mf-bd"></div><i class="mf-glow"></i>
      <div class="mf-cam"><svg class="mf-map" viewBox="0 0 ${G.w} ${G.h}" aria-hidden="true">
        <defs>
          <linearGradient id="mfLand" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${G.w}" y2="${G.h}"><stop offset="0" stop-color="#1e2659"/><stop offset=".55" stop-color="#131943"/><stop offset="1" stop-color="#0b0f28"/></linearGradient>
          <linearGradient id="mfPaint" x1="0" y1="0" x2=".85" y2="1"><stop offset="0"/><stop offset=".5"/><stop offset="1"/></linearGradient>
          <filter id="mfSh" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
          <linearGradient id="mfIri" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe3ff"/><stop offset=".35" stop-color="#f4c6ec"/><stop offset=".65" stop-color="#fff0c8"/><stop offset="1" stop-color="#c6d3ff"/></linearGradient>
        </defs>
        <g class="mf-base">${regionPaths()}</g>
        <path class="mf-sh" filter="url(#mfSh)"/>
        <g class="mf-up"><path class="mf-rg" fill="url(#mfPaint)"/><path class="mf-rim"/></g>
      </svg></div>
      <header class="mf-top"><div class="mf-tt"><p class="mf-motif"></p><h2 class="mf-name" id="mfName"></h2><p class="mf-count"></p></div>
        <button class="mf-x" type="button">${XICON}</button></header>
      <div class="mf-badges"></div>
      <section class="mf-deck">
        <div class="mf-track"></div>
        <div class="mf-nav"><button class="mf-arw prev" type="button">${ARW(0)}</button><div class="mf-dots"></div><button class="mf-arw next" type="button">${ARW(1)}</button></div>
        <div class="mf-note"><p class="mf-q"></p><a class="mf-cta" href="#/escucha"></a></div>
      </section>
      <div class="mf-view" hidden>
        <div class="mf-vstrip"></div>
        <div class="mf-vbar"><p class="mf-vcap"></p><span class="mf-vn"></span></div>
        <button class="mf-vx" type="button">${XICON}</button>
        <button class="mf-va prev" type="button">${ARW(0)}</button><button class="mf-va next" type="button">${ARW(1)}</button>
      </div>`;
    document.body.append(f);
    F = {
      root: f, bd: $(".mf-bd", f), glow: $(".mf-glow", f), cam: $(".mf-cam", f), svg: $(".mf-map", f),
      sh: $(".mf-sh", f), up: $(".mf-up", f), rg: $(".mf-rg", f), rim: $(".mf-rim", f), stops: $$("#mfPaint stop", f), blur: $("#mfSh feGaussianBlur", f),
      top: $(".mf-top", f), motif: $(".mf-motif", f), name: $(".mf-name", f), count: $(".mf-count", f), x: $(".mf-x", f),
      badges: $(".mf-badges", f), deck: $(".mf-deck", f), track: $(".mf-track", f), dots: $(".mf-dots", f),
      prev: $(".mf-arw.prev", f), next: $(".mf-arw.next", f), note: $(".mf-note", f), q: $(".mf-q", f), cta: $(".mf-cta", f),
      view: $(".mf-view", f), vstrip: $(".mf-vstrip", f), vcap: $(".mf-vcap", f), vn: $(".mf-vn", f),
      items: [], tq: 0, vq: 0
    };
    f.addEventListener("click", onFocusClick);
    F.badges.addEventListener("animationend", e => { const b = e.target.closest(".mf-bdg"); if (b && e.animationName === "bdgWig") b.classList.remove("wig"); });
    F.track.addEventListener("scroll", () => { if (!F.tq) F.tq = requestAnimationFrame(tilt); }, { passive: true });
    F.vstrip.addEventListener("scroll", () => { if (!F.vq) F.vq = requestAnimationFrame(vsync); }, { passive: true });
    F.cta.addEventListener("click", e => { e.preventDefault(); const p = F.items[deckI]; if (p) toListen({ tree: "mangle", ctx: { kind: "project", code: p.code, name: p.name, sub: p.i % U().qs.length } }); });
  }
  function onFocusClick(e) {
    const t = e.target;
    if (t.closest(".mf-view")) return onViewClick(e);
    if (t.closest(".mf-x")) return close();
    if (t.closest(".mf-deck")) return onDeckClick(e);
    if (t.closest(".mf-bdg")) { const b = t.closest(".mf-bdg"); b.classList.remove("wig"); void b.offsetWidth; b.classList.add("wig"); return; }
    if (t.closest(".mf-top") || t.closest(".mf-up")) return;
    const r = t.closest("[data-r]");
    if (r) { if (r.dataset.r !== cur) open(r.dataset.r); return; }
    close();
  }

  // reparto de la pantalla: escenario (región + insignias) y mazo (abajo en vertical, a la derecha en horizontal)
  function lay() {
    const W = innerWidth, H = innerHeight, horiz = W > H * 1.08 && W >= 640;
    const navH = 34, gap = 12, topH = Math.max(64, F.top.offsetHeight + 4);
    let cw, ch, deck, stage, short;
    if (!horiz) {
      short = H < 700;
      const noteH = short ? 0 : 60, maxDeck = Math.max(H * .58, H - topH - 220);
      ch = Math.min(Math.min(W * .74, 330) * 1.4, maxDeck - noteH - navH - gap * 2); cw = ch / 1.4;
      const dh = ch + noteH + navH + gap * 2;
      deck = { x: 0, y: H - dh, w: W, h: dh }; stage = { x: 0, y: topH, w: W, h: H - dh - topH };
    } else {
      short = H < 560;
      const noteH = short ? 0 : 60, dw = clamp(W * .44, 330, 600), top = 58;
      ch = Math.min(H - top - noteH - navH - gap * 3, 540); cw = ch / 1.4;
      if (cw > dw - 48) { cw = dw - 48; ch = cw * 1.4; }
      const dh = ch + noteH + navH + gap * 3;
      deck = { x: W - dw, y: Math.max(top, top + (H - top - dh) / 2), w: dw, h: dh };
      stage = { x: 0, y: topH, w: W - dw, h: H - topH - 12 };
    }
    cw = Math.round(cw);
    const bs = Math.round(clamp(Math.min(stage.w, stage.h * 1.5) * .18, 54, 100));
    return { W, H, horiz, short, cw, ch: Math.round(cw * 1.4), deck, stage, bs };
  }
  // cámara: escala y desplazamiento para centrar la región en el escenario, dejando sitio a las insignias
  function camFor(c, Lo) {
    const b = geo(c).b, k = F.k, bw = b[2] - b[0], bh = b[3] - b[1], cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2, st = Lo.stage;
    const capH = 30, aw = st.w - 2 * (Lo.bs + 22) - 12, ah = st.h - capH - 24;
    // en pantallas grandes la región no crece sin límite: sigue siendo la protagonista y deja aire a las insignias
    const cap = Math.max(240, Math.min(st.w * .5, st.h * .66, 440));
    const fit = Math.min(aw * .94 / (k * bw), ah * .86 / (k * bh), cap / (k * Math.max(bw, bh)));
    const s = clamp(fit, .45, 4.2), ls = clamp(fit / s, 1.05, 1.75), u = k * s;
    const X = st.x + st.w / 2, Y = st.y + (st.h - capH) / 2 + 6, liftPx = Lo.horiz ? 12 : 9;
    return { s, ls, u, X, Y, liftPx, tx: X - F.r0.x - s * k * cx, ty: Y - F.r0.y - s * k * cy, hw: u * bw * ls / 2, hh: u * bh * ls / 2 };
  }
  function applyCam(animate) {
    const C = F.c, sv = F.svg.style;
    F.cam.style.transition = animate && !O.reduce ? "transform .8s cubic-bezier(.22,.8,.24,1)" : "none";
    F.cam.style.transform = `translate(${C.tx.toFixed(1)}px,${C.ty.toFixed(1)}px) scale(${C.s.toFixed(4)})`;
    sv.setProperty("--lu", (-C.liftPx / C.u).toFixed(2) + "px"); sv.setProperty("--ls", C.ls.toFixed(3));
    sv.setProperty("--su", (C.liftPx * .5 / C.u).toFixed(2) + "px");
    F.blur.setAttribute("stdDeviation", (7.5 / (C.u * C.ls)).toFixed(2));
    F.glow.style.left = C.X + "px"; F.glow.style.top = (C.Y - C.liftPx) + "px";
  }
  function paintLift(c) {
    const d = geo(c).d, P = pal(D.regions[c].c);
    [F.sh, F.rg, F.rim].forEach(n => n.setAttribute("d", d));
    F.stops[0].setAttribute("stop-color", P.c1); F.stops[1].setAttribute("stop-color", P.c); F.stops[2].setAttribute("stop-color", P.c2);
    $$("[data-r]", F.svg).forEach(n => n.classList.toggle("sel", n.dataset.r === c));
    F.glow.style.background = `radial-gradient(closest-side,${rgba(P.c, .36)},${rgba(P.c, .12)} 55%,transparent)`;
    F.root.style.setProperty("--rc", P.c); F.root.style.setProperty("--rc1", P.c1);
  }
  function renderHead() {
    const R = D.regions[cur], n = list(cur).length;
    F.motif.textContent = R.m[L()]; F.name.textContent = rname(cur);
    F.count.textContent = count(n) + (ods != null ? " · ODS " + ods : "");
    F.x.setAttribute("aria-label", U().close);
    F.prev.setAttribute("aria-label", U().prev); F.next.setAttribute("aria-label", U().next);
    $(".mf-vx", F.root).setAttribute("aria-label", U().close);
  }

  /* insignias a los lados de la región */
  function renderBadges(c, show) {
    const R = D.regions[c], l = L();
    F.badges.innerHTML = (PAIRS[c] || []).map((k, j) => {
      const nm = D.icons[k] ? D.icons[k][l] : k;
      return `<figure class="mf-bdg ${j ? "r" : "l"}${show ? " in" : ""}" style="--rc:${R.c};--j:${j}"><div class="mf-bi"><svg class="st" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46"/></svg><svg class="ic" viewBox="0 0 48 48" role="img" aria-label="${esc(nm)}">${IC[k] || ""}</svg></div><figcaption>${esc(nm)}</figcaption></figure>`;
    }).join("");
    placeBadges();
  }
  function placeBadges() {
    const C = F.c, st = F.lay.stage, bs = F.lay.bs, cap = 34;
    const y0 = C.Y - C.liftPx, dy = Math.min(C.hh * .32, bs * .5);
    const half = bs / 2 + 12;   // medio ancho del rótulo (max-width: insignia + 24px; los largos pasan a dos líneas)
    const minX = st.x + half + 6, maxX = st.x + st.w - half - 6, minY = st.y + bs / 2 + 4, maxY = st.y + st.h - bs / 2 - cap;
    const pos = [[C.X - C.hw - 18 - bs / 2, y0 - dy], [C.X + C.hw + 18 + bs / 2, y0 + dy]].map(([x, y]) => [clamp(x, minX, maxX), clamp(y, minY, Math.max(minY, maxY))]);
    $$(".mf-bdg", F.badges).forEach((b, j) => {
      const [x, y] = pos[j];
      b.style.left = x + "px"; b.style.top = y + "px"; b.style.setProperty("--bs", bs + "px");
      b.style.setProperty("--fx", (C.X - x).toFixed(0) + "px"); b.style.setProperty("--fy", (y0 - y).toFixed(0) + "px");
    });
  }

  /* cartas */
  function cardHTML(p, i) {
    const l = L(), u = U(), ph = photos(p), shown = ph.slice(0, 4), m = shown.length, extra = ph.length - m, name = esc(p.name[l]);
    const tiles = shown.map((s, j) => `<button class="wc-ph" type="button" data-ph="${j}" aria-label="${esc(u.zoom + " · " + fmt(u.photo, { i: j + 1, n: ph.length }))}"><img src="${tileSrc(s, j, m)}" alt="" decoding="async" onload="this.classList.add('ok')">${j === m - 1 && extra > 0 ? `<b class="wc-more">${fmt(u.more, { n: extra })}</b>` : ""}</button>`).join("");
    const odsL = p.ods.map(o => `<li style="--o:${D.ods[o].c}" title="${esc("ODS " + o + " · " + D.ods[o][l])}">${o}</li>`).join("");
    return `<article class="wc" data-i="${i}" style="${cardVars(D.regions[p.r].c)}" aria-label="${name}">
      <div class="wc-deal" style="--d:${i}"><div class="wc-in">
        <div class="wc-face wc-front">
          <i class="wc-band"></i><span class="wc-brand">${MARK}<b>${esc(u.band)}</b></span>
          <div class="wc-photo wc-m${m}">${tiles}</div>
          <svg class="wc-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${NOTCH_D}"/></svg>
          <ul class="wc-ods" aria-label="ODS">${odsL}</ul>
          <div class="wc-cap"><h3 class="wc-name">${name}</h3><p class="wc-where">${esc(p.city)} · ${p.year}</p></div>
          <button class="wc-turn" type="button" aria-label="${esc(u.flip)}">${TURN}</button>
        </div>
        <div class="wc-face wc-back" aria-hidden="true">
          <i class="wc-band"></i><span class="wc-vt">${esc(u.tech)}</span><span class="wc-code">${p.code}</span>
          <div class="wc-sheet">
            <h3 class="wc-bname">${name}</h3><i class="wc-rule"></i>
            <dl>
              <div><dt>${esc(u.problem)}</dt><dd>${esc(p.problem[l])}</dd></div>
              <div><dt>${esc(u.acts)}</dt><dd><ul>${p.acts[l].map(a => `<li>${esc(a)}</li>`).join("")}</ul></dd></div>
              <div><dt>${esc(u.impact)}</dt><dd class="wc-stats">${p.impact.map(s => `<span><b>${num(s.n)}${esc(s.u || "")}</b><small>${esc(s.l[l])}</small></span>`).join("")}</dd></div>
              <div><dt>${esc(u.people)}</dt><dd>${esc(p.people[l])}</dd></div>
              <div><dt>${esc(u.link)}</dt><dd class="wc-link">${LINK}<span>${esc(p.link)}</span></dd></div>
            </dl>
            <p class="wc-fine">${esc(u.sample)} · ${esc(p.city)} · ${p.year}</p>
          </div>
          <button class="wc-turn" type="button" tabindex="-1" aria-label="${esc(u.unflip)}">${TURN}</button>
        </div>
      </div></div>
    </article>`;
  }
  // carta vacía: región sin proyectos (invita a proponer uno) o ninguno con el ODS del filtro
  function voidCard(kind) {
    const u = U(), r = rname(cur), none = kind === "none";
    const t = none ? fmt(u.none_t, { r, n: ods }) : fmt(u.empty_t, { r });
    const cta = none ? `<button class="wc-cta" type="button" data-act="all">${esc(u.none_cta)}</button>` : `<a class="wc-cta" href="#/escucha" data-act="propose">${esc(u.empty_cta)}</a>`;
    return `<article class="wc wc-void" data-i="0" style="${cardVars(D.regions[cur].c)}" aria-label="${esc(t)}">
      <div class="wc-deal" style="--d:0"><div class="wc-in"><div class="wc-face wc-front">
        <i class="wc-band"></i><span class="wc-brand">${MARK}<b>${esc(u.band)}</b></span>
        <div class="wc-photo wc-empty"><span class="wc-plus"${none ? ` style="--o:${D.ods[ods].c}"` : ""}>${none ? ods : "+"}</span><p>${esc(t)}</p></div>
        <svg class="wc-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${NOTCH_D}"/></svg>
        <div class="wc-cap">${none ? "" : `<p class="wc-where">${esc(u.empty_p)}</p>`}${cta}</div>
      </div></div></div>
    </article>`;
  }
  function renderDeck(keep) {
    const u = U();
    F.items = list(cur);
    const n = F.items.length;
    F.track.innerHTML = n ? F.items.map(cardHTML).join("") : voidCard((BY[cur] || []).length && ods != null ? "none" : "empty");
    deckI = clamp(keep || 0, 0, Math.max(0, n - 1));
    F.dots.innerHTML = n > 1 ? F.items.map((p, i) => `<button class="mf-dot" type="button" data-i="${i}" aria-label="${esc(fmt(u.card, { i: i + 1, n }))}"></button>`).join("") : "";
    F.deck.classList.toggle("solo", n < 2); F.deck.classList.toggle("none", !n);
    sizeDeck(); fitCards();
    F.track.scrollLeft = deckI * (F.lay.cw + GAP);
    tilt(); syncDeck();
  }
  function sizeDeck() {
    const Lo = F.lay, d = Lo.deck, r = F.root.style;
    Object.assign(F.deck.style, { left: d.x + "px", top: d.y + "px", width: d.w + "px", height: d.h + "px" });
    r.setProperty("--cw", Lo.cw + "px"); r.setProperty("--ch", Lo.ch + "px"); r.setProperty("--fz", (Lo.cw / 21).toFixed(2) + "px");
    F.track.style.paddingInline = Math.max(12, (d.w - Lo.cw) / 2) + "px";
    F.root.classList.toggle("short", Lo.short); F.root.classList.toggle("horiz", Lo.horiz);
  }
  // los nombres caben en dos líneas y la ficha en el dorso sin desbordar: se reduce la letra si hace falta
  const lines = el => Math.round(el.offsetHeight / (parseFloat(getComputedStyle(el).fontSize) * .94));
  function fitCards() {
    $$(".wc", F.track).forEach(c => {
      const n = $(".wc-name", c);
      if (n) { n.style.fontSize = ""; for (let s = 1; lines(n) > 2 && s > .6; ) { s -= .06; n.style.fontSize = (2.1 * s).toFixed(3) + "em"; } }
      const sh = $(".wc-sheet", c);
      if (sh) { sh.style.fontSize = ""; for (let s = 1; sh.scrollHeight > sh.clientHeight + 1 && s > .72; ) { s -= .03; sh.style.fontSize = s.toFixed(2) + "em"; } }
    });
  }
  // las vecinas se inclinan y se encogen: un abanico de cartas
  function tilt() {
    F.tq = 0;
    const step = F.lay.cw + GAP, f = F.track.scrollLeft / step;
    $$(".wc", F.track).forEach((c, i) => {
      const d = i - f, a = Math.min(Math.abs(d), 1.4);
      c.style.transform = `translateY(${(a * 18).toFixed(1)}px) rotate(${(clamp(d, -1.4, 1.4) * 5).toFixed(2)}deg) scale(${(1 - Math.min(a, 1) * .09).toFixed(3)})`;
      c.style.opacity = (1 - Math.min(a, 2) * .28).toFixed(2);
    });
    const i = clamp(Math.round(f), 0, Math.max(0, F.items.length - 1));
    if (i !== deckI) { deckI = i; syncDeck(); }
  }
  function syncDeck() {
    const u = U(), p = F.items[deckI];
    $$(".mf-dot", F.dots).forEach((b, i) => { b.classList.toggle("on", i === deckI); i === deckI ? b.setAttribute("aria-current", "true") : b.removeAttribute("aria-current"); });
    $$(".wc", F.track).forEach((c, i) => c.classList.toggle("on", i === deckI));
    F.note.hidden = !p;
    if (p) { F.q.textContent = u.qs[p.i % u.qs.length]; F.cta.textContent = u.note; }
    F.prev.disabled = deckI <= 0; F.next.disabled = deckI >= F.items.length - 1;
  }
  function go(i) {
    const n = F.items.length; if (n < 2) return;
    F.track.scrollTo({ left: clamp(i, 0, n - 1) * (F.lay.cw + GAP), behavior: O.reduce ? "auto" : "smooth" });
  }
  function flip(card, on) {
    const f = on ?? !card.classList.contains("flip");
    card.classList.toggle("flip", f);
    const fr = $(".wc-front", card), bk = $(".wc-back", card);
    fr.setAttribute("aria-hidden", f); bk.setAttribute("aria-hidden", !f);
    $$("button", fr).forEach(b => b.tabIndex = f ? -1 : 0); $$("button", bk).forEach(b => b.tabIndex = f ? 0 : -1);
    const t = $(f ? ".wc-back .wc-turn" : ".wc-front .wc-turn", card);
    if (t && card.contains(document.activeElement)) t.focus({ preventScroll: true });
  }
  function onDeckClick(e) {
    const t = e.target;
    if (t.closest(".mf-arw")) return go(deckI + (t.closest(".prev") ? -1 : 1));
    const dot = t.closest(".mf-dot"); if (dot) return go(+dot.dataset.i);
    const act = t.closest("[data-act]");
    if (act) {
      e.preventDefault();
      if (act.dataset.act === "all") { ods = null; renderOds(); renderPins(); renderSum(); renderSel(); renderHead(); renderDeck(0); F.root.classList.add("deal"); }
      else toListen({ tree: "mangle", ctx: { kind: "propose", region: cur, rname: D.regions[cur].n } });
      return;
    }
    const card = t.closest(".wc"); if (!card || card.classList.contains("wc-void")) return;
    const i = +card.dataset.i;
    if (i !== deckI) return go(i);
    const ph = t.closest(".wc-ph");
    if (ph && !card.classList.contains("flip")) return openViewer(F.items[i], +ph.dataset.ph, ph);
    flip(card);
  }
  // nota del visitante: va a Colombia escucha y abre el canto del manglar (el árbol de los proyectos) con el proyecto o la región
  function toListen(req) {
    if (window.LST) LST.compose(req);
    close(true); location.hash = "#/escucha";
  }

  /* abrir, cambiar y cerrar */
  function open(c, from) {
    if (!D.regions[c]) return;
    if (!F) buildFocus();
    const first = !cur, my = ++seq;
    if (first) {
      F.from = from || document.activeElement;
      const r = svg.getBoundingClientRect();
      F.r0 = { x: r.left, y: r.top, w: r.width, h: r.height }; F.k = r.width / G.w;
      Object.assign(F.cam.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", transition: "none", transform: "none" });
      F.root.hidden = false; lock(true);
      F.root.classList.remove("on", "up", "deal", "out", "sw"); void F.root.offsetWidth;
      F.root.classList.add("on"); box.classList.add("mf-hide");
    } else {
      F.root.classList.remove("deal"); F.root.classList.add("sw");
      $$(".mf-bdg", F.badges).forEach(b => b.classList.remove("in"));
    }
    cur = c; renderHead();
    F.lay = lay(); F.c = camFor(c, F.lay); applyCam(true);
    const swap = () => {
      if (my !== seq) return;
      F.svg.classList.add("nt"); F.root.classList.remove("up", "sw"); void F.svg.getBoundingClientRect(); F.svg.classList.remove("nt");
      paintLift(c); renderBadges(c, false); renderDeck(0);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (my !== seq) return;
        F.root.classList.add("up", "deal");
        $$(".mf-bdg", F.badges).forEach(b => b.classList.add("in"));
      }));
    };
    if (O.reduce) swap(); else setTimeout(swap, first ? 280 : 260);
    if (first) setTimeout(() => { if (my === seq && cur) F.x.focus({ preventScroll: true }); }, 60);
  }
  function close(instant) {
    if (!cur) return;
    const my = ++seq; cur = null; closeViewer(true);
    F.root.classList.remove("up", "deal", "sw");
    $$(".mf-bdg", F.badges).forEach(b => b.classList.remove("in"));
    const done = () => {
      if (my !== seq) return;
      F.root.hidden = true; F.root.classList.remove("on", "out"); F.badges.innerHTML = ""; F.track.innerHTML = ""; F.items = [];
      lock(false); box.classList.remove("mf-hide");
      if (!instant && F.from && F.from.isConnected && F.from.focus) F.from.focus({ preventScroll: true });
    };
    if (instant || O.reduce) return done();
    const r = svg.getBoundingClientRect();   // el mapa de la página pudo moverse (giro o cambio de tamaño)
    F.cam.style.transition = "transform .6s cubic-bezier(.4,0,.2,1)";
    F.cam.style.transform = `translate(${(r.left - F.r0.x).toFixed(1)}px,${(r.top - F.r0.y).toFixed(1)}px) scale(${(r.width / F.r0.w).toFixed(4)})`;
    F.root.classList.add("out");
    setTimeout(done, 620);
  }
  function lock(on) {
    document.documentElement.classList.toggle("mf-lock", on);
    ["app", "nav", "tabs"].forEach(id => { const n = document.getElementById(id); if (n) n.inert = on; });
    if (tip) tip.classList.remove("on");
  }

  /* visor de fotos a pantalla completa (se desliza entre las fotos del proyecto) */
  // marco 4:3 donde queda la foto dentro de la tira del visor
  function vBox() {
    const r = F.vstrip.getBoundingClientRect(), w = Math.min(r.width - 32, r.height * 4 / 3), h = w * .75;
    return { x: r.left + (r.width - w) / 2, y: r.top + (r.height - h) / 2, w, h };
  }
  function openViewer(p, j, tile) {
    const u = U(), ph = photos(p), m = Math.min(ph.length, 4);
    F.vp = p;
    F.vstrip.innerHTML = ph.map((s, k) => `<figure class="mf-vs">${k < m ? `<img class="lo" src="${tileSrc(s, k, m)}" alt="">` : ""}<img class="hi" src="${IMG(s, 1200, 900)}" alt="${esc(fmt(u.photo, { i: k + 1, n: ph.length }))}" decoding="async" onload="this.classList.add('ok')"></figure>`).join("");
    F.vcap.textContent = p.name[L()] + " · " + p.city;
    F.view.hidden = false; F.view.classList.remove("in");
    F.view.style.setProperty("--iw", vBox().w + "px");
    F.vstrip.scrollLeft = j * F.vstrip.clientWidth;
    $(".mf-va.prev", F.view).setAttribute("aria-label", u.prev.replace(/carta|card/i, "")); $(".mf-va.next", F.view).setAttribute("aria-label", u.next.replace(/carta|card/i, ""));
    if (tile && !O.reduce) {
      const r = tile.getBoundingClientRect(), b = vBox(), g = document.createElement("img");
      g.className = "mf-ghost"; g.src = $("img", tile).src; g.alt = "";
      Object.assign(g.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
      F.view.append(g); F.view.classList.add("fly"); void g.offsetWidth;
      Object.assign(g.style, { left: b.x + "px", top: b.y + "px", width: b.w + "px", height: b.h + "px", borderRadius: "14px" });
      setTimeout(() => { g.remove(); F.view.classList.remove("fly"); }, 440);
    }
    requestAnimationFrame(() => F.view.classList.add("in"));
    vsync(); setTimeout(() => $(".mf-vx", F.view).focus({ preventScroll: true }), 30);
  }
  function vsync() {
    F.vq = 0; if (F.view.hidden) return;
    const n = F.vstrip.children.length, i = clamp(Math.round(F.vstrip.scrollLeft / Math.max(1, F.vstrip.clientWidth)), 0, n - 1);
    F.vi = i; F.vn.textContent = `${i + 1} / ${n}`;
    $(".mf-va.prev", F.view).disabled = i <= 0; $(".mf-va.next", F.view).disabled = i >= n - 1;
  }
  function vgo(d) { F.vstrip.scrollTo({ left: clamp((F.vi || 0) + d, 0, F.vstrip.children.length - 1) * F.vstrip.clientWidth, behavior: O.reduce ? "auto" : "smooth" }); }
  function onViewClick(e) {
    const t = e.target;
    if (t.closest(".mf-vx")) return closeViewer();
    if (t.closest(".mf-va")) return vgo(t.closest(".prev") ? -1 : 1);
    if (!t.closest("img")) closeViewer();
  }
  function closeViewer(instant) {
    if (!F || F.view.hidden) return;
    F.view.classList.remove("in", "fly"); $$(".mf-ghost", F.view).forEach(g => g.remove());
    const done = () => { F.view.hidden = true; F.vstrip.innerHTML = ""; };
    if (instant || O.reduce) done(); else setTimeout(done, 300);
    if (!instant) { const c = $(`.wc[data-i="${deckI}"] .wc-front .wc-turn`, F.track); if (c) c.focus({ preventScroll: true }); }
  }

  /* teclado: Escape cierra, flechas cambian de carta o de foto, Tab no sale del diálogo */
  document.addEventListener("keydown", e => {
    if (!cur || !F) return;
    if (!F.view.hidden) {
      if (e.key === "Escape") { e.preventDefault(); closeViewer(); }
      else if (e.key === "ArrowRight") vgo(1); else if (e.key === "ArrowLeft") vgo(-1);
      else if (e.key === "Tab") trap(e, F.view);
      return;
    }
    if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); go(deckI + 1); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); go(deckI - 1); }
    else if (e.key === "Tab") trap(e, F.root);
  });
  function trap(e, root) {
    const f = $$("button:not([disabled]),a[href]", root).filter(n => n.tabIndex >= 0 && n.getClientRects().length && !n.closest("[hidden],[aria-hidden='true']") && (root !== F.root || !n.closest(".mf-view")));
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (!root.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
    else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  addEventListener("resize", () => {
    if (!cur || !F) return;
    clearTimeout(F.rt);
    F.rt = setTimeout(() => {
      if (!cur) return;
      F.lay = lay(); F.c = camFor(cur, F.lay); applyCam(false); placeBadges(); sizeDeck(); fitCards();
      F.track.scrollLeft = deckI * (F.lay.cw + GAP); tilt();
      if (!F.view.hidden) { F.view.style.setProperty("--iw", vBox().w + "px"); F.vstrip.scrollLeft = (F.vi || 0) * F.vstrip.clientWidth; }
    }, 140);
  });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (cur && F) fitCards(); });

  /* ---------- interfaz pública ---------- */
  function setLang() {
    if (!host) return;
    renderPageText();
    if (cur && F) {
      const keep = deckI; renderHead(); F.lay = lay(); F.c = camFor(cur, F.lay); applyCam(false);
      renderBadges(cur, true); renderDeck(keep);
    }
  }
  window.MAP = {
    init(o) { O = Object.assign(O, o); if (buildPage()) renderPageText(); },
    setLang,
    enter() { if (box) requestAnimationFrame(() => box.classList.add("in")); },
    leave() { close(true); setHover(null); },
    open, close,
    state: () => ({ cur, deckI, ods, n: F ? F.items.length : 0, view: !!(F && !F.view.hidden) })
  };
})();
