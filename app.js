(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const el = (t, props = {}, html) => { const e = Object.assign(document.createElement(t), props); if (html != null) e.innerHTML = html; return e; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const coarse = matchMedia("(pointer:coarse)").matches;

  let lang = localStorage.getItem("lang") || ((navigator.language || "es").startsWith("en") ? "en" : "es");
  let promptIdx = 0;
  const T = k => I18N[lang][k] ?? k;
  const ROUTES = ["inicio", "memoria", "mapa", "escucha"];
  const ROUTE_LABEL = { inicio: "nav_home", memoria: "nav_memory", mapa: "nav_map", escucha: "nav_listen" };

  /* ---------- formas de la marca ---------- */
  const shapeSvg = i => { const s = SHAPES[i % SHAPES.length]; return `<svg viewBox="${s.vb}" aria-hidden="true">${s.i}</svg>`; };
  const SOLID = SHAPES.map((s, i) => i).filter(i => !SHAPES[i].n.startsWith("outline"));
  const BRAND = ["#f3e0a6", "#c3cadb", "#ffcd00", "#ff5655", "#0094b4"];
  $(".brand-shapes").innerHTML = [0, 4, 7].map((n, k) => `<span style="color:${["#f3e0a6", "#c3cadb", "#f3e0a6"][k]}">${shapeSvg(SOLID[n % SOLID.length])}</span>`).join("");

  /* ---------- i18n ---------- */
  function applyI18n() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach(n => n.textContent = T(n.dataset.i18n));
    $$("[data-i18n-ph]").forEach(n => n.placeholder = T(n.dataset.i18nPh));
    $("#lang").textContent = lang === "es" ? "EN" : "ES";
    renderWords(); TL.setLang(); renderPrompt(); if (window.MAP) MAP.setLang(); if (window.LST) LST.setLang(); renderPagers();
    document.title = T(ROUTE_LABEL[current] || "nav_home") + " · Bitácora del Colibrí";
  }
  $("#lang").addEventListener("click", () => { lang = lang === "es" ? "en" : "es"; localStorage.setItem("lang", lang); applyI18n(); });

  /* ---------- carrusel de palabras ---------- */
  function renderWords() {
    const list = WORDS[lang], one = list.map((w, i) => `<span>${esc(w)}</span>${shapeSvg(SOLID[(i * 2) % SOLID.length])}`).join("");
    $("#words").innerHTML = one + one;
  }

  /* ---------- fondo vivo: estrellas, formas a la deriva, órbitas, foco de luz ---------- */
  const root = document.documentElement, bgEl = $("#bg"), orbitsEl = $("#orbits");
  const DR_COL = ["#f3e0a6", "#c3cadb", "#ffcd00", "#ff5655", "#0094b4", "#9b6bf0"];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pickShape = () => Math.random() < .35 ? SOLID.length + ((Math.random() * (SHAPES.length - SOLID.length)) | 0) : SOLID[(Math.random() * SOLID.length) | 0];
  /* olas de pincelada que fluyen: cada ola es un patrón periódico (sin costura) que avanza en bucle; las lejanas van más lentas */
  function buildWaves() {
    let seed = 11; const R = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
    const P = 1600, H = 380, mid = H / 2, TAU = Math.PI * 2, TILES = 4;
    const cols = ["#7488e0", "#5b6fd0", "#4f9fc4", "#8b7fe0", "#6a86d8", "#c9a24a"];
    // lejos → cerca: más pequeña, más tenue y más lenta
    const L = [
      { top: 4, op: .11, sc: .72, v: 10, n: 2 }, { top: 66, op: .10, sc: .75, v: 11, n: 3 },
      { top: 24, op: .14, sc: .92, v: 16, n: 3 }, { top: 82, op: .13, sc: .95, v: 18, n: 2 },
      { top: 46, op: .18, sc: 1.12, v: 26, n: 2 }
    ].slice(0, coarse ? 4 : 5);
    $("#waves").innerHTML = L.map((l, i) => {
      const A1 = R(32, 56), A2 = R(8, 18), p1 = R(0, TAU), p2 = R(0, TAU), T = R(74, 116), nb = 15, col = cols[i === 3 ? 5 : i % 5];
      const yf = (x, u, j) => mid + u * T * (1 + .28 * Math.sin(TAU * x / P * 2 + p2)) + A1 * Math.sin(TAU * x / P * l.n + p1 + u * .7) + A2 * Math.sin(TAU * x / P * (l.n * 2 + 1) + p2) + 3 * Math.sin(TAU * x / P * 8 + j * 1.7);
      let paths = "";
      for (let j = 0; j < nb; j++) {
        const u = j / (nb - 1) - .5, w = R(2.4, 7.5) * (1 - Math.abs(u) * .55), op = R(.35, 1).toFixed(2);
        let x = R(0, 160), d = "";
        while (x < P) {
          const len = R(600, 1500) * (1 - Math.abs(u) * .45), end = Math.min(P, x + len); let seg = "";
          for (let xx = x; xx <= end + .1; xx += 20) seg += (seg ? "L" : "M") + xx.toFixed(0) + " " + yf(xx, u, j).toFixed(1);
          d += seg; x = end + R(8, 26) + Math.abs(u) * R(0, 70);
        }
        paths += `<path d="${d}" stroke-width="${w.toFixed(1)}" stroke-opacity="${op}"/>`;
      }
      const uses = Array.from({ length: TILES }, (_, k) => `<use href="#wt${i}" x="${k * P}"/>`).join("");
      return `<div class="wv" style="--top:${l.top}%;--op:${l.op};--sc:${l.sc};--fl:${(P * l.sc / l.v).toFixed(0)}s;--bt:${R(26, 40).toFixed(0)}s;--dl:-${R(0, 30).toFixed(1)}s;--k:${(6 + i * 4)}"><svg viewBox="0 0 ${P * TILES} ${H}" fill="none" stroke="${col}" stroke-linecap="round" stroke-linejoin="round"><defs><g id="wt${i}">${paths}</g></defs>${uses}</svg></div>`;
    }).join("");
  }
  function buildBg() {
    buildWaves();
    $("#drift").innerHTML = Array.from({ length: coarse ? 9 : 16 }, (_, i) => {
      const near = i % 3 === 0, s = near ? rnd(70, 120) : rnd(26, 60);
      return `<i class="dr" style="--x:${rnd(0, 96).toFixed(1)}%;--y:${rnd(0, 92).toFixed(1)}%;--s:${s.toFixed(0)}px;--o:${(near ? rnd(.05, .09) : rnd(.1, .2)).toFixed(2)};--c:${DR_COL[(Math.random() * DR_COL.length) | 0]};--t:${rnd(14, 30).toFixed(1)}s;--dl:-${rnd(0, 20).toFixed(1)}s;--dx:${rnd(-60, 60).toFixed(0)}px;--dy:${rnd(-70, 70).toFixed(0)}px;--tr:${rnd(70, 170).toFixed(0)}s;--k:${near ? 40 : 14}">${shapeSvg(pickShape())}</i>`;
    }).join("");
    const rings = [{ inset: 0, t: 240, n: 4 }, { inset: 15, t: 170, n: 3 }, { inset: 30, t: 120, n: 3 }];
    orbitsEl.innerHTML = rings.map(R => `<div class="ring" style="--in:${R.inset}%;--t:${R.t}s">` + Array.from({ length: R.n }, (_, k) =>
      `<i style="--a:${(k * 360 / R.n + rnd(0, 40)).toFixed(0)}deg;--s:${rnd(22, 44).toFixed(0)}px;--c:${DR_COL[(Math.random() * DR_COL.length) | 0]};--o:${rnd(.45, .8).toFixed(2)}">${shapeSvg(pickShape())}</i>`).join("") + "</div>").join("");
    // estrellitas titilando (canvas)
    const c = $("#stars"), x = c.getContext("2d"); let W, H, S = [], lastW = 0;
    const size = () => { if (innerWidth === lastW && S.length) return; lastW = innerWidth; const d = Math.min(devicePixelRatio || 1, 1.5); W = c.width = innerWidth * d; H = c.height = innerHeight * d;
      S = Array.from({ length: coarse ? 50 : 100 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: (Math.random() * 1.3 + .3) * d, p: Math.random() * 6.28, sp: Math.random() * .0012 + .0004, g: Math.random() < .35 })); };
    size(); addEventListener("resize", size);
    (function f(t) { if (!document.hidden) { x.clearRect(0, 0, W, H); for (const s of S) { x.globalAlpha = (.5 + .5 * Math.sin(t * s.sp * 6 + s.p)) * .75; x.fillStyle = s.g ? "#f3e0a6" : "#c9d3ea"; x.beginPath(); x.arc(s.x, s.y, s.r, 0, 6.283); x.fill(); } } requestAnimationFrame(f); })(0);
  }

  // Parallax: ratón (escritorio) · giroscopio (Android) · balanceo suave (resto) + scroll
  const par = { tx: 0, ty: 0, x: 0, y: 0, sy: 0, gyro: false, mx: innerWidth / 2, my: innerHeight * .3, tmx: innerWidth / 2, tmy: innerHeight * .3 };
  addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; par.tx = e.clientX / innerWidth - .5; par.ty = e.clientY / innerHeight - .5; par.tmx = e.clientX; par.tmy = e.clientY; }, { passive: true });
  addEventListener("deviceorientation", e => {
    if (e.gamma == null || !coarse) return;
    par.gyro = true; par.tx = Math.max(-1, Math.min(1, e.gamma / 35)) * .5; par.ty = Math.max(-1, Math.min(1, (e.beta - 45) / 35)) * .5;
  }, { passive: true });
  addEventListener("scroll", () => { par.sy = scrollY; }, { passive: true });
  // Cada pieza recibe su desplazamiento ya calculado (la misma cuenta que antes hacía el CSS con --px/--py/--mx/--my):
  // con variables heredadas en #bg el navegador recalculaba el estilo de TODO el fondo (olas con sus SVG, figuras) en
  // cada cuadro. Ahora solo cambia la propiedad de cada pieza, que va en su propia capa, y solo si el valor cambió.
  let parEls = null, spotEl = null, lpx = "", lpy = "", lmx = "", lmy = "", lorb = "";
  const n3 = v => +v.toFixed(3);
  function parTargets() {
    const k = el => parseFloat(el.style.getPropertyValue("--k")) || 0;
    parEls = [...$$(".wv", bgEl).map(el => ({ el, k: k(el), fy: .5 })), ...$$(".dr", bgEl).map(el => ({ el, k: k(el), fy: .6 }))];
    spotEl = $(".spot", bgEl); lpx = lpy = lmx = lmy = "";
  }
  function parLoop(t) {
    if (!document.hidden) {
      if (coarse) { if (!par.gyro) { par.tx = Math.sin(t / 3800) * .45; par.ty = Math.cos(t / 5200) * .3; } par.tmx = innerWidth * (.5 + Math.sin(t / 5000) * .35); par.tmy = innerHeight * (.4 + Math.cos(t / 6500) * .25); }
      par.x += (par.tx - par.x) * .06; par.y += (par.ty - par.y) * .06; par.mx += (par.tmx - par.mx) * .08; par.my += (par.tmy - par.my) * .08;
      if (!parEls || (parEls[0] && !parEls[0].el.isConnected)) parTargets();
      const px = par.x.toFixed(3), py = par.y.toFixed(3), mx = par.mx.toFixed(0), my = par.my.toFixed(0);
      if (px !== lpx || py !== lpy) { lpx = px; lpy = py; for (const p of parEls) p.el.style.translate = `${n3(+px * p.k)}px ${n3(+py * p.k * p.fy)}px`; }
      if (spotEl && (mx !== lmx || my !== lmy)) { lmx = mx; lmy = my; spotEl.style.transform = `translate3d(${mx - 380}px,${my - 380}px,0)`; }
      if (current === "inicio") {
        const sy = par.sy.toFixed(0), key = px + "|" + py + "|" + sy;
        if (key !== lorb) { lorb = key; orbitsEl.style.transform = `translate(-50%,-50%) translate3d(${n3(+px * -26)}px,${n3(+py * -20 + +sy * -.05)}px,0)`; }
      }
    }
    requestAnimationFrame(parLoop);
  }

  /* ---------- destellos en los títulos ---------- */
  const STAR = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10 2.2-2.2 10 0 2.2 2.2 0 10-2.2 2.2-10 0-2.2-2.2Z"/></svg>';
  const SPK_COL = ["#fff6da", "#f3e0a6", "#ffffff", "#dfe6f5"];
  function sparkleOnce(el, big) {
    const host = el.parentElement; if (getComputedStyle(host).position === "static") host.style.position = "relative";
    let layer = el._layer; if (!layer) { layer = el._layer = el.ownerDocument.createElement("span"); layer.className = "spk-layer"; host.append(layer); }
    if (layer.childElementCount > (big ? 10 : 6)) return;
    const rng = document.createRange(); rng.selectNodeContents(el);
    const rects = [...rng.getClientRects()].filter(r => r.width > 10 && r.height > 10); if (!rects.length) return;
    const r = rects[(Math.random() * rects.length) | 0], hr = host.getBoundingClientRect();
    const sp = el.ownerDocument.createElement("span"); sp.className = "spk";
    const s = Math.random() < .25 ? rnd(18, big ? 34 : 26) : rnd(7, 16);
    sp.style.cssText = `left:${(r.left - hr.left + Math.random() * r.width).toFixed(0)}px;top:${(r.top - hr.top + Math.random() * r.height).toFixed(0)}px;--s:${s.toFixed(0)}px;--d:${rnd(1.6, 3.4).toFixed(2)}s;--sc:${SPK_COL[(Math.random() * SPK_COL.length) | 0]}`;
    sp.innerHTML = STAR; sp.addEventListener("animationend", () => sp.remove()); layer.append(sp);
  }
  const seen = new Set(), sio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
  const watchSparkles = () => $$(".spark").forEach(n => sio.observe(n));
  setInterval(() => { if (document.hidden) return; seen.forEach(el => { if (el.offsetParent !== null && Math.random() < .9) sparkleOnce(el, el.closest(".hero")); }); }, 260);

  /* ---------- lo que no se ve no se anima ----------
     El brillo dorado de los títulos (sheen) y otros adornos en bucle seguían corriendo lejos de la pantalla, y el
     navegador los recalculaba y repintaba en cada cuadro. Fuera de vista se detienen y, al volver, recuperan su hora
     de inicio (startTime): retoman justo la fase que tendrían si nunca se hubieran detenido, así que nada cambia a la vista. */
  const HOLD = new Set(["sheen", "pinPing", "marq", "vzWater", "vzZz", "vzHintH"]);
  const MOVES = new Set(["marq", "vzWater", "vzZz", "vzHintH"]);      // se mueven dentro de su caja: se vigila la caja, que no se mueve
  const HOST_SEL = ".gold,.silver,.wc-band,.mp-pin,.words,.vz-water,.vz-gate-bird,.vz-hint";
  const held = new WeakMap(), hosts = new Set();
  const hostOf = a => { const t = a.effect && a.effect.target; return t && MOVES.has(a.animationName) && !a.effect.pseudoElement ? t.parentElement : t; };
  const hio = new IntersectionObserver(es => es.forEach(e => {
    for (const a of e.target.getAnimations({ subtree: true })) {
      if (!HOLD.has(a.animationName) || hostOf(a) !== e.target) continue;
      if (!e.isIntersecting) {
        if (a.playState === "running" && !held.has(a)) { held.set(a, document.timeline.currentTime - a.currentTime); a.pause(); }
      } else if (held.has(a)) { const st = held.get(a); held.delete(a); if (a.playState === "paused") a.startTime = st; }
    }
  }), { rootMargin: "100% 0px" });
  const holdPrune = () => { for (const h of hosts) if (!h.isConnected) { hio.unobserve(h); hosts.delete(h); } };   // lo que se quitó de la página deja de vigilarse
  const holdWatch = (scope, again) => {
    if (again) holdPrune();
    const list = scope.matches && scope.matches(HOST_SEL) ? [scope, ...scope.querySelectorAll(HOST_SEL)] : scope.querySelectorAll(HOST_SEL);
    for (const h of list) {
      if (h.closest(".vz-under")) continue;   // el subsuelo de «Colombia escucha» ya duerme lo que no se ve con su clase .idle
      if (!hosts.has(h)) { hosts.add(h); hio.observe(h); } else if (again) { hio.unobserve(h); hio.observe(h); }   // vuelve a medir: al mostrar una página sus animaciones nacen de nuevo
    }
  };
  // lo que se dibuja después (épocas, cartas del mapa, el bosque…) entra solo a la vigilancia
  let holdQ = new Set(), holdT = 0;
  new MutationObserver(rs => {
    for (const r of rs) for (const n of r.addedNodes) if (n.nodeType === 1 && !n.classList.contains("spk") && !n.classList.contains("spk-layer")) holdQ.add(n);
    if (holdQ.size && !holdT) holdT = setTimeout(() => { holdT = 0; const q = holdQ; holdQ = new Set(); holdPrune(); q.forEach(n => { if (n.isConnected) holdWatch(n); }); }, 120);
  }).observe(document.body, { childList: true, subtree: true });

  /* ---------- brillo que sigue al puntero en las tarjetas ---------- */
  document.addEventListener("pointermove", e => { const c = e.target.closest && e.target.closest(".stop"); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty("--lx", (e.clientX - r.left) + "px"); c.style.setProperty("--ly", (e.clientY - r.top) + "px"); }, { passive: true });

  /* ---------- Memoria (la línea de tiempo vive en timeline.js) ---------- */
  function renderPrompt() { $("#memPrompt").textContent = MEM_PROMPTS[lang][promptIdx % MEM_PROMPTS[lang].length]; }
  setInterval(() => { if (document.hidden || current !== "memoria") return; const p = $("#memPrompt"); p.style.opacity = 0; setTimeout(() => { promptIdx++; renderPrompt(); p.style.opacity = 1; }, 400); }, 7000);

  /* ---------- Mapa (vive en map.js: regiones, insignias y cartas de proyectos) ---------- */

  /* ---------- Colombia escucha (vive en listen.js: el bosque de los cantos) ---------- */

  /* ---------- paginador ---------- */
  function renderPagers() {
    ROUTES.forEach((r, i) => {
      const box = $(`#page-${r} .pager`); if (!box) return;
      const prev = ROUTES[i - 1], next = ROUTES[i + 1];
      box.innerHTML = (prev ? `<a class="pv" href="#/${prev}"><small>← ${T("prev")}</small><strong>${T(ROUTE_LABEL[prev])}</strong></a>` : "") +
        (next ? `<a class="nx" href="#/${next}"><small>${T("next")} →</small><strong>${T(ROUTE_LABEL[next])}</strong></a>` : `<a class="nx" href="#/inicio"><small>${T("home")} ↺</small><strong>${T("nav_home")}</strong></a>`);
    });
  }

  /* ---------- revelado al hacer scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12, rootMargin: "0px 0px -6% 0px" });
  const observeRv = root => $$(".rv:not(.in)", root).forEach(n => io.observe(n));

  /* ---------- enrutador por páginas ---------- */
  let current = null, switching = false;
  const routeFromHash = () => { const r = (location.hash.replace(/^#\/?/, "") || "inicio"); return ROUTES.includes(r) ? r : "inicio"; };
  function show(route, first) {
    if (route === current) return;
    const next = $(`#page-${route}`), prev = current && $(`#page-${current}`);
    const enter = () => {
      $$(".page").forEach(p => { p.classList.remove("active", "leaving"); });
      next.classList.add("active"); current = route;
      scrollTo({ top: 0, behavior: "instant" });
      $$("[data-route]").forEach(a => { if (a.tagName === "A") { const on = a.dataset.route === route; a.classList.toggle("active", on); on ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"); } });
      document.title = T(ROUTE_LABEL[route]) + " · Bitácora del Colibrí";
      watchSparkles(); route === "memoria" ? TL.enter() : TL.leave();
      observeRv(next); holdWatch(next, true);
      if (route === "inicio") $$(".rv", next).forEach(n => n.classList.add("in"));
      if (window.MAP) route === "mapa" ? MAP.enter() : MAP.leave();
      if (window.LST) route === "escucha" ? LST.enter() : LST.leave();
      const h = $("h1", next); if (h && !first) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
      switching = false;
    };
    if (prev && !reduce && !first) { switching = true; prev.classList.add("leaving"); setTimeout(enter, 220); } else enter();
  }
  addEventListener("hashchange", () => { if (!switching) show(routeFromHash()); });

  /* ---------- cargador ---------- */
  function loader(done) {
    const L = $("#loader"), bar = $("#lbar"), t0 = performance.now(), MIN = reduce ? 200 : 1800;
    $("#lshapes").innerHTML = [1, 3, 5, 7].map((n, k) => `<span style="color:${BRAND[k]};display:contents">${shapeSvg(SOLID[n % SOLID.length]).replace("<svg", `<svg style="animation-delay:${.15 * k}s;color:${BRAND[k]}"`)}</span>`).join("");
    let ready = document.readyState === "complete"; if (!ready) addEventListener("load", () => ready = true);
    setTimeout(() => ready = true, 5000);
    let shown = 0;
    (function tick(now) {
      const time = Math.min((now - t0) / MIN, 1), target = ready ? time : Math.min(time, .9);
      shown += (target - shown) * .15; const v = Math.min(shown, target);
      bar.style.transform = `scaleX(${v})`;
      if (ready && time >= 1 && v > .985) {
        bar.style.transform = "scaleX(1)";
        setTimeout(() => { L.classList.add("done"); document.body.classList.add("loaded"); done(); setTimeout(() => L.classList.add("gone"), 1200); }, 200);
        return;
      }
      requestAnimationFrame(tick);
    })(t0);
  }

  /* ---------- arranque ---------- */
  TL.init({ lang: () => lang, coarse, reduce, watchSparkles });
  if (window.COL) COL.init(TL);          // colección: circulitos de lo descubierto en cada época (izquierda fotos, derecha recuerdos)
  if (window.MEM) MEM.init(TL);          // recuerdos: pisadas fantasma sobre la línea de tiempo
  if (window.MAP) MAP.init({ lang: () => lang, coarse, reduce });   // mapa de proyectos por regiones
  if (window.LST) LST.init({ lang: () => lang, coarse, reduce });   // Colombia escucha: el bosque de los cantos
  buildBg(); applyI18n(); holdWatch(document.body); requestAnimationFrame(parLoop);
  loader(() => { show(routeFromHash(), true); });
})();
