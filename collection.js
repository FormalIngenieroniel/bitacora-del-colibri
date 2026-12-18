/* Colección: en cada época hay dos columnas de circulitos a los lados de la pantalla.
   Izquierda = fotos sin fecha (marcos colgados). Derecha = recuerdos (pisadas fantasma).
   Cada circulito es un hallazgo de la época: vacío hasta que se descubre, dorado cuando ya se tiene.
   Al abrir algo, unos brillitos viajan hasta su circulito y lo encienden; tocar un circulito dorado lo vuelve a abrir.
   Lo coleccionado no vuelve a salir. El progreso queda en el navegador (localStorage). */
(() => {
  "use strict";
  const D = window.TL_DATA;
  if (!D) return;

  const $ = (s, r = document) => r.querySelector(s);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const KEY = { mem: "bitacora.recuerdos.vistos", ph: "bitacora.fotos.vistas" }, INTRO = "bitacora.col.intro";
  const SIDE = { ph: "l", mem: "r" };                                    // fotos a la izquierda, recuerdos a la derecha
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento: solo dura la visita */ } }
  };

  /* =============== estado =============== */
  const sets = { mem: new Set(store.get(KEY.mem, [])), ph: new Set(store.get(KEY.ph, [])) };
  const list = { mem: [], ph: [] };           // por tipo: [{ id, era, ord, tip(L) → { b, t } }]
  const opener = {};                          // por tipo: (id, trigger) → abre el visor de ese hallazgo
  let T = null, G = null, active = false, railEra = -1, introShown = !!store.get(INTRO, 0);
  let ghostRef = null, focusBack = null, token = 0, swapT = 0, revertT = 0, holdT = 0, toastT = 0, tipT = 0, relT = 0;
  const R = {}, X = {};                       // R: las dos columnas; X: capa de efectos, brillo fijo, globo, aviso y progreso

  const ui = () => D.ui[T.lang()];
  const find = (kind, id) => list[kind].find(it => it.id === id);
  const has = (kind, id) => sets[kind].has(id);
  const inEra = (kind, era) => list[kind].filter(it => it.era === era);
  const got = (kind, era) => list[kind].filter(it => has(kind, it.id) && (era == null || it.era === era)).length;
  const total = (kind, era) => (era == null ? list[kind].length : inEra(kind, era).length);

  /* =============== iconos de cabecera =============== */
  const FOOT = "M22 3C31 3 37 10 37.6 21C38.2 32 36.2 42 33.6 49C32.4 53 31.4 56 30.4 58.4Q21 55.6 12 58.4C8.6 47 4.6 36 4.4 25C4.2 12 11 3 22 3ZM10.2 68.4Q21 66 31.8 68.4C33.4 76 33.2 83 30.6 89.4C29 93.2 25.4 94.6 21 94.6C16.6 94.6 13 93.2 11.4 89.4C8.8 83 8.6 76 10.2 68.4Z";
  const ICON = {
    ph: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="1.6"/><path d="M6.5 16.2l3.8-4.4 2.9 3 2-2 2.8 3.4"/><circle cx="9" cy="9.6" r="1.3"/></svg>`,
    mem: `<svg viewBox="0 0 40 96" aria-hidden="true"><path d="${FOOT}"/></svg>`
  };

  /* =============== las columnas =============== */
  function buildRails() {
    if (R.l) return;
    ["l", "r"].forEach(s => {
      const root = document.createElement("div"); root.className = `col col-${s}`; root.setAttribute("role", "group");
      root.innerHTML = `<div class="col-in"></div>`;
      document.body.append(root); R[s] = { root, inner: root.firstChild };
    });
    X.fx = document.createElement("div"); X.fx.className = "col-fx"; X.fx.setAttribute("aria-hidden", "true");
    X.ghost = document.createElement("i"); X.ghost.className = "col-ghost"; X.fx.append(X.ghost);
    X.tip = document.createElement("div"); X.tip.className = "col-tip"; X.tip.setAttribute("aria-hidden", "true");
    X.toast = document.createElement("div"); X.toast.className = "mem-toast"; X.toast.setAttribute("role", "status");
    X.prog = document.createElement("p"); X.prog.className = "mem-prog";
    document.body.append(X.fx, X.tip, X.toast);
    const ask = $("#page-memoria .ask"); if (ask) ask.before(X.prog);
    X.prog.addEventListener("click", e => { if (e.target.closest(".mem-reset")) reset(); });
    ["l", "r"].forEach(s => {
      const root = R[s].root;
      root.addEventListener("click", e => {
        const b = e.target.closest(".bead"), ic = e.target.closest(".col-ic");
        if (b) beadTap(b);
        else if (ic) tipFlash(ic);                                       // en táctil el icono de cabecera cuenta «n de t» al tocarlo
      });
      root.addEventListener("pointerover", e => { if (e.pointerType === "mouse") { const n = e.target.closest(".bead, .col-ic"); if (n) tipShow(n); } });
      root.addEventListener("pointerout", e => { if (e.pointerType === "mouse" && e.target.closest(".bead, .col-ic")) tipHide(); });
      root.addEventListener("focusin", e => { const n = e.target.closest(".bead"); if (n && n.matches(":focus-visible")) tipShow(n); });
      root.addEventListener("focusout", tipHide);
    });
  }

  // posiciones (y del centro) de n circulitos en una columna; en el teléfono la esfera tapa la columna izquierda: se reparte arriba y abajo de ella
  function spots(n, orbBand) {
    const top = G.topInset + 22, bottom = G.vh - G.botInset - 22, IC = 30, MAX = G.mobile ? 24 : 27, MIN = 19, play = G.playY;
    if (!orbBand) {
      const step = clamp((bottom - top - IC) / Math.max(1, n), MIN, MAX), H = IC + n * step;
      const y0 = clamp(play - H / 2, top, Math.max(top, bottom - H));
      return { ic: y0 + IC / 2, ys: Array.from({ length: n }, (_, i) => y0 + IC + step * (i + .5)) };
    }
    const b0 = play - 46, b1 = play + 46, A = b0 - top - IC, B = bottom - b1;
    let step = Math.min(MAX, Math.max(MIN, (A + B) / Math.max(1, n)));
    let na = Math.min(Math.floor(A / step), Math.ceil(n / 2)), nb = n - na;
    const kb = Math.floor(B / step); if (nb > kb) { nb = kb; na = n - nb; }
    if (na < 0) { na = 0; nb = n; }
    const ys = [];
    for (let j = na - 1; j >= 0; j--) ys.push(b0 - step * (j + .5));
    for (let j = 0; j < nb; j++) ys.push(b1 + step * (j + .5));
    return { ic: (ys.length ? ys[0] : b1) - (IC / 2 + step / 2), ys };
  }

  function beadHTML(kind, it, y) {
    const on = has(kind, it.id);
    return `<button class="bead k${kind}${on ? " on" : ""}" type="button" data-k="${kind}" data-id="${it.id}" style="top:${y.toFixed(1)}px"${on ? "" : ' aria-disabled="true"'}><i></i></button>`;
  }

  function paint() {                                  // dibuja las dos columnas de la época que se muestra
    if (!R.l || railEra < 0) return;
    const fa = document.activeElement, keep = fa && fa.classList && fa.classList.contains("bead") && fa.closest(".col") ? { k: fa.dataset.k, id: fa.dataset.id } : null;
    const tf = X.tip && X.tip.classList.contains("on") && tipFor ? { ...tipFor, timed: tipTimed } : null;
    ["ph", "mem"].forEach(kind => {
      const s = SIDE[kind], its = inEra(kind, railEra).sort((a, b) => a.ord - b.ord || (a.id < b.id ? -1 : 1));
      const sp = spots(its.length, s === "l" && G.mobile);
      R[s].inner.innerHTML = `<span class="col-ic k${kind}" data-k="${kind}" style="top:${sp.ic.toFixed(1)}px">${ICON[kind]}</span>` + its.map((it, i) => beadHTML(kind, it, sp.ys[i] != null ? sp.ys[i] : -99)).join("");
      R[s].root.classList.toggle("empty", !its.length);
    });
    label(); doneMarks();
    if (ghostRef) ghostPlace(ghostRef.kind, ghostRef.id, false);
    if (keep) { const nb = beadEl(keep.k, keep.id); if (nb) nb.focus({ preventScroll: true }); }        // el teclado no pierde su sitio al repintar
    if (tf) {                                         // el globo abierto sigue a su circulito; si ya no está en la columna (otra época), se apaga
      const n = tf.ic ? R[SIDE[tf.ic]].root.querySelector(".col-ic") : beadEl(tf.k, tf.id);
      if (n) { if (tf.timed) tipFlash(n); else tipShow(n); } else tipHide();
    }
  }
  function label() {
    const U = ui();
    ["ph", "mem"].forEach(kind => {
      const s = SIDE[kind], n = got(kind, railEra), t = total(kind, railEra);
      R[s].root.setAttribute("aria-label", `${kind === "ph" ? U.col_ph_l : U.col_mem_l}: ${n} ${U.mem_of} ${t}`);
      $$beads(s).forEach(b => {
        const it = find(kind, b.dataset.id); if (!it) return; const tp = it.tip(T.lang());
        b.setAttribute("aria-label", has(kind, it.id) ? `${tp.b}: ${tp.t}. ${kind === "ph" ? U.col_again_ph : U.col_again_mem}` : (kind === "ph" ? `${U.col_new_ph}. ${when(it, true)}` : U.col_new_mem));
      });
    });
  }
  const $$beads = s => [...R[s].root.querySelectorAll(".bead")];
  const beadEl = (kind, id) => R[SIDE[kind]] && R[SIDE[kind]].root.querySelector(`.bead[data-id="${id}"]`);
  function doneMarks() { ["ph", "mem"].forEach(kind => { const t = total(kind, railEra); R[SIDE[kind]].root.classList.toggle("done", t > 0 && got(kind, railEra) >= t); }); }

  // la columna muestra la época que se pide; con cambio de época se funde (instant = sin espera, para poder apuntar a un circulito ya)
  function show(era, instant) {
    if (era === railEra && !instant) return;
    if (era === railEra) { paint(); return; }
    railEra = era; clearTimeout(swapT);
    if (instant || !R.l.root.classList.contains("show")) { paint(); return; }
    R.l.inner.classList.add("swap"); R.r.inner.classList.add("swap");
    swapT = setTimeout(() => { paint(); requestAnimationFrame(() => { R.l.inner.classList.remove("swap"); R.r.inner.classList.remove("swap"); }); }, 220);
  }
  function sync() {                                   // las columnas solo se ven con la línea de tiempo en pantalla
    if (!R.l) return;
    const on = active && (G.cover || performance.now() < holdT);
    R.l.root.classList.toggle("show", on); R.r.root.classList.toggle("show", on);
  }
  const hold = ms => { holdT = Math.max(holdT, performance.now() + ms); sync(); setTimeout(sync, ms + 20); };

  /* =============== globo (ratón / foco / toque) =============== */
  // pista de una foto que falta: en qué años cuelga su marco (siempre dentro de la época de su columna); plain = sin marcas, para lectores de pantalla
  function when(it, plain) {
    const U = ui(), s = it.span; if (!s) return "";
    const y = v => plain ? String(v) : `<strong>${v}</strong>`;
    return (s[0] === s[1] ? U.col_when_ph1 : U.col_when_ph).replace("{a}", y(s[0])).replace("{b}", y(s[1]));
  }
  let tipFor = null, tipTimed = false;               // a qué apunta el globo abierto y si se apaga solo (los toques)
  function tipShow(n) {
    const U = ui(), L = T.lang();
    let html, anchor;
    tipFor = n.classList.contains("col-ic") ? { ic: n.dataset.k } : { k: n.dataset.k, id: n.dataset.id };
    if (n.classList.contains("col-ic")) {
      const kind = n.dataset.k; anchor = n;
      html = `<b>${kind === "ph" ? U.col_ph_l : U.col_mem_l}</b>${got(kind, railEra)} ${U.mem_of} ${total(kind, railEra)}`;
    } else {
      const kind = n.dataset.k, it = find(kind, n.dataset.id); if (!it) return; anchor = n;
      if (has(kind, it.id)) { const tp = it.tip(L); html = `<b>${esc(tp.b)}</b>${esc(tp.t)}<em>${kind === "ph" ? U.col_again_ph : U.col_again_mem}</em>`; }
      else html = `<b>${kind === "ph" ? U.col_new_ph : U.col_new_mem}</b>${kind === "ph" ? when(it) + " ✦" : U.col_how_mem}`;
    }
    X.tip.innerHTML = html; X.tip.classList.add("on");
    const r = anchor.getBoundingClientRect(), w = X.tip.offsetWidth, h = X.tip.offsetHeight, left = r.left < innerWidth / 2;
    const x = left ? r.right + 10 : r.left - w - 10, y = clamp(r.top + r.height / 2 - h / 2, 8, innerHeight - h - 8);
    X.tip.style.transform = `translate3d(${clamp(x, 8, innerWidth - w - 8).toFixed(0)}px,${y.toFixed(0)}px,0)`;
  }
  function tipFlash(n) { tipShow(n); clearTimeout(tipT); tipTimed = true; tipT = setTimeout(tipHide, 2600); }      // toque: el globo se apaga solo
  function tipHide() { clearTimeout(tipT); tipFor = null; tipTimed = false; if (X.tip) X.tip.classList.remove("on"); }

  function beadTap(b) {
    const kind = b.dataset.k, id = b.dataset.id;
    if (has(kind, id)) { tipHide(); open(kind, id, b); return; }
    tipFlash(b);                                                         // sin descubrir: dice dónde encontrarlo
    b.classList.remove("nope"); void b.offsetWidth; b.classList.add("nope");
  }

  /* =============== avisos y progreso =============== */
  function toast(msg, ms = 3400) {
    X.toast.textContent = msg; X.toast.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(() => X.toast.classList.remove("on"), ms);
  }
  const toastOff = () => { clearTimeout(toastT); if (X.toast) X.toast.classList.remove("on"); };
  function renderProg() {
    if (!X.prog || !T) return;
    const U = ui(), nm = got("mem"), tm = total("mem"), np = got("ph"), tp = total("ph");
    X.prog.innerHTML = `<span>${U.mem_prog}: <b>${nm}</b> ${U.mem_of} ${tm}</span><span>${U.col_ph_prog}: <b>${np}</b> ${U.mem_of} ${tp}</span>` + (nm + np ? `<button type="button" class="mem-reset">${U.mem_reset}</button>` : "");
    X.prog.classList.toggle("all", nm >= tm && np >= tp);
  }
  function reset() {
    sets.mem.clear(); sets.ph.clear(); store.set(KEY.mem, []); store.set(KEY.ph, []);
    release(); paint(); renderProg(); toast(ui().mem_reset + " ✦", 2400);
  }

  /* =============== brillitos: del hallazgo a su circulito =============== */
  const mix = (a, b, u) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * u)).join(",")})`;
  function center(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  function fly(a, b, kind) {
    const dx = b.x - a.x, dy = b.y - a.y, dist = Math.hypot(dx, dy) || 1, nx = -dy / dist, ny = dx / dist;
    const base = clamp(dist * .5 + 480, 720, 1180), c0 = kind === "mem" ? [186, 228, 255] : [236, 240, 252], c1 = [255, 226, 150];
    const N = T.coarse() ? 14 : 20;                         // en táctil, menos brillitos (menos capas que componer)
    for (let i = 0; i < N; i++) {
      const head = i < 4, z = head ? rnd(13, 17) : rnd(5, 10), delay = i * 30 + rnd(0, 22), dur = base * rnd(.92, 1.08);
      const bend = (i % 2 ? 1 : -1) * rnd(.06, .3) * Math.min(dist, 460);
      const sx = a.x + rnd(-10, 10), sy = a.y + rnd(-10, 10), ex = b.x + rnd(-1.5, 1.5), ey = b.y + rnd(-1.5, 1.5);
      const cx = (sx + ex) / 2 + nx * bend, cy = (sy + ey) / 2 + ny * bend;
      const el = document.createElement("i"); el.className = head ? "col-sp hd" : "col-sp"; el.style.setProperty("--z", z.toFixed(1) + "px"); el.style.color = mix(c0, c1, head ? 0 : (i % 3 ? .0 : .55)); X.fx.append(el);
      const kf = [], S = 16;
      for (let k = 0; k <= S; k++) {
        const t = k / S, e = t * t * (3 - 2 * t) * .86 + t * .14, ie = 1 - e;
        const x = ie * ie * sx + 2 * ie * e * cx + e * e * ex, y = ie * ie * sy + 2 * ie * e * cy + e * e * ey;
        const sc = head ? (t < .2 ? .5 + t * 2.5 : 1 - (t - .2) * .5) : (t < .25 ? .4 + t * 2.4 : 1 - (t - .25) * .72);
        const op = t < .1 ? t * 10 : t > .9 ? (1 - t) * 10 : 1;
        kf.push({ offset: t, transform: `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(t * 200).toFixed(0)}deg) scale(${sc.toFixed(2)})`, opacity: op, ...(head ? { color: mix(c0, c1, clamp((t - .5) / .45, 0, 1)) } : {}) });      // solo las cabezas cambian de color: animar «color» obliga a repintar en cada fotograma
      }
      el.animate(kf, { duration: dur, delay, fill: "both", easing: "linear" }).onfinish = () => el.remove();
    }
    return base;
  }
  function ripple(p, n = 2) {
    for (let i = 0; i < n; i++) {
      const r = document.createElement("i"); r.className = "col-rp"; r.style.cssText = `--x:${p.x.toFixed(1)}px;--y:${p.y.toFixed(1)}px;animation-delay:${i * 190}ms`;
      r.addEventListener("animationend", () => r.remove(), { once: true }); X.fx.append(r);
    }
  }

  // el brillo fijo sobre el circulito (por encima de la ventana) mientras el hallazgo está abierto
  function ghostPlace(kind, id, anim) {
    const b = beadEl(kind, id); if (!b) return;
    const p = center(b); X.ghost.className = `col-ghost k${kind}${anim ? " hop" : ""} on`;
    X.ghost.style.translate = `${p.x.toFixed(1)}px ${p.y.toFixed(1)}px`;          // «translate» y no «transform»: el latido usa «scale» y debe girar sobre su propio centro
  }
  function ghostTo(kind, id) {                         // pasar a otra foto en el visor: el brillo salta a su circulito
    const it = find(kind, id); if (!it || !ghostRef) return;
    ghostRef = { kind, id };
    if (railEra !== it.era) show(it.era, true);
    ghostPlace(kind, id, true); ripple(center(beadEl(kind, id) || X.ghost), 1);
  }
  function release() {
    ghostRef = null; token++;
    if (X.ghost) X.ghost.classList.remove("on");
    if (R.l) $$beads("l").concat($$beads("r")).forEach(b => b.classList.remove("aim"));
  }

  // anuncia un hallazgo: apunta al circulito, lanza los brillitos y, al llegar, lo enciende
  function announce(kind, it, from, fresh) {
    clearTimeout(revertT); clearTimeout(relT); hold(5200); toastOff(); tipHide();
    if (railEra !== it.era) { show(it.era, true); revertT = setTimeout(() => { if (railEra !== T.era()) show(T.era()); }, 9000); }
    const bead = beadEl(kind, it.id); if (!bead) return;
    const to = center(bead), a = from || { x: innerWidth / 2, y: innerHeight / 2 }, tk = ++token;
    ghostRef = { kind, id: it.id };
    bead.classList.add("aim");
    const ms = matchMedia("(prefers-reduced-motion:reduce)").matches ? 170 : fly(a, to, kind);          // con «reducir movimiento» no hay vuelo: el circulito se enciende casi de inmediato
    setTimeout(() => {
      bead.classList.remove("aim");
      if (tk !== token || !bead.isConnected) {                             // se cerró antes de llegar: igual queda encendido
        if (fresh) { const b2 = beadEl(kind, it.id); if (b2) { b2.classList.add("on"); b2.removeAttribute("aria-disabled"); } label(); doneMarks(); }
        return;
      }
      if (fresh) { bead.classList.add("on"); bead.removeAttribute("aria-disabled"); label(); }
      bead.classList.remove("pop"); void bead.offsetWidth; bead.classList.add("pop");
      ripple(center(bead), fresh ? 2 : 1); ghostPlace(kind, it.id, false);
      if (fresh) doneMarks();
      setTimeout(() => bead.classList.remove("pop"), 1000);
    }, ms * .94);
  }
  function celebrate(kind) {                          // la columna se completó: una ola de luz de arriba abajo
    $$beads(SIDE[kind]).forEach((b, i) => setTimeout(() => { b.classList.remove("wave"); void b.offsetWidth; b.classList.add("wave"); }, 260 + i * 110));
  }

  /* =============== lo que usan los demás módulos =============== */
  // marca un hallazgo como coleccionado (si es nuevo) y lanza la animación hacia su circulito. Devuelve true si era nuevo.
  function collect(kind, id, from) {
    const it = find(kind, id); if (!it) return false;
    const fresh = !has(kind, id); focusBack = null;
    if (fresh) { sets[kind].add(id); store.set(KEY[kind], [...sets[kind]]); renderProg(); }
    announce(kind, it, from, fresh);
    return fresh;
  }
  // tocar un circulito dorado: lo vuelve a abrir (el brillo apunta otra vez a su sitio)
  function open(kind, id, trigger) {
    const it = find(kind, id), fn = opener[kind]; if (!it || !fn) return;
    focusBack = trigger && trigger.classList && trigger.classList.contains("bead") ? { kind, id } : null;
    announce(kind, it, null, false); fn(id, trigger);
  }
  // al cerrar el hallazgo: se apaga el brillo y, si era nuevo, un aviso con la cuenta de la época
  function closed(kind, id, fresh) {
    release();
    if (focusBack && focusBack.kind === kind) { const nb = beadEl(kind, focusBack.id); if (nb) nb.focus({ preventScroll: true }); }
    focusBack = null;
    if (!fresh) return;
    const it = find(kind, id); if (!it) return;
    const U = ui(), n = got(kind, it.era), t = total(kind, it.era), all = got(kind) >= total(kind), eraDone = n >= t;
    let msg, ms = 3200;
    if (eraDone) setTimeout(() => { if (railEra === it.era) celebrate(kind); }, 340);          // la columna se completó: ola de luz al destaparse
    if (all) { msg = kind === "mem" ? U.mem_all : U.col_ph_all; ms = 6000; }
    else if (eraDone) { msg = kind === "mem" ? U.mem_era_done : U.col_ph_era_done; ms = 6000; }
    else if (!introShown) { msg = T.coarse() ? U.col_intro_touch : U.col_intro; ms = 7500; introShown = true; store.set(INTRO, 1); }
    else msg = `${kind === "mem" ? U.mem_found : U.col_found_ph} · ${n} ${U.mem_of} ${t} ${U.col_this_era}`;
    clearTimeout(relT); relT = setTimeout(() => toast(msg, ms), 450);
  }

  function register(kind, items, fn) { list[kind] = items; if (fn) opener[kind] = fn; if (T) { renderProg(); if (railEra >= 0) paint(); } }

  /* =============== enlaces con la línea de tiempo =============== */
  function onEnter() { active = true; buildRails(); show(T.era(), true); sync(); renderProg(); }
  function onLeave() {
    active = false; release(); tipHide(); toastOff(); clearTimeout(relT); sync();
    if (X.fx) X.fx.querySelectorAll(".col-sp, .col-rp").forEach(n => n.remove());
  }
  function onLang() { if (!R.l) return; label(); renderProg(); }
  let rz = 0;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (active) paint(); }, 260); });

  window.COL = {
    init(tl) {
      T = tl.api(); G = T.G;
      list.ph = T.photos().map(p => ({ id: p.id, era: p.era, ord: (p.from + p.to) / 2, span: T.photoSpan(p), tip: L => { const x = T.photoTip(p); return { b: `${D.ui[L].col_ph} · ${x.meta}`, t: x.title }; } }));
      opener.ph = (id, trigger) => T.openPhoto(id, trigger);
      tl.on("enter", onEnter); tl.on("leave", onLeave); tl.on("lang", onLang);
      tl.on("layout", () => { if (active) paint(); });
      tl.on("era", () => { if (active) { clearTimeout(revertT); show(T.era()); } });
      tl.on("cover", sync);
    },
    register, has, collect, closed, release, ghostTo, toast, toastOff, reset,
    count: (kind, era) => got(kind, era), total: (kind, era) => total(kind, era),
    // solo para pruebas
    _state: () => ({ mem: [...sets.mem], ph: [...sets.ph], era: railEra, beads: R.l ? { l: $$beads("l").length, r: $$beads("r").length, lOn: $$beads("l").filter(b => b.classList.contains("on")).length, rOn: $$beads("r").filter(b => b.classList.contains("on")).length } : null, ghost: !!ghostRef })
  };
})();
