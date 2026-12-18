/* Línea de tiempo vertical: línea central arrastrable, eras, eventos con fecha conectados a la línea,
   fondos por época que se funden y fotos sin fecha exacta que aparecen enmarcadas "colgadas de la pared". */
(() => {
  "use strict";
  const D = window.TL_DATA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sstep = t => t * t * (3 - 2 * t);
  const NOW = D.now;
  const ROMAN = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];
  const pic = (id, w, h) => `https://picsum.photos/id/${id}/${w}/${h}`;

  // proporciones y tamaños de las fotos con marco (ancho total del marco, en px, en escritorio)
  const AR = { p: .75, l: 4 / 3, s: 1, w: 16 / 9 };
  const SIZE = { p: [130, 190], l: [190, 270], s: [150, 215], w: [240, 330] };
  const THUMB = { p: [480, 640], l: [640, 480], s: [560, 560], w: [768, 432] };
  const BIG = { p: [900, 1200], l: [1200, 900], s: [1100, 1100], w: [1280, 720] };
  // estilos de marco; ar = proporciones que admite; bw = grosor del marco; ex = espacio extra abajo (placa/polaroid)
  const FRAMES = [
    { c: "gold", ar: "plsw", bw: 10, ex: 0 }, { c: "silver", ar: "plsw", bw: 9, ex: 0 }, { c: "wood", ar: "plsw", bw: 13, ex: 0 },
    { c: "polaroid", ar: "psl", bw: 8, ex: 20 }, { c: "arch", ar: "p", bw: 10, ex: 0 }, { c: "oval", ar: "psl", bw: 9, ex: 0 },
    { c: "slim", ar: "plsw", bw: 14, ex: 0 }, { c: "brass", ar: "lw", bw: 12, ex: 26 }
  ];
  // tono de revelado según la época (las fotos viejas se ven viejas)
  const toneOf = y => y < 1950 ? "sepia" : y < 1970 ? "bw" : y < 1990 ? "warm" : y < 2005 ? "fade" : "none";

  // ---- datos preparados ----
  const eras = D.eras.map((e, i) => ({ ...e, i }));
  const eraOfYear = y => Math.max(0, eras.findIndex(e => y >= e.from && y <= e.to));
  const events = D.events.map(e => ({ ...e, date: e.y + ((e.m || 1) - 1) / 12 + ((e.d || 1) - 1) / 372 }))
    .sort((a, b) => a.date - b.date).map((e, i) => ({ ...e, i, era: eraOfYear(e.y), r: false }));
  // cada foto sin fecha pertenece a UNA época (la de la mitad de su periodo): es la que se colecciona en la columna de la izquierda
  const photos = D.photos.map((p, i) => ({ ...p, i, id: "p" + i, era: eraOfYear(Math.round((p.from + p.to) / 2)) }));

  // ---- estado ----
  let C = null, built = false, active = false, inView = false;
  const E = {};
  const G = { W: 0, lastW: 0, mobile: false, cx: 0, g: 0, cw: 0, k: 1, maxLive: 5, navH: 0, barH: 0, tabH: 0, playY: 0, worldTop: 0, sy: 0, vh: 0, obst: [], heads: [], topInset: 0, botInset: 0, gut: 28, cover: false };
  let CP = [], live = [], curYear = eras[0].from, lastYear = null, lastEra = -1, rafId = 0, spTimer = 0, mvTimer = 0, lastFlip = 0, lastClean = 0;
  const shown = new Map();
  let recentStyles = [];
  const hint = { shown: false, done: false, y0: 0 };
  const lb = { open: false, list: [], idx: 0, trigger: null, ids: null };
  const eraNow = () => lastEra >= 0 ? lastEra : eraOfYear(Math.floor(curYear));
  const col = () => window.COL;                                // la colección (columnas de circulitos): puede no estar
  const hooks = {};                                            // eventos para módulos vecinos (recuerdos)
  const emit = n => (hooks[n] || []).forEach(f => f());
  const FRAME_AREA = 410000;                                   // px² de ventana visible por cada marco simultáneo

  const lang = () => C.lang();
  const ui = () => D.ui[lang()];
  const yrs = e => `${e.from}–${e.i === eras.length - 1 ? ui().today : e.to}`;
  const period = p => `${ui().approx} ${p.from}–${p.to >= NOW ? NOW : p.to}`;
  // años en que cuelga el marco de una foto: su periodo, recortado a la época a la que pertenece (fuera de ella no cuelga)
  const span = p => { const e = eras[p.era], a = Math.max(p.from, e.from), b = Math.min(p.to, e.to); return a <= b ? [a, b] : [p.from, p.to]; };
  const FMT = {};   // un formateador por idioma y forma, no uno por evento
  function fmtDate(ev) {
    try {
      const l = lang();
      if (ev.m && ev.d) return (FMT[l + "d"] || (FMT[l + "d"] = new Intl.DateTimeFormat(l, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }))).format(Date.UTC(ev.y, ev.m - 1, ev.d));
      if (ev.m) return (FMT[l + "m"] || (FMT[l + "m"] = new Intl.DateTimeFormat(l, { month: "long", year: "numeric", timeZone: "UTC" }))).format(Date.UTC(ev.y, ev.m - 1, 1));
    } catch { /* año solo */ }
    return String(ev.y);
  }

  /* =============== construcción =============== */
  function build() {
    Object.assign(E, {
      tl: $("#tl2"), line: $("#tlLine"), orb: $("#tlOrb"), year: $("#tlYear"), hit: $("#tlHit"), hint: $("#tlHint"),
      bar: $("#eraBar"), world: $("#tlWorld"), frames: $("#tlFrames"), bg: $("#eraBg"),
      lb: $("#lb"), lbFrame: $("#lbFrame"), lbImg: $("#lbImg"), lbT: $("#lbT"), lbM: $("#lbM"), lbP: $("#lbP"), lbX: $("#lbX"), lbPrev: $("#lbPrev"), lbNext: $("#lbNext")
    });
    E.orb.setAttribute("aria-valuemin", eras[0].from); E.orb.setAttribute("aria-valuemax", NOW);
    E.evIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); E.evIO.unobserve(e.target); } }), { threshold: .08, rootMargin: "0px 0px -6% 0px" });
    buildBg(); renderTexts(); bindDrag(); bindKeys(); bindLightbox();
    E.world.addEventListener("click", e => { const b = e.target.closest(".ev-ph"); if (b) openEvent(+b.closest(".ev").dataset.i, b); });
    E.bar.addEventListener("click", e => { const b = e.target.closest("button"); if (b) goEra(+b.dataset.i); });
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", onResize);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (active) { layout(); schedule(); } });
    built = true;
  }

  function renderTexts() {
    const T = ui(), L = lang();
    E.orb.setAttribute("aria-label", T.orb); E.bar.setAttribute("aria-label", T.eras);
    E.hint.textContent = C.coarse ? T.hint_touch : T.hint_drag;
    E.bar.innerHTML = eras.map(e => `<button type="button" data-i="${e.i}"><b>${yrs(e)}</b><span>${esc(e.name[L])}</span></button>`).join("");
    $$(".eh,.ev", E.world).forEach(n => n.remove());
    const frag = document.createDocumentFragment();
    eras.forEach(e => {
      const h = document.createElement("section"); h.className = "eh"; h.dataset.i = e.i; h.setAttribute("aria-label", e.name[L]);
      h.innerHTML = `<p class="eyebrow">${T.era} ${ROMAN[e.i] || e.i + 1} · ${yrs(e)}</p><h2 class="spark gold">${esc(e.name[L])}</h2><span class="bar"></span><p class="lead">${esc(e.lead[L])}</p>`;
      frag.append(h);
    });
    events.forEach(ev => {
      const tn = toneOf(ev.y), a = document.createElement("article"); a.className = "ev"; a.dataset.i = ev.i;
      a.innerHTML = `<div class="ev-card">
        <button class="ph ev-ph" type="button" aria-label="${esc(T.open)}: ${esc(ev.t[L])}"><img class="tn-${tn}" src="${pic(ev.img, 720, 450)}" alt="" loading="lazy" decoding="async" onload="this.classList.add('ok')"><span class="ev-zoom" aria-hidden="true"></span></button>
        <div class="ev-body"><span class="year gold">${ev.y}</span><span class="ev-date">${esc(fmtDate(ev))}</span>
          <h3>${esc(ev.t[L])}</h3><p>${esc(ev.p[L])}</p>${ev.q ? `<blockquote>${esc(ev.q[L])}</blockquote>` : ""}<cite>${esc(T.source)}: ${esc(ev.s[L])}</cite></div></div>`;
      ev.el = a; ev.r = false; frag.append(a);
    });
    E.world.append(frag);
    $$(".eh,.ev", E.world).forEach(n => E.evIO.observe(n));
    E.chips = $$("button", E.bar); lastEra = -1;
    if (C.watchSparkles) C.watchSparkles();
  }

  /* =============== medidas y diseño =============== */
  function measure() {
    const nav = $("#nav"); G.navH = nav && getComputedStyle(nav).position === "sticky" ? nav.offsetHeight : 0;
    document.documentElement.style.setProperty("--navh", G.navH + "px");
    G.barH = E.bar.offsetHeight;
    const tabs = $("#tabs"); G.tabH = tabs && getComputedStyle(tabs).display !== "none" ? tabs.offsetHeight : 0;
    G.vh = innerHeight; G.W = E.tl.clientWidth; G.mobile = G.W < 720;
    G.k = G.W < 600 ? .66 : G.W < 1000 ? .88 : 1;
    G.topInset = G.navH + G.barH; G.botInset = G.tabH;
    G.maxLive = clamp(Math.round(G.W * Math.max(0, G.vh - G.topInset - G.botInset) / FRAME_AREA), 1, 3);   // por área visible, no por «tipo de aparato»
    G.playY = G.topInset + (G.vh - G.topInset - G.tabH) * .42;
    G.cx = G.mobile ? 30 : G.W / 2; G.g = G.mobile ? 30 : 64;
    G.gut = G.mobile ? 26 : 34;                                // margen que se deja libre en los bordes para las columnas de circulitos
    G.cw = G.mobile ? G.W - G.cx - G.g - 24 : Math.round(Math.min(410, G.W / 2 - G.g - 28));
    E.tl.style.setProperty("--play", G.playY.toFixed(0) + "px"); E.tl.style.setProperty("--lx", G.cx + "px");
  }

  function layout() {
    measure(); G.lastW = G.W;
    const heads = $$(".eh", E.world), evs = $$(".ev", E.world);
    const gapSame = G.mobile ? 250 : 70, minNode = G.mobile ? 0 : 150, anchor = G.mobile ? 30 : 36, span1 = G.mobile ? 300 : 500;
    let y = G.mobile ? 24 : 40, lastNode = -1e9, flip = 1; const lanes = [0, 0];
    CP = []; G.obst = []; G.heads = [];
    eras.forEach((er, i) => {
      const h = heads[i]; h.style.top = y + "px";
      const hh = h.offsetHeight; G.heads[i] = { top: y, h: hh };
      const bw = G.mobile ? G.W : Math.min(G.W, 800);
      G.obst.push({ x: (G.W - bw) / 2, y: y - 12, w: bw, h: hh + 24, head: true });
      CP.push({ y: y + hh * .5, v: er.from });
      y += hh + (G.mobile ? 60 : 84);
      const bodyTop = y, list = events.filter(e => e.era === i), span = list.length * span1;
      list.forEach(ev => {
        const el = evs[ev.i], lane = G.mobile ? 1 : (flip ^= 1);   // 0 = izquierda, 1 = derecha
        el.style.setProperty("--cw", G.cw + "px"); el.style.setProperty("--g", G.g + "px"); el.style.setProperty("--an", anchor + "px");
        el.classList.toggle("ev-L", lane === 0); el.classList.toggle("ev-R", lane === 1);
        const ch = el.offsetHeight, frac = (ev.date - er.from) / (er.to + 1 - er.from);
        const node = Math.max(bodyTop + 50 + frac * span, lastNode + minNode, lanes[lane] + gapSame + anchor), top = node - anchor;
        const left = lane === 0 ? G.cx - G.g - G.cw : G.cx + G.g;
        el.style.top = top + "px"; el.style.left = left + "px";
        lanes[lane] = top + ch; lastNode = node; ev.node = node;
        CP.push({ y: node, v: ev.date }); G.obst.push({ x: left, y: top, w: G.cw, h: ch });
      });
      const bottom = Math.max(lanes[0], lanes[1], lastNode + 40, bodyTop + 260) + (G.mobile ? 70 : 90);
      CP.push({ y: bottom, v: er.to + 1 }); G.heads[i].bottom = bottom; y = bottom;
    });
    G.worldH = y + 40; E.world.style.height = G.worldH + "px";
    G.worldTop = E.world.getBoundingClientRect().top + scrollY;
    emit("layout");
  }

  function yearAt(wy) {
    if (!CP.length) return eras[0].from;
    if (wy <= CP[0].y) return CP[0].v;
    for (let i = 1; i < CP.length; i++) if (wy <= CP[i].y) { const a = CP[i - 1], b = CP[i]; return a.v + (b.v - a.v) * (wy - a.y) / Math.max(1, b.y - a.y); }
    return CP[CP.length - 1].v;
  }

  let rt = 0;
  function onResize() {
    if (!built) return;
    clearTimeout(rt); rt = setTimeout(() => {
      if (!active) return;
      const w0 = G.lastW; measure();
      if (Math.abs(G.W - w0) > 1) { retireAll(true); layout(); }
      schedule();
    }, 140);
  }

  /* =============== actualización por scroll =============== */
  function schedule() { if (active && !rafId) rafId = requestAnimationFrame(tick); }

  function tick(now) {
    rafId = 0; if (!active || !G.heads.length) return;
    const sy = scrollY; G.sy = sy; G.worldTop = E.world.getBoundingClientRect().top + sy;
    const wy = sy + G.playY - G.worldTop, v = yearAt(wy); curYear = v;
    const yr = Math.min(NOW, Math.floor(v));
    if (yr !== lastYear) {
      lastYear = yr; E.year.textContent = yr; E.orb.setAttribute("aria-valuenow", yr); E.orb.setAttribute("aria-valuetext", String(yr));
      if (now - lastFlip > 140) { lastFlip = now; E.year.classList.remove("flip"); void E.year.offsetWidth; E.year.classList.add("flip"); }
    }
    E.line.style.setProperty("--tsy", sy.toFixed(0));
    const lm = headerMask(sy); if (lm !== E.lm) { E.lm = lm; E.line.style.setProperty("--lm", lm); }
    let era = eras.findIndex(e => v < e.to + 1); if (era < 0) era = eras.length - 1;
    if (era !== lastEra) setEra(era);
    for (const ev of events) { const r = ev.node < wy; if (r !== ev.r) { ev.r = r; ev.el.classList.toggle("reached", r); } }
    let over = false; if (!G.mobile) for (const h of G.heads) if (wy > h.top - 24 && wy < h.top + h.h + 24) { over = true; break; }
    E.orb.classList.toggle("dim", over);
    E.orb.classList.add("moving"); clearTimeout(mvTimer); mvTimer = setTimeout(() => E.orb.classList.remove("moving"), 220);
    updateBg(v);
    const r = E.tl.getBoundingClientRect(); inView = r.bottom > 0 && r.top < innerHeight;
    const cover = r.top < G.vh * .5 && r.bottom > G.vh * .5; if (cover !== G.cover) { G.cover = cover; emit("cover"); }   // las columnas solo se ven con la línea de tiempo en pantalla
    hintTick();
    if (now - lastClean > 700) { lastClean = now; cleanFrames(); }
  }

  // la línea se desvanece detrás de los títulos de era para que el texto quede limpio
  function headerMask(sy) {
    if (G.mobile) return "none";
    let s = "linear-gradient(to bottom,#000 0", any = false;
    for (const h of G.heads) {
      const a = G.worldTop + h.top - sy - 8, b = a + h.h + 16; if (b < -60 || a > G.vh + 60) continue;
      any = true; s += `,#000 ${(a - 34).toFixed(0)}px,transparent ${a.toFixed(0)}px,transparent ${b.toFixed(0)}px,#000 ${(b + 34).toFixed(0)}px`;
    }
    return any ? s + ",#000 100%)" : "none";
  }

  function setEra(i) {
    lastEra = i;
    E.chips.forEach((c, j) => { c.classList.toggle("on", j === i); if (j === i) c.setAttribute("aria-current", "true"); else c.removeAttribute("aria-current"); });
    const c = E.chips[i]; if (c && E.bar.scrollWidth > E.bar.clientWidth) E.bar.scrollTo({ left: c.offsetLeft - (E.bar.clientWidth - c.offsetWidth) / 2, behavior: "smooth" });
    live.slice().forEach(f => { if (f.ph.era !== i) retire(f); });      // los marcos de la época que se dejó atrás se van (los de la nueva época salen enseguida)
    emit("era"); warm();
    setTimeout(spawn, 350);
  }

  function goEra(i) {
    const h = G.heads[i]; if (!h) return;
    scrollTo({ top: G.worldTop + h.top + h.h * .5 - G.playY, behavior: "smooth" });
  }

  /* =============== fondos por época =============== */
  function buildBg() {
    E.bg.innerHTML = D.bgs.map((s, i) => `<div class="eb" data-i="${i}" style="--tint:${s.tint}"><i></i></div>`).join("");
    E.layers = $$(".eb", E.bg); E.loaded = new Set(); E.bgKey = "";
  }
  function loadBg(i) {
    if (i < 0 || i >= D.bgs.length || E.loaded.has(i)) return; E.loaded.add(i);
    const portrait = innerWidth < 700; $("i", E.layers[i]).style.backgroundImage = `url(${pic(D.bgs[i].id, portrait ? 900 : 1600, portrait ? 1400 : 900)})`;
  }
  function updateBg(Y) {
    const S = D.bgs; let i = 0; while (i < S.length - 1 && Y >= S[i + 1].y) i++;
    const a = S[i], b = S[i + 1]; let ob = 0;
    if (b) ob = sstep(clamp(((Y - a.y) / (b.y - a.y) - .28) / .44, 0, 1));
    [i - 1, i, i + 1, i + 2].forEach(loadBg);
    const key = i + ":" + ob.toFixed(2); if (key === E.bgKey) return; E.bgKey = key;
    const MAX = G.mobile ? .28 : .33;
    E.layers.forEach((l, j) => { const o = j === i ? (ob >= .995 ? 0 : MAX) : j === i + 1 ? ob * MAX : 0; l.style.opacity = o.toFixed(3); l.classList.toggle("v", o > .004); });
  }

  /* =============== arrastrar la línea =============== */
  function bindDrag() {
    let d = null, inert = 0;
    const stop = () => { cancelAnimationFrame(inert); inert = 0; };
    const grab = on => { E.tl.classList.toggle("grabbing", on); E.orb.classList.toggle("grab", on); };
    function glide(v) {
      let last = performance.now();
      const step = t => { const dt = Math.min(40, t - last); last = t; scrollBy({ top: v * dt, behavior: "instant" }); v *= Math.pow(.94, dt / 16); inert = Math.abs(v) > .02 ? requestAnimationFrame(step) : 0; };
      inert = requestAnimationFrame(step);
    }
    function down(e) {
      if (e.pointerType === "touch") { E.orb.classList.add("grab"); return; }   // el dedo desplaza de forma nativa
      if (e.button !== 0) return;
      stop(); d = { id: e.pointerId, y: e.clientY, top: scrollY, vy: 0, ly: e.clientY, lt: e.timeStamp };
      e.currentTarget.setPointerCapture(e.pointerId); grab(true); hideHint(); e.preventDefault();
    }
    function move(e) {
      if (!d || e.pointerId !== d.id) return;
      scrollTo({ top: d.top - (e.clientY - d.y), behavior: "instant" });
      const dt = e.timeStamp - d.lt; if (dt > 0) d.vy = .75 * d.vy + .25 * ((d.ly - e.clientY) / dt);
      d.ly = e.clientY; d.lt = e.timeStamp;
    }
    function up(e) {
      if (e.pointerType === "touch") { E.orb.classList.remove("grab"); return; }
      if (!d || e.pointerId !== d.id) return;
      const v = e.timeStamp - d.lt > 90 ? 0 : d.vy; d = null; grab(false);
      if (Math.abs(v) > .12) glide(clamp(v, -6, 6));
    }
    [E.hit, E.orb].forEach(n => { n.addEventListener("pointerdown", down); n.addEventListener("pointermove", move); n.addEventListener("pointerup", up); n.addEventListener("pointercancel", up); });
    addEventListener("wheel", stop, { passive: true });
  }

  function bindKeys() {
    E.orb.addEventListener("keydown", e => {
      const page = innerHeight * .8, map = { ArrowDown: 150, ArrowRight: 150, ArrowUp: -150, ArrowLeft: -150, PageDown: page, PageUp: -page };
      if (e.key in map) { e.preventDefault(); scrollBy({ top: map[e.key], behavior: "smooth" }); hideHint(); }
      else if (e.key === "Home") { e.preventDefault(); goEra(0); }
      else if (e.key === "End") { e.preventDefault(); goEra(eras.length - 1); }
    });
  }

  function hintTick() {
    if (hint.done) return;
    const r0 = E.tl.getBoundingClientRect();
    if (r0.top <= 6 && r0.bottom > G.vh * .7 && !hint.shown) { hint.shown = true; hint.y0 = G.sy; setTimeout(() => { if (!hint.done) E.hint.classList.add("show"); }, 700); setTimeout(hideHint, 11000); }
    else if (hint.shown && Math.abs(G.sy - hint.y0) > 760) hideHint();
  }
  function hideHint() { hint.done = true; E.hint.classList.remove("show"); }

  /* =============== marcos colgados =============== */
  // las fotos ya coleccionadas no vuelven a colgarse; solo salen las de la época en que está la esfera y cerca de su periodo
  const wanted = (p, era) => p.era === era && !(col() && COL.has("ph", p.id));
  function pickPhoto() {
    const vis = new Set(live.map(f => f.ph.id)), Y = curYear, era = eraNow();
    const pool = photos.filter(p => wanted(p, era) && !vis.has(p.id) && Y >= p.from - 2 && Y <= p.to + 2);
    if (!pool.length) return null;
    pool.sort((a, b) => (shown.get(a.id) || 0) - (shown.get(b.id) || 0));            // primero las que hace más que no salen
    const ph = pool[(Math.random() * Math.max(1, Math.ceil(pool.length * .6))) | 0];
    shown.set(ph.id, performance.now()); return ph;
  }
  function pickStyle(ar) {
    let opts = FRAMES.filter(s => s.ar.includes(ar) && !recentStyles.includes(s.c)); if (!opts.length) opts = FRAMES.filter(s => s.ar.includes(ar));
    const s = opts[(Math.random() * opts.length) | 0]; recentStyles = [s.c, ...recentStyles].slice(0, 3); return s;
  }
  function free(x, y, w, h, soft) {
    const m = soft ? 6 : 18, top = y - 24;
    for (const o of G.obst) {
      if (!(x < o.x + o.w + m && x + w > o.x - m && y + h + m > o.y && top < o.y + o.h + m)) continue;
      if (!soft || o.head) return false;           // en teléfono un marco puede asomar por detrás de una tarjeta (hasta ~30 %)
      const ix = Math.min(x + w, o.x + o.w) - Math.max(x, o.x), iy = Math.min(y + h, o.y + o.h) - Math.max(y, o.y);
      if (ix > 0 && iy > 0 && ix * iy / (w * h) > .3) return false;
    }
    if (G.mobile ? x < G.cx + 36 : (x < G.cx + 58 && x + w > G.cx - 58)) return false;   // columna de la línea y la esfera
    if (window.MEM && MEM.avoid(x, y - 24, w, h + 24)) return false;                     // no tapar las pisadas de un recuerdo
    for (const f of live) if (x < f.x + f.w + 16 && x + w > f.x - 16 && y + h + 16 > f.y - 24 && top < f.y + f.h + 16) return false;
    return true;
  }
  function findSpot(w, h) {
    const rel = G.sy - G.worldTop, top = Math.max(rel + G.topInset + 34, 36), bottom = Math.min(rel + G.vh - G.botInset - 14, G.worldH - 24);
    if (bottom - top < h) return null;
    const minX = G.mobile ? G.cx + 36 : G.gut, maxX = G.W - G.gut - w; if (maxX < minX) return null;
    let best = null, score = -1;
    for (let t = 0; t < (G.mobile ? 80 : 40); t++) {
      const x = rnd(minX, maxX), y = rnd(top, bottom - h); if (!free(x, y, w, h, G.mobile && t >= 40)) continue;
      let dmin = 1e9; for (const f of live) dmin = Math.min(dmin, Math.hypot(f.x + f.w / 2 - x - w / 2, f.y + f.h / 2 - y - h / 2));
      const sc = live.length ? dmin : Math.random(); if (sc > score) { score = sc; best = { x: Math.round(x), y: Math.round(y) }; }
    }
    return best;
  }
  function spawn() {
    if (!active || !inView || document.hidden || lb.open || (window.MEM && MEM.busy()) || live.length >= G.maxLive || !G.heads.length) return;
    const ph = pickPhoto(); if (!ph) return;
    const st = pickStyle(ph.ar), sz = SIZE[ph.ar], w = Math.round(rnd(sz[0], sz[1]) * G.k);
    const h = Math.round((w - 2 * st.bw) / AR[ph.ar] + 2 * st.bw + st.ex), pos = findSpot(w, h); if (!pos) return;
    ph.st = st;
    const L = lang(), kind = D.kinds[ph.k][L], per = period(ph);
    const b = document.createElement("button"); b.type = "button"; b.className = `fr frm frm-${st.c}`; b.dataset.id = ph.id;
    b.style.cssText = `left:${pos.x}px;top:${pos.y}px;width:${w}px;--w:${w}px;--ar:${AR[ph.ar]};--bw:${st.bw}px;--ex:${st.ex}px;--sa:${rnd(.5, 1.5).toFixed(2)}deg;--sd:${rnd(4.4, 7.4).toFixed(1)}s;--sdl:-${rnd(0, 6).toFixed(1)}s;--r0:${rnd(-6, 6).toFixed(1)}deg`;
    b.setAttribute("aria-label", `${kind} · ${per}`);
    const th = THUMB[ph.ar];
    b.innerHTML = `<span class="fr-in"><span class="fr-sway"><i class="fr-nail"></i><svg class="fr-cord" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true"><path d="M50 0 12 22M50 0 88 22"/></svg>
      <span class="fr-body" data-cap="${esc(kind)}"><img class="tn-${toneOf((ph.from + ph.to) / 2)}" src="${pic(ph.img, th[0], th[1])}" alt="" decoding="async"><span class="fr-gl"></span></span>
      <span class="fr-cap"><b>${esc(kind)}</b><i>${esc(per)}</i></span></span></span>`;
    const f = { el: b, ph, x: pos.x, y: pos.y, w, h, held: false, gone: false, timer: 0, rm: 0 };
    live.push(f); E.frames.append(b);
    const img = $("img", b), reveal = () => { if (f.gone) return; b.classList.add("on"); f.timer = setTimeout(() => retire(f), rnd(7500, 12500) * (C.coarse ? 1.25 : 1)); };
    img.addEventListener("load", reveal, { once: true }); img.addEventListener("error", () => drop(f), { once: true }); if (img.complete && img.naturalWidth) reveal();
    b.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") hold(f, true); });
    b.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") hold(f, false); });
    b.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse") hold(f, true); });
    b.addEventListener("pointerup", e => { if (e.pointerType !== "mouse") hold(f, false); });
    b.addEventListener("pointercancel", e => { if (e.pointerType !== "mouse") hold(f, false); });
    b.addEventListener("focus", () => hold(f, true)); b.addEventListener("blur", () => hold(f, false));
    b.addEventListener("click", () => {
      const r = b.getBoundingClientRect();
      const fresh = col() ? COL.collect("ph", ph.id, { x: r.left + r.width / 2, y: r.top + r.height / 2 }) : false;      // se coleccionó: brillitos hacia su circulito
      openPhoto(ph, b, fresh);
    });
  }
  function hold(f, on) {
    if (f.gone) return; f.held = on; clearTimeout(f.timer);
    if (on) { clearTimeout(f.rm); f.el.classList.remove("out"); f.el.classList.add("on"); }
    else f.timer = setTimeout(() => retire(f), 2600);
  }
  function retire(f) {
    if (f.gone) return; if (f.held) { f.timer = setTimeout(() => retire(f), 500); return; }
    f.el.classList.remove("on"); f.el.classList.add("out"); f.rm = setTimeout(() => drop(f), 1100);
  }
  function drop(f) {
    if (f.gone) return; f.gone = true; clearTimeout(f.timer); clearTimeout(f.rm); f.el.remove(); live = live.filter(x => x !== f);
    if (active) setTimeout(spawn, rnd(350, 800));               // al irse un marco, el siguiente no se hace esperar
  }
  function retireAll(now) { live.slice().forEach(f => now ? drop(f) : retire(f)); }
  function cleanFrames() {
    const rel = G.sy - G.worldTop;
    live.slice().forEach(f => { if (!f.held && (f.y + f.h < rel - G.vh * .7 || f.y > rel + G.vh * 1.8)) drop(f); });
  }
  function spawnLoop() { clearTimeout(spTimer); spTimer = setTimeout(() => { try { spawn(); } finally { if (active) spawnLoop(); } }, rnd(600, 1300)); }

  // las miniaturas de la época se piden con calma antes de que toquen: así el marco aparece al instante, sin esperar a la red
  const warmed = new Set(); let warmT = 0;
  function warm() {
    clearTimeout(warmT);
    const era = eraNow(), todo = photos.filter(p => wanted(p, era) && !warmed.has(p.id));
    (function next() {
      const p = todo.shift(); if (!p || !active) return;
      warmed.add(p.id); const th = THUMB[p.ar], im = new Image(); im.decoding = "async"; im.src = pic(p.img, th[0], th[1]);
      warmT = setTimeout(next, 260);
    })();
  }

  /* =============== visor de fotos =============== */
  function itemPhoto(p) {
    const L = lang(), T = ui(), st = p.st || FRAMES.filter(s => s.ar.includes(p.ar))[p.i % FRAMES.filter(s => s.ar.includes(p.ar)).length], bg = BIG[p.ar];
    return { img: pic(p.img, bg[0], bg[1]), title: D.kinds[p.k][L], meta: period(p), tag: T.undated, text: T.undated_text, ar: AR[p.ar], st, tone: toneOf((p.from + p.to) / 2) };
  }
  function itemEvent(ev) {
    const L = lang(); return { img: pic(ev.img, 1200, 750), title: ev.t[L], meta: fmtDate(ev), tag: "", text: ev.p[L] + (ev.q ? "  " + ev.q[L] : ""), ar: 1.6, st: FRAMES[0], tone: toneOf(ev.y) };
  }
  function openEvent(i, trigger) { lb.ids = null; openList(events.map(itemEvent), i, trigger); }
  // el visor de una foto sin fecha recorre solo las ya coleccionadas de su época (la colección es la galería)
  function openPhoto(ph, trigger, fresh) {
    const list = photos.filter(p => p.era === ph.era && (p === ph || (col() && COL.has("ph", p.id)))).sort((a, c) => a.from + a.to - c.from - c.to || a.i - c.i);
    lb.ids = list.map(p => p.id); lb.first = ph.id; lb.fresh = !!fresh; openList(list.map(itemPhoto), Math.max(0, list.indexOf(ph)), trigger);
  }
  function openList(list, idx, trigger) { lb.list = list; lb.idx = idx; lb.trigger = trigger; lb.open = true; lb.ready = false; renderLB(); E.lb.hidden = false; requestAnimationFrame(() => E.lb.classList.add("on")); E.lbX.focus({ preventScroll: true }); }
  function renderLB() {
    const it = lb.list[lb.idx], T = ui();
    E.lbFrame.className = `lb-frame frm frm-${it.st.c}`;
    E.lbFrame.style.cssText = `--ar:${it.ar};--bw:${Math.round(it.st.bw * 1.8)}px;--ex:${Math.round(it.st.ex * 1.8)}px`;
    E.lbFrame.querySelector(".fr-body").dataset.cap = it.title;
    E.lbImg.classList.remove("ok"); E.lbImg.className = `tn-${it.tone}`; E.lbImg.onload = () => E.lbImg.classList.add("ok"); E.lbImg.src = it.img; E.lbImg.alt = it.title;
    E.lbT.textContent = it.title; E.lbM.textContent = it.meta + (it.tag ? " · " + it.tag : ""); E.lbP.textContent = it.text;
    const many = lb.list.length > 1; E.lbPrev.hidden = E.lbNext.hidden = !many;
    E.lbX.setAttribute("aria-label", T.close); E.lbPrev.setAttribute("aria-label", T.prev); E.lbNext.setAttribute("aria-label", T.next);
    requestAnimationFrame(() => E.lbFrame.style.setProperty("--w", E.lbFrame.offsetWidth + "px"));
    if (lb.ids && col() && lb.ready) COL.ghostTo("ph", lb.ids[lb.idx]);        // al pasar de foto, el brillo salta a su circulito
    lb.ready = true;
  }
  function closeLB() {
    if (!lb.open) return; lb.open = false; lb.ready = false; E.lb.classList.remove("on"); setTimeout(() => { if (!lb.open) E.lb.hidden = true; }, 380);
    if (col() && lb.ids) COL.closed("ph", lb.first, lb.fresh);                 // se apaga el brillo y, si era nueva, aviso con la cuenta de la época
    if (lb.trigger && document.contains(lb.trigger)) lb.trigger.focus({ preventScroll: true });
  }
  function stepLB(d) { if (lb.list.length < 2) return; lb.idx = (lb.idx + d + lb.list.length) % lb.list.length; renderLB(); }
  function bindLightbox() {
    E.lb.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeLB(); });
    E.lbPrev.addEventListener("click", () => stepLB(-1)); E.lbNext.addEventListener("click", () => stepLB(1));
    E.lb.addEventListener("wheel", e => e.preventDefault(), { passive: false }); E.lb.addEventListener("touchmove", e => e.preventDefault(), { passive: false });
    document.addEventListener("keydown", e => {
      if (!lb.open) return;
      if (e.key === "Escape") closeLB(); else if (e.key === "ArrowLeft") stepLB(-1); else if (e.key === "ArrowRight") stepLB(1);
      else if (e.key === "Tab") { const f = [E.lbX, E.lbPrev, E.lbNext].filter(b => !b.hidden), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); }
    });
  }

  /* =============== API =============== */
  window.TL = {
    init(ctx) { C = ctx; },
    enter() {
      if (!built) build();
      active = true; E.bg.classList.add("on");
      layout(); lastYear = null; lastEra = -1; E.bgKey = ""; schedule(); spawnLoop(); setTimeout(spawn, 550);
      emit("enter");
    },
    leave() { if (!built) return; active = false; E.bg.classList.remove("on"); clearTimeout(spTimer); clearTimeout(warmT); retireAll(true); if (lb.open) { lb.open = false; lb.ready = false; E.lb.hidden = true; E.lb.classList.remove("on"); } G.cover = false; emit("leave"); },
    setLang() { if (!built) return; retireAll(true); renderTexts(); if (active) { layout(); schedule(); } emit("lang"); },
    spawn,   // (para pruebas)
    on(n, f) { (hooks[n] = hooks[n] || []).push(f); },
    // lo que necesitan los recuerdos para caminar por el mismo «mundo» sin pisar tarjetas, marcos ni títulos
    api: () => ({
      G, E, eras, eraOfYear, lang, ui, esc, NOW, year: () => curYear, era: eraNow, frames: () => live, inView: () => inView, lbOpen: () => lb.open, hintDone: () => hint.done, coarse: () => !!C.coarse, watchSparkles: () => C.watchSparkles && C.watchSparkles(),
      // las fotos sin fecha, para la colección (columna de la izquierda)
      photos: () => photos, photoTip: p => ({ meta: period(p), title: D.kinds[p.k][lang()] }), photoSpan: span,
      openPhoto: (id, trigger) => { const p = photos.find(x => x.id === id); if (p) openPhoto(p, trigger); }
    })
  };
})();
