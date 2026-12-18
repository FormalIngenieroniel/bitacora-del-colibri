/* Recuerdos: pisadas fantasma que caminan por el fondo de la línea de tiempo.
   Cada rastro guarda una anécdota. Al abrirla, las pisadas pasan de azul a dorado y, 4 s después de cerrarla,
   se van para dar paso a otro recuerdo de la misma época. Un recuerdo leído no vuelve a salir: queda en la
   colección (collection.js), que lo muestra como un circulito dorado y permite volver a abrirlo.
   Todo el movimiento es CSS (cada pisada lleva su retardo ya calculado): no hay bucle por fotograma. */
(() => {
  "use strict";
  const D = window.TL_DATA;
  if (!D || !D.memories || !D.memories.length) return;

  const $ = (s, r = document) => r.querySelector(s);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const f1 = v => v.toFixed(1);
  const HINT = "bitacora.recuerdos.pista";
  const GOLD_WAIT = 4000;       // tras cerrar un recuerdo, las pisadas doradas esperan esto y se van
  const TRAIL_AREA = 460000;    // px² de ventana visible por cada rastro simultáneo (más grande = menos rastros a la vez)
  const MIN_FREE = .7;          // fracción mínima de pisadas a la vista (no tapadas) para aceptar un recorrido

  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento: solo dura la visita */ } }
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* =============== huellas de bota =============== */
  // Todas comparten el contorno de la suela (antepié + tacón); cambia el dibujo de la banda de rodamiento.
  const FORE = "M22 3C31 3 37 10 37.6 21C38.2 32 36.2 42 33.6 49C32.4 53 31.4 56 30.4 58.4Q21 55.6 12 58.4C8.6 47 4.6 36 4.4 25C4.2 12 11 3 22 3Z";
  const HEEL = "M10.2 68.4Q21 66 31.8 68.4C33.4 76 33.2 83 30.6 89.4C29 93.2 25.4 94.6 21 94.6C16.6 94.6 13 93.2 11.4 89.4C8.8 83 8.6 76 10.2 68.4Z";
  const sole = fo => [FORE, HEEL].map(d => `<path d="${d}" fill="currentColor" fill-opacity="${fo}" stroke="currentColor" stroke-opacity=".8" stroke-width="1.4"/>`).join("");
  const line = (d, w = 2.2, o = .95) => `<path d="${d}" fill="none" stroke="currentColor" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const dots = (pts, r = 1.8) => pts.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="currentColor" fill-opacity=".95"/>`).join("");
  const blocks = rows => rows.map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1.4" fill="currentColor" fill-opacity=".88"/>`).join("");
  const ring = (cx, cy, rx, ry, w = 2) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="currentColor" stroke-opacity=".9" stroke-width="${w}"/>`;

  const SHAPES = {
    // botas de cuero con clavos (las más antiguas)
    clavos: sole(.2) + dots([[22, 8.5], [29, 11], [33.5, 17], [35, 25], [34.5, 33], [32.5, 41], [29.5, 48], [26, 52.5], [17, 52.5], [13, 47], [10, 40], [8.5, 32], [8.2, 24], [10, 16], [15, 11], [22, 19], [22, 28], [22, 37], [21, 45],
      [15, 73], [21, 71.5], [27, 73], [30, 79], [29.5, 86], [26, 91], [21, 92], [16, 91], [12.5, 86], [12, 79], [21, 80], [21, 86.5]]),
    // espiga: tacos en V
    espiga: sole(.2) + line("M9 24 21 17.5 33.5 24M8 33 21 26.5 34 33M9 42 21 35.5 33 42M12.5 50.5 21 46 29.5 50.5") + line("M13 11.5Q22 6 31 11.5", 1.6) + line("M13.5 76 21 72.2 28.5 76M12.8 84 21 80 29.2 84") + line("M16 90.5H26", 1.8),
    // cuadrícula (waffle)
    cuadricula: sole(.22) + `<g clip-path="url(#bt-cf)">${line("M0 14H40M0 21H40M0 28H40M0 35H40M0 42H40M0 49H40M0 56H40M9 0V60M15.5 0V60M22 0V60M28.5 0V60M35 0V60", 1.5, .78)}</g>` +
      `<g clip-path="url(#bt-ch)">${line("M0 74H40M0 80H40M0 86H40M0 92H40M12 60V96M18 60V96M24 60V96M30 60V96", 1.5, .78)}</g>`,
    // círculos concéntricos
    ondas: sole(.2) + ring(21, 27, 11.5, 14.5) + ring(21, 27, 6, 8) + dots([[21, 27]], 1.7) + line("M13 49Q21 53.5 29 49", 1.8) + ring(21, 81, 9.4, 9.4) + ring(21, 81, 4.4, 4.4),
    // zigzag
    zigzag: sole(.2) + line("M8.8 15.5 14.5 21.5 8.8 27.5 14.5 33.5 8.8 39.5 14.5 45.5 11 50M33.4 15.5 27.7 21.5 33.4 27.5 27.7 33.5 33.4 39.5 27.7 45.5 31 50") + line("M21 13V52", 2) + line("M13 74.5H29M12.4 81H29.6M13.4 87.5H28.6", 2),
    // tacos de trekking (bloques)
    tacos: sole(.16) + blocks([[13, 10, 6.5, 6.5], [22, 10, 6.5, 6.5], [8.5, 20.5, 5.8, 6.5], [15.8, 20.5, 5.8, 6.5], [23.1, 20.5, 5.8, 6.5], [30.4, 20.5, 5.4, 6.5],
      [7.2, 30, 5.8, 6.5], [14.5, 30, 5.8, 6.5], [21.8, 30, 5.8, 6.5], [29.1, 30, 5.8, 6.5], [10.2, 39.5, 6.2, 6.5], [18.4, 39.5, 6.2, 6.5], [26.6, 39.5, 6.2, 6.5], [14, 48.5, 6, 5], [21.5, 48.5, 6, 5],
      [13.2, 72, 5, 5.6], [19.4, 72, 5, 5.6], [25.6, 72, 5, 5.6], [12, 80.5, 5.5, 5.6], [18.5, 80.5, 5.5, 5.6], [25, 80.5, 5.5, 5.6], [15, 88.2, 5, 4], [21.5, 88.2, 5, 4]]),
    // caucho liso (bota pantanera)
    caucho: sole(.32) + line("M21 12V51", 2.6) + line("M10.5 14Q21 7.5 31.5 14", 1.6) + line("M10 24V44M32 24V44", 1.6, .7) + line("M12.5 78H29.5M12.5 85H29.5", 2.2)
  };
  // peso de cada bota por era (la más antigua → hoy); siempre queda un mínimo para que cualquiera pueda salir
  const BOOTS = [["clavos", [5, 3, 1, 0, 0, 0]], ["espiga", [2, 3, 3, 1.5, 0, 0]], ["cuadricula", [0, 0, 1, 3, 3, 2.5]], ["ondas", [1, 1, 3, 2.5, 2, 2]],
    ["zigzag", [0, 2, 3, 1.5, 2, 2]], ["tacos", [0, 0, 0, 3, 4, 4]], ["caucho", [2, 2, 1.5, 1, 1, 1]]];

  function injectDefs() {
    if ($("#bt-defs")) return;
    document.body.insertAdjacentHTML("afterbegin",
      `<svg id="bt-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>` +
      `<clipPath id="bt-cf"><path d="${FORE}"/></clipPath><clipPath id="bt-ch"><path d="${HEEL}"/></clipPath>` +
      Object.entries(SHAPES).map(([id, body]) => `<g id="bt-${id}">${body}</g>`).join("") + `</defs></svg>`);
  }
  function pickBoot(era) {
    const i = clamp(era, 0, 5); let tot = 0;
    const cum = BOOTS.map(b => (tot += b[1][i] + .3));
    const r = Math.random() * tot, idx = Math.max(0, cum.findIndex(c => r < c));
    return { id: BOOTS[idx][0], kid: Math.random() < .14 };
  }

  /* =============== estado =============== */
  let T = null;                                   // API de la línea de tiempo
  let mems = [];
  const isSeen = id => !!(window.COL && COL.has("mem", id));          // lo leído vive en la colección (columna derecha)
  const shown = new Map();                        // id → cuándo salió por última vez (sin abrirse)
  let trails = [], active = false, openM = null, loopT = 0, spawnT = 0, lastSpawn = 0, hinted = !!store.get(HINT, 0);
  let layer = null, tipEl = null, tipOn = false;
  const M = {};
  const stats = { ok: 0, noPlan: 0, noMem: 0 };           // solo para afinar el reparto

  const ui = () => D.ui[T.lang()];
  const live = () => trails.filter(t => !t.gone);
  const trailOf = node => { const el = node && node.closest && node.closest(".mem"); return el ? trails.find(t => t.el === el) : null; };
  const busy = () => !!openM;
  // con el desplazamiento muy rápido (saltos entre épocas, arrastre fuerte) no sale nada nuevo: se quedaría atrás al instante
  let vy = 0, ly = 0, lt = performance.now();
  addEventListener("scroll", () => { const n = performance.now(), dt = n - lt; if (dt > 30) { vy = Math.abs(scrollY - ly) / dt * 1000; ly = scrollY; lt = n; } }, { passive: true });
  const rushing = () => vy > 700 && performance.now() - lt < 400;

  /* =============== qué recuerdo toca =============== */
  function budget() {
    const G = T.G, area = G.W * Math.max(0, G.vh - G.topInset - G.botInset);
    return clamp(Math.round(area / TRAIL_AREA), 1, 2);
  }
  function pickMemory() {
    const Y = T.year(), era = T.era(), out = new Set(live().map(t => t.m.id)), now = performance.now();
    // solo recuerdos de la época en que está la esfera y que aún no se tienen: con la época completa no sale ninguno
    const pool = mems.filter(m => m.era === era && !isSeen(m.id) && !out.has(m.id));
    if (!pool.length) return null;
    // más cerca del año que se está viendo pesa más; el que salió hace poco sin abrirse, menos
    const w = pool.map(m => { const dy = (m.y - Y) / 6, t = shown.get(m.id); return (1 / (1 + dy * dy)) * (t ? clamp((now - t) / 45000, .12, 1) : 1); });
    let r = Math.random() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
    return pool[pool.length - 1];
  }

  /* =============== el recorrido =============== */
  const scaleFor = W => (W < 600 ? .84 : (W < 1000 ? .94 : 1));

  function visibleWindow() {
    const G = T.G, rel = G.sy - G.worldTop;
    return { x0: G.mobile ? 24 : G.gut, x1: G.W - G.gut, y0: Math.max(rel + G.topInset + 30, 36), y1: Math.min(rel + G.vh - G.botInset - 12, G.worldH - 24) };
  }

  // Un caminante dibuja una curva suave (dos ondas de distinta escala sobre un rumbo base) y deja una pisada cada `stride` px.
  function makeWalk(mode, n, stride, k) {
    const dir = Math.random() < .55 ? 1 : -1;                 // 1 = hacia abajo (hacia el futuro), -1 = hacia arriba
    let h0;
    if (mode === "v" || mode === "c") h0 = dir * Math.PI / 2 + rnd(-.22, .22);
    else if (mode === "d") h0 = dir * Math.PI / 2 + pick([-1, 1]) * rnd(.5, 1);
    else h0 = (Math.random() < .5 ? 0 : Math.PI) + rnd(-.28, .28);
    const calm = mode === "c" ? .45 : 1;
    const a1 = rnd(.16, .5) * calm, l1 = rnd(240, 430) * k, p1 = rnd(0, 6.283), a2 = rnd(.03, .12) * calm, l2 = rnd(80, 140) * k, p2 = rnd(0, 6.283);
    const heading = s => h0 + a1 * Math.sin(6.283 * s / l1 + p1) + a2 * Math.sin(6.283 * s / l2 + p2);
    const sub = 4, ds = stride / sub, pts = [{ x: 0, y: 0, h: heading(0) }];
    let x = 0, y = 0;
    for (let i = 1; i <= (n - 1) * sub; i++) {
      const h = heading((i - .5) * ds);
      x += Math.cos(h) * ds; y += Math.sin(h) * ds;
      if (i % sub === 0) pts.push({ x, y, h: heading(i * ds) });
    }
    return pts;
  }

  function context(lat) {
    const G = T.G, rel = G.sy - G.worldTop, others = [];
    live().forEach(t => t.feet.forEach(f => others.push(f)));
    return {
      lat, others,
      obst: G.obst.filter(o => o.y + o.h > rel - 80 && o.y < rel + G.vh + 80).map(o => ({ ...o, m: o.head ? 18 : 4 })),
      frames: T.frames().map(f => ({ x: f.x, y: f.y, w: f.w, h: f.h })),
      ox: G.cx, oy: G.sy + G.playY - G.worldTop, mob: G.mobile
    };
  }
  function isFree(x, y, c) {
    for (const o of c.obst) if (x > o.x - o.m && x < o.x + o.w + o.m && y > o.y - o.m && y < o.y + o.h + o.m) return false;
    for (const f of c.frames) if (x > f.x - 24 && x < f.x + f.w + 24 && y > f.y - 44 && y < f.y + f.h + 24) return false;
    return Math.hypot(x - c.ox, y - c.oy) >= 52;
  }
  const nearOther = (x, y, c) => c.others.some(o => Math.hypot(x - o.x, y - o.y) < 70);

  function candidate(mode, n, stride, k, win, c) {
    const G = T.G, first = Math.random() < .5 ? 0 : 1;
    const feet = makeWalk(mode, n, stride, k).map((p, j) => {
      const side = (j + first) % 2 ? 1 : -1;                  // +1 pie izquierdo, -1 derecho
      return { x: p.x + Math.sin(p.h) * c.lat * side + rnd(-1.2, 1.2), y: p.y - Math.cos(p.h) * c.lat * side + rnd(-1.2, 1.2), cx: p.x, cy: p.y, r: p.h * 57.2958 + 90 + rnd(-5, 5), side: side > 0 ? "L" : "R" };
    });
    let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
    feet.forEach(f => { bx0 = Math.min(bx0, f.x); bx1 = Math.max(bx1, f.x); by0 = Math.min(by0, f.y); by1 = Math.max(by1, f.y); });
    const pad = 22 * k, roomX = win.x1 - win.x0 - (bx1 - bx0) - 2 * pad, roomY = win.y1 - win.y0 - (by1 - by0) - 2 * pad;
    if (roomY < 0 || (mode !== "c" && roomX < 0)) return null;
    let tx;
    if (mode === "c") {                                       // «por la línea de tiempo»: pegado a la columna de la línea
      const lane = G.mobile ? rnd(44, 54) : G.cx + pick([-1, 1]) * rnd(20, 54);
      tx = lane - (bx0 + bx1) / 2;
    } else tx = win.x0 + pad - bx0 + rnd(0, roomX);
    const ty = win.y0 + pad - by0 + rnd(0, roomY);
    let ok = 0, near = 0;
    feet.forEach(f => { f.x += tx; f.y += ty; f.cx += tx; f.cy += ty; if (isFree(f.x, f.y, c)) ok++; if (nearOther(f.x, f.y, c)) near++; });
    if (G.mobile && feet.some(f => f.x < 33)) return null;      // en teléfono ninguna pisada pisa la columna de circulitos de la izquierda (x < 27)
    return { mode, feet, free: ok / n, near: near / n, score: ok / n - .4 * near / n };
  }

  function planTrail(m) {
    const G = T.G, k = scaleFor(G.W), win = visibleWindow(), boot = pickBoot(m.era);
    const sc = (boot.kid ? .72 : 1) * k, stride = rnd(52, 64) * sc;
    const speed = rnd(36, 78) * (G.W < 600 ? .92 : 1), dt = stride / speed, keep = clamp(Math.ceil(4.8 / dt), 6, 11);
    const wy = win.y1 - win.y0;
    const modes = wy < 420 ? ["h", "h", "h", "d", "c"] : (G.mobile ? ["c", "c", "v", "d", "h"] : ["c", "v", "v", "d", "d", "h"]);
    const ctx = context(11.5 * sc);
    let best = null;
    for (let i = 0; i < (G.mobile ? 120 : 40); i++) {         // en teléfono las tarjetas y las columnas dejan poco sitio: se prueban más recorridos
      const n = Math.round(G.mobile && wy < 520 ? rnd(7, 10) : rnd(8, 14)), cand = candidate(pick(modes), n, stride, k, win, ctx);      // en pantallas muy bajas, rastros más cortos: caben en los huecos
      if (cand && cand.free >= MIN_FREE && cand.near <= .25 && (!best || cand.score > best.score)) best = cand;
    }
    if (!best) return null;
    return { feet: best.feet, boot: boot.id, kid: boot.kid, sc, k, stride, speed, dt, keep, mode: best.mode };
  }

  // la «estela» ya no es una línea: la dan el halo y la bruma de cada pisada y los destellos que dejan
  const sparkle = (delay, big) => {
    const a = rnd(-14, 14), b = rnd(14, 40);
    return `<b class="fp-sp${big ? " big" : ""}" style="--ax:${a.toFixed(0)}px;--ay:${(a * -.4).toFixed(0)}px;--bx:${(a * 2).toFixed(0)}px;--by:${b.toFixed(0)}px;--sd:${delay}s"></b>`;
  };
  function footHTML(f, j, plan) {
    return `<i class="fp ${f.side}" style="left:${f1(f.x)}px;top:${f1(f.y)}px;--r:${f1(f.r)}deg;--s:${plan.sc.toFixed(2)};--di:${(j * plan.dt).toFixed(2)}s;--do:${((j + plan.keep) * plan.dt).toFixed(2)}s">` +
      `<svg class="fp-s" viewBox="0 0 40 96" aria-hidden="true"><use href="#bt-${plan.boot}"/></svg>${sparkle(.15, true)}${sparkle(.9, false)}</i>`;
  }

  /* =============== ciclo de vida de un rastro =============== */
  function buildTrail(m, plan) {
    const el = document.createElement("div");
    el.className = "mem"; el.dataset.id = m.id; el.dataset.boot = plan.boot;
    const first = plan.feet[0];
    el.innerHTML = plan.feet.map((f, j) => footHTML(f, j, plan)).join("") +
      `<button class="mem-btn" type="button" style="left:${f1(first.x)}px;top:${f1(first.y)}px"></button>`;
    layer.append(el);
    const tr = { m, el, feet: plan.feet, plan, seen: isSeen(m.id), gone: false, byeTimer: 0, rmTimer: 0, trigger: null, born: performance.now() };
    el.addEventListener("animationend", e => {
      if (e.animationName !== "fpout") return;
      if (e.target === el.lastElementChild.previousElementSibling) remove(tr); else e.target.style.display = "none";      // una pisada ya apagada no cuesta nada
    });
    trails.push(tr); shown.set(m.id, tr.born); relabel(tr);
    return tr;
  }

  function remove(tr) {
    tr.gone = true; clearTimeout(tr.byeTimer); clearTimeout(tr.rmTimer); tr.el.remove();
    trails = trails.filter(t => t !== tr);
    if (active) scheduleSpawn(live().length ? rnd(1300, 3000) : rnd(450, 1000));      // con otro caminante a la vista, el siguiente se hace esperar un poco más
  }
  function clearAll() {
    trails.forEach(t => { t.gone = true; clearTimeout(t.byeTimer); clearTimeout(t.rmTimer); t.el.remove(); });
    trails = []; tipHide();
  }

  // las pisadas doradas se van desvaneciendo desde donde estén
  function bye(tr) {
    if (tr.gone) return;
    tr.gone = true; clearTimeout(tr.byeTimer);
    tr.el.querySelectorAll(".fp").forEach(n => n.style.setProperty("--op0", getComputedStyle(n).opacity));
    tr.el.classList.remove("settled"); tr.el.classList.add("bye");
    tr.rmTimer = setTimeout(() => { tr.el.remove(); trails = trails.filter(t => t !== tr); scheduleSpawn(rnd(350, 800)); }, 1400);
  }

  // al cerrar el recuerdo: las pisadas que se ven se quedan quietas y doradas (4 s) y el caminante se detiene
  function settle(tr) {
    if (tr.gone) return;
    tr.el.querySelectorAll(".fp").forEach(n => {
      const o = parseFloat(getComputedStyle(n).opacity);
      if (o < .02) { n.remove(); return; }
      n.style.setProperty("--op0", clamp(o, .55, 1).toFixed(2));
    });
    tr.el.classList.remove("freeze"); tr.el.classList.add("settled");
    tr.byeTimer = setTimeout(() => bye(tr), GOLD_WAIT);
  }

  /* =============== aparecer =============== */
  function scheduleSpawn(ms) { clearTimeout(spawnT); spawnT = setTimeout(trySpawn, ms); }
  function trySpawn(p = 1) {                                    // p < 1: no siempre que se puede sale uno (llegan de a poco, no en fila)
    if (!active || document.hidden || !T.inView() || busy() || T.lbOpen() || rushing() || live().length >= budget()) return;
    if (performance.now() - lastSpawn < 700 || (p < 1 && Math.random() > p)) return;
    const m = pickMemory(); if (!m) { stats.noMem++; return; }
    const plan = planTrail(m); if (!plan) { stats.noPlan++; return; }
    stats.ok++; buildTrail(m, plan); lastSpawn = performance.now(); maybeHint();
  }
  function loop() {
    clearTimeout(loopT);
    loopT = setTimeout(() => {
      try { cull(); trySpawn(live().length ? .5 : 1); } finally { if (active) loop(); }
    }, live().length ? rnd(900, 1600) : rnd(450, 850));      // sin ningún rastro a la vista, vuelve a intentarlo antes
  }
  // un rastro sin leer que ya quedó del todo fuera de la pantalla se retira (nadie lo ve) y deja su sitio a otro
  function cull() {
    const G = T.G, rel = G.sy - G.worldTop, top = rel + G.topInset - 90, bot = rel + G.vh - G.botInset + 90;
    trails.slice().forEach(t => {
      if (t.gone || t.seen || (openM && openM.tr === t)) return;
      let y0 = 1e9, y1 = -1e9; t.feet.forEach(f => { y0 = Math.min(y0, f.y); y1 = Math.max(y1, f.y); });
      if (y1 < top || y0 > bot) remove(t);
    });
  }

  /* =============== pista inicial y etiquetas =============== */
  function maybeHint() {
    if (hinted || !T.hintDone()) return;
    hinted = true; store.set(HINT, 1);
    setTimeout(() => { if (active && !busy()) COL.toast(T.coarse() ? ui().mem_hint_touch : ui().mem_hint, 6500); }, 2400);
  }
  function relabel(tr) {
    const U = ui(), L = T.lang();
    (tr ? [tr] : trails).forEach(t => {
      const b = $(".mem-btn", t.el), txt = `${U.mem} · ${t.m.y}: ${t.m.t[L]}`;
      if (b) { b.setAttribute("aria-label", `${U.mem_open}. ${txt}`); b.dataset.t = txt; }
    });
  }

  /* =============== globo al pasar el ratón =============== */
  function tipShow(fp, e) {
    const tr = trailOf(fp); if (!tr) return;
    const U = ui(), m = tr.m;
    tipEl.className = "mem-tip" + (tr.seen ? " gold" : "");
    tipEl.innerHTML = `<b>${U.mem} · ${m.y}</b>${esc(m.t[T.lang()])}<em>${tr.seen ? U.mem_tip_gold : U.mem_tip}</em>`;
    tipEl.classList.add("on"); tipOn = true; tipMove(e);
  }
  function tipMove(e) {
    const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
    const x = clamp(e.clientX + 16, 8, innerWidth - w - 8), y = e.clientY + 22 + h > innerHeight - 8 ? e.clientY - h - 14 : e.clientY + 22;
    tipEl.style.transform = `translate3d(${x.toFixed(0)}px,${y.toFixed(0)}px,0)`;
  }
  function tipHide() { if (!tipEl) return; tipOn = false; tipEl.classList.remove("on"); }

  /* =============== el recuerdo (ventana) =============== */
  function fillModal(m) {
    const U = ui(), L = T.lang(), era = T.eras[T.eraOfYear(m.y)];
    M.eyebrow.textContent = `${U.mem} · ${m.y}`;
    M.title.textContent = m.t[L];
    M.text.textContent = m.p[L];
    M.by.textContent = `— ${m.by[L]}`;
    M.era.textContent = `${U.era} · ${era.name[L]}`;
    M.prog.textContent = `${COL.count("mem")} ${U.mem_of} ${mems.length} ${U.mem_modal_prog}`;
    M.x.setAttribute("aria-label", U.mem_close);
  }
  // abre un recuerdo: desde las pisadas (con su rastro y el punto donde se tocó) o desde su circulito dorado (reopen).
  // Si el rastro sigue a la vista se queda quieto mientras se lee.
  function openMemory(m, o = {}) {
    if (openM) return;
    const tr = o.tr || trails.find(t => t.m.id === m.id && !t.gone) || null, fresh = !isSeen(m.id);
    openM = { m, tr, trigger: o.trigger || null, fresh };
    if (tr) { clearTimeout(tr.byeTimer); tr.trigger = o.trigger || null; tr.seen = true; tr.el.classList.remove("settled"); tr.el.classList.add("freeze", "seen"); }
    if (!o.reopen) COL.collect("mem", m.id, o.from);                      // se coleccionó: brillitos hacia su circulito (y el progreso se guarda)
    fillModal(m); tipHide();
    M.root.classList.toggle("seen", !fresh);                              // uno ya coleccionado se abre dorado; uno nuevo pasa de azul a dorado
    M.root.hidden = false;
    requestAnimationFrame(() => M.root.classList.add("on"));
    if (fresh) setTimeout(() => { if (openM && openM.m === m) M.root.classList.add("seen"); }, 700);
    M.x.focus({ preventScroll: true });
    T.watchSparkles();
  }
  function openFrom(node) {
    const tr = trailOf(node); if (!tr || tr.gone || openM) return;
    const r = node.getBoundingClientRect();
    openMemory(tr.m, { tr, trigger: node.classList.contains("mem-btn") ? node : null, from: { x: r.left + r.width / 2, y: r.top + r.height / 2 } });
  }
  function closeMemory() {
    if (!openM) return;
    const { m, tr, trigger, fresh } = openM; openM = null;
    M.root.classList.remove("on");
    setTimeout(() => { if (!openM) M.root.hidden = true; }, 380);
    if (tr && !tr.gone) settle(tr);
    COL.closed("mem", m.id, fresh);                                       // se apaga el brillo del circulito y, si era nuevo, aviso con la cuenta de la época
    if (trigger && document.contains(trigger)) trigger.focus({ preventScroll: true });
  }

  /* =============== enlaces con la línea de tiempo =============== */
  function build() {
    injectDefs();
    if (!layer || !layer.isConnected) {
      layer = document.createElement("div"); layer.className = "tl2-steps"; layer.id = "tlSteps";
      T.E.world.prepend(layer);
      layer.addEventListener("click", e => { const n = e.target.closest(".fp, .mem-btn"); if (n) openFrom(n); });
      layer.addEventListener("pointerover", e => { if (e.pointerType === "mouse") { const n = e.target.closest(".fp"); if (n) tipShow(n, e); } });
      layer.addEventListener("pointermove", e => { if (tipOn) tipMove(e); });
      layer.addEventListener("pointerout", e => { if (e.pointerType === "mouse" && e.target.closest(".fp") && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest(".fp"))) tipHide(); });
    }
  }
  function onEnter() { active = true; build(); loop(); scheduleSpawn(900); }
  function onLeave() {
    active = false; clearTimeout(loopT); clearTimeout(spawnT); clearAll();
    if (openM) { openM = null; M.root.classList.remove("on"); M.root.hidden = true; }
  }
  function onLang() { relabel(); if (openM) fillModal(openM.m); }
  // al cruzar a otra época, las pisadas azules de la anterior se desvanecen (en pantalla solo hay recuerdos de la época que muestra la columna)
  function onEra() {
    if (!active) return;
    const era = T.era();
    live().forEach(t => { if (t.m.era !== era && !t.seen) bye(t); });
    scheduleSpawn(600);
  }

  window.MEM = {
    busy,
    init(tl) {
      T = tl.api(); mems = D.memories.map((m, i) => ({ ...m, i, era: T.eraOfYear(m.y) }));
      Object.assign(M, { root: $("#mm"), card: $("#mmCard"), x: $("#mmX"), eyebrow: $("#mmM"), title: $("#mmT"), text: $("#mmP"), by: $("#mmBy"), era: $("#mmE"), prog: $("#mmProg") });
      tipEl = document.createElement("div"); tipEl.className = "mem-tip"; tipEl.setAttribute("aria-hidden", "true"); document.body.append(tipEl);
      // los circulitos de la derecha (collection.js) guardan lo descubierto: tocar uno dorado vuelve a abrir su recuerdo
      COL.register("mem", mems.map(m => ({ id: m.id, era: m.era, ord: m.y, tip: L => ({ b: `${D.ui[L].mem} · ${m.y}`, t: m.t[L] }) })),
        (id, trigger) => { const m = mems.find(x => x.id === id); if (m) openMemory(m, { trigger, reopen: true }); });
      M.root.addEventListener("click", e => { if (e.target.closest("[data-close]")) closeMemory(); });
      M.root.addEventListener("wheel", e => { if (!e.target.closest(".mm-card")) e.preventDefault(); }, { passive: false });
      M.root.addEventListener("touchmove", e => { if (!e.target.closest(".mm-card")) e.preventDefault(); }, { passive: false });
      document.addEventListener("keydown", e => {
        if (!openM) return;
        if (e.key === "Escape") closeMemory(); else if (e.key === "Tab") { e.preventDefault(); M.x.focus(); }
        else if (/^(Arrow(Up|Down)|Page(Up|Down)|Home|End)$/.test(e.key) && M.card.scrollHeight <= M.card.clientHeight + 1) e.preventDefault();   // la línea de atrás no se mueve
      });
      tl.on("enter", onEnter); tl.on("leave", onLeave); tl.on("layout", clearAll); tl.on("lang", onLang); tl.on("era", onEra);
    },
    // ¿hay alguna pisada de un rastro vivo dentro de este rectángulo (coordenadas del mundo)? Los marcos lo usan para no taparlas
    avoid(x, y, w, h) {
      return live().some(t => t.feet.some(f => f.x > x - 26 && f.x < x + w + 26 && f.y > y - 40 && f.y < y + h + 40));
    },
    // solo para pruebas
    _state: () => ({ seen: COL._state().mem, live: live().length, total: mems.length, open: !!openM, budget: T ? budget() : 0, stats: { ...stats } }),
    _reset() { COL.reset(); },
    _spawn: trySpawn
  };
})();
