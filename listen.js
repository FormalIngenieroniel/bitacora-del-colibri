// Sala III · Colombia escucha: «el bosque de los cantos». Primero el visitante se presenta (nombre, país y rol);
// luego el bosque se recorre de lado: el cielo y cinco árboles (cada uno guarda una pregunta del documento oficial)
// con colibríes que cantan las respuestas de América. Al escucharlas se vuelven dorados y el árbol recupera sus
// colores desde la raíz. Bajo tierra, en vertical, están todos los cantos por orden de llegada; el cronosaurio de
// Villa de Leyva acompaña el descenso con datos de Colombia y, al fondo, esperan su guarida y una semilla para
// sembrar el tuyo. Fase 1: solo frente; se guarda en este dispositivo.
(() => {
  "use strict";
  const D = window.LISTEN_DATA, A = window.LISTEN_ART;
  if (!D || !A) return;

  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  let O = { lang: () => "es", coarse: false, reduce: false };
  const L = () => O.lang(), U = () => D.ui[L()] || D.ui.es;
  const TREES = D.trees, NT = TREES.length, TI = Object.fromEntries(TREES.map((t, i) => [t.id, i]));
  const TDEF = TREES.map(t => A.trees[t.id]);
  const NS = NT + 1;                       // estaciones del bosque: el cielo y los 5 árboles
  const K = D.kronos;
  // bajo tierra se baja por eras: cada día más viejo es una capa más antigua (del humus de hoy a la roca madre)
  const ERAS = ["humus", "arcilla", "carbon", "lutita", "roca"];
  const SPEAK = { humus: ["hormiga", "lombriz", "armadillo"], arcilla: ["tiesto", "armadillo", "tunjo"], carbon: ["helecho", "culebra", "tortuga"], lutita: ["amonita", "pez", "esmeralda"], roca: ["tunjo", "esmeralda"] };
  // lo que espera enterrado en cada era, cada cosa en su hueco (todas se pueden tocar)
  const FINDS = { humus: ["lombriz", "brujula", "hormigas", "linterna", "hueso"], arcilla: ["cueva", "vasija", "cofre", "colmillo"], carbon: ["titanoboa", "tortuga", "hoja", "ambar"], lutita: ["amonita", "esmeralda", "pez"], roca: ["geoda", "oro"] };
  const TOGGLE = new Set(["lombriz", "cofre", "linterna", "vasija"]);   // se abren/encienden y se cierran/apagan
  const GOLD = new Set(["cofre", "esmeralda", "oro", "geoda", "ambar"]);

  /* ---------- colores ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const B = rgb(b); return "#" + rgb(a).map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const tvars = c => `--tc:${c};--t1:${mix(c, "#ffffff", .35)};--t2:${mix(c, "#06070d", .45)}`;

  /* ---------- lo que guarda este dispositivo ---------- */
  const KEY = { me: "bitacora.voz.yo", own: "bitacora.voz.cantos", heard: "bitacora.voz.oidos", quick: "bitacora.voz.trinos", finds: "bitacora.voz.hallazgos" };
  const MEM = {};
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); if (v != null) return JSON.parse(v); } catch { } return k in MEM ? MEM[k] : d; },
    set(k, v) { MEM[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
    del(k) { delete MEM[k]; try { localStorage.removeItem(k); } catch { } }
  };
  let me = store.get(KEY.me, null), own = store.get(KEY.own, []), quick = store.get(KEY.quick, null);
  if (!Array.isArray(own)) own = [];
  // el visitante de otro planeta ahora es el cronosaurio: las respuestas que ya le habían dado pasan a él
  if (own.some(o => o && o.tree === "alien")) { own = own.map(o => o && o.tree === "alien" ? { ...o, tree: "kronos" } : o); store.set(KEY.own, own); }
  const heard = new Set(store.get(KEY.heard, []));
  const saveHeard = () => store.set(KEY.heard, [...heard]);
  // lo que ya desenterró, cada hallazgo por su sitio («día|tipo|cuál»): uno que se repite más abajo es otro hallazgo y
  // aparece tapado aunque el primero ya esté a la vista (lo guardado antes por tipo se descarta)
  const found = new Set(store.get(KEY.finds, []).filter(x => typeof x === "string" && x.split("|").length === 3));

  /* ---------- cantos: los de ejemplo + los del visitante ---------- */
  const T0 = Date.now();
  const SAMPLE = D.answers.map((a, i) => ({ id: "ej" + i, tree: a.tree, t: T0 - a.m * 60000, name: a.name, co: a.co, role: a.role, txt: { es: a.es, en: a.en }, sample: true }));
  let ALL = [];
  const rebuild = () => { ALL = [...own.map(o => ({ ...o, mine: true })), ...SAMPLE].sort((a, b) => b.t - a.t); };
  rebuild();
  const byId = id => ALL.find(a => a.id === id);
  const textOf = a => a.txt ? (a.txt[L()] || a.txt.es) : a.text;
  const ofTree = id => ALL.filter(a => a.tree === id);
  const isHeard = a => !!a && (a.mine || heard.has(a.id));
  const forest = () => ALL.filter(a => a.tree !== "kronos");
  const treeOf = a => a.tree === "kronos" ? K : TREES[TI[a.tree]];
  const qOf = a => a.mine && a.q ? a.q : treeOf(a).q[L()];

  /* ---------- países, roles y banderas ---------- */
  const CO = Object.fromEntries(D.countries.map(c => [c.id, c]));
  const coName = id => CO[id] ? CO[id][L()] : "";
  const roleName = id => { const r = D.roles.find(x => x.id === id); return r ? r[L()] : ""; };
  const FLAG_OK = (() => {   // Windows no pinta banderas emoji: allí va el código del país
    try {
      const c = document.createElement("canvas"); c.width = c.height = 22;
      const x = c.getContext("2d", { willReadFrequently: true }); x.textBaseline = "top"; x.font = "18px sans-serif"; x.fillText("\u{1F1E8}\u{1F1F4}", 0, 0);
      const d = x.getImageData(0, 0, 22, 22).data;
      for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 60 && (Math.abs(d[i] - d[i + 1]) > 40 || Math.abs(d[i + 1] - d[i + 2]) > 40)) return true;
    } catch { }
    return false;
  })();
  const flagEmoji = id => String.fromCodePoint(...[...id].map(ch => 0x1F1A5 + ch.charCodeAt(0)));
  const flag = id => !id ? "" : FLAG_OK && id !== "XX"
    ? `<span class="vz-fl" role="img" aria-label="${esc(fmt(U().flag, { c: coName(id) }))}">${flagEmoji(id)}</span>`
    : `<span class="vz-fl vz-flc" aria-hidden="true">${id === "XX" ? "✦" : esc(id)}</span>`;
  const GUESS = (() => { const r = ((navigator.language || "").split("-")[1] || "").toUpperCase(); return CO[r] && r !== "XX" ? r : ""; })();
  const who = a => `${flag(a.co)}<b>${esc(a.name || "")}</b><span>${esc(coName(a.co))}${a.role ? " · " + esc(roleName(a.role)) : ""}</span>`;

  /* ---------- fechas ---------- */
  const dayKey = t => { const d = new Date(t); return d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate(); };
  // cada formateador se crea una vez por idioma: crearlo era lo caro (uno por estrato en cada dibujo); el texto es el mismo
  const FMT = {};
  const fmtOf = (k, mk) => FMT[L() + k] || (FMT[L() + k] = mk(L()));
  function ago(t) {
    const s = (Date.now() - t) / 1000;
    if (s < 50) return U().now;
    const r = fmtOf("r", l => new Intl.RelativeTimeFormat(l, { numeric: "auto" }));
    if (s < 3600) return r.format(-Math.round(s / 60), "minute");
    if (s < 86400) return r.format(-Math.round(s / 3600), "hour");
    return r.format(-Math.round(s / 86400), "day");
  }
  function dayLabel(t) {
    const k = dayKey(t), now = new Date(), y = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
    if (k === dayKey(now)) return U().today;
    if (k === dayKey(y)) return U().yesterday;
    const s = fmtOf("w", l => new Intl.DateTimeFormat(l, { weekday: "long" })).format(new Date(t));
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const dayDate = t => fmtOf("d", l => new Intl.DateTimeFormat(l, { day: "numeric", month: "long" })).format(new Date(t));

  /* ---------- estructura ---------- */
  const DEFS = `<svg class="vz-defs" aria-hidden="true" focusable="false"><defs>
    <linearGradient id="vzTrunkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3264"/><stop offset="1" stop-color="#0c0f26"/></linearGradient>
    <linearGradient id="vzTrunkBG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2350"/><stop offset="1" stop-color="#090b1e"/></linearGradient>
    <linearGradient id="vzWaxG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2c3462"/><stop offset=".5" stop-color="#525d92"/><stop offset="1" stop-color="#232a55"/></linearGradient>
    <linearGradient id="vzCrownG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22426a"/><stop offset="1" stop-color="#101a38"/></linearGradient>
    <linearGradient id="vzCrownBG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#162b4e"/><stop offset="1" stop-color="#0a1128"/></linearGradient>
    <linearGradient id="vzLeafG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55679a"/><stop offset="1" stop-color="#1b2247"/></linearGradient>
    <linearGradient id="vzLeafBG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4a7c"/><stop offset="1" stop-color="#141a3a"/></linearGradient>
    <radialGradient id="vzLampG"><stop offset="0" stop-color="#fffbe9"/><stop offset=".5" stop-color="#f3e0a6"/><stop offset="1" stop-color="#c9a24a"/></radialGradient>
    <radialGradient id="vzHaloG"><stop offset="0" stop-color="#f3e0a6" stop-opacity=".55"/><stop offset=".38" stop-color="#f3e0a6" stop-opacity=".16"/><stop offset="1" stop-color="#f3e0a6" stop-opacity="0"/></radialGradient>
    <linearGradient id="vzSoilG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1629"/><stop offset=".3" stop-color="#150f1d"/><stop offset="1" stop-color="#17111d"/></linearGradient>
    <linearGradient id="vzMtnG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c2353"/><stop offset="1" stop-color="#0b0e24" stop-opacity="0"/></linearGradient>
    <linearGradient id="vzSilG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f6fb"/><stop offset=".55" stop-color="#b7c0d4"/><stop offset="1" stop-color="#7d879d"/></linearGradient>
    <linearGradient id="vzMineG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#dfe5f5"/><stop offset="1" stop-color="#a9b3ca"/></linearGradient>
    <linearGradient id="vzGoldG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3c9"/><stop offset=".45" stop-color="#f3d57f"/><stop offset="1" stop-color="#b8913a"/></linearGradient>
    <linearGradient id="vzWingG" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#dfe6f5" stop-opacity=".95"/><stop offset="1" stop-color="#8fa2d8" stop-opacity=".35"/></linearGradient>
    <linearGradient id="vzWingAuG" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff1c2" stop-opacity=".95"/><stop offset="1" stop-color="#d4af5a" stop-opacity=".4"/></linearGradient>
    ${A.PAINT_DEFS}
    ${A.FIND_DEFS}
  </defs></svg>`;
  let root, gate, forestEl, hs, hsIn, stage, sky, world, far, mid, fore, cvs, hud, scrim, under, snaps, fsnap, intro, flyers, fx, toastEl, arrP, arrN;
  function build() {
    root = document.getElementById("vz"); if (!root) return false;
    root.innerHTML = `
      <section class="vz-gate" id="vzGate" aria-labelledby="vzGateT"></section>
      <div class="vz-forest" id="vzForest">
        <i class="vz-fsnap" aria-hidden="true"></i>
        <div class="vz-hs" id="vzHs">
          <div class="vz-hs-in">
            <div class="vz-stage" id="vzStage">
              ${DEFS}
              <div class="vz-sky" aria-hidden="true"><i class="vz-sky-l"></i><i class="vz-sky-g"></i></div>
              <div class="vz-l vz-far" aria-hidden="true"></div>
              <div class="vz-l vz-mid" aria-hidden="true"></div>
              <div class="vz-l vz-world" id="vzWorld"></div>
              <canvas class="vz-ff" aria-hidden="true"></canvas>
              <div class="vz-l vz-fore" aria-hidden="true"></div>
              <div class="vz-scrim" aria-hidden="true"></div>
              <button type="button" class="vz-arr prev" data-step="-1"></button><button type="button" class="vz-arr next" data-step="1"></button>
              <div class="vz-hud" id="vzHud"></div>
            </div>
            <div class="vz-snaps" aria-hidden="true"></div>
          </div>
        </div>
      </div>
      <div class="vz-under" id="vzUnder"></div>`;
    gate = $("#vzGate"); forestEl = $("#vzForest"); hs = $("#vzHs"); hsIn = $(".vz-hs-in", hs); stage = $("#vzStage"); world = $("#vzWorld"); hud = $("#vzHud"); under = $("#vzUnder");
    sky = $(".vz-sky", stage); far = $(".vz-far", stage); mid = $(".vz-mid", stage); fore = $(".vz-fore", stage); cvs = $(".vz-ff", stage); scrim = $(".vz-scrim", stage); snaps = $(".vz-snaps", hs); fsnap = $(".vz-fsnap", forestEl);
    arrP = $(".vz-arr.prev", stage); arrN = $(".vz-arr.next", stage); renderArrows();
    fx = document.createElement("div"); fx.className = "vz-fx"; fx.setAttribute("aria-hidden", "true"); document.body.append(fx);
    toastEl = document.createElement("div"); toastEl.className = "vz-toast"; toastEl.setAttribute("role", "status"); toastEl.setAttribute("aria-live", "polite"); document.body.append(toastEl);
    buildModals();
    root.addEventListener("click", onClick);
    root.addEventListener("submit", onSubmit);
    root.addEventListener("input", onInput);
    forestEl.addEventListener("wheel", onWheel, { passive: false });
    hs.addEventListener("scroll", onHScroll, { passive: true });
    stage.addEventListener("pointerdown", onDown);
    stage.addEventListener("pointermove", onMove);
    stage.addEventListener("pointerup", onUp);
    stage.addEventListener("pointercancel", onUp);
    stage.addEventListener("click", e => { if (dragged) { e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener("keydown", onKey);
    return true;
  }
  function renderArrows() {
    const u = U();
    [arrP, arrN].forEach(b => { if (!b) return; b.innerHTML = A.CHEV; b.setAttribute("aria-label", +b.dataset.step < 0 ? u.prev : u.next); });
  }

  /* ---------- medidas del escenario ---------- */
  const S = { vw: 0, H: 0, G: 0, k: 1, sp: 0, X: [], fx: 0, side: false, navH: 0, tabsH: 0, P: [], hudH: 0, hudW: 0, ready: false };
  let woke = TREES.map(() => false);
  const stationFloat = () => S.vw ? clamp(hs.scrollLeft / S.vw, 0, NS - 1) : 0;
  function layout() {
    if (!stage || !stage.isConnected) return;
    const vw = hs.clientWidth, H = forestEl.clientHeight; if (!vw || !H) return;
    const keep = S.ready ? Math.round(stationFloat()) : 0;
    const nav = document.getElementById("nav"), np = nav ? getComputedStyle(nav).position : "";
    S.vw = vw; S.H = H;
    S.navH = nav && (np === "sticky" || np === "fixed") ? nav.getBoundingClientRect().height : 0;
    const tabs = document.getElementById("tabs");
    S.tabsH = tabs && getComputedStyle(tabs).display !== "none" ? tabs.getBoundingClientRect().height : 0;
    // el escenario mide lo que la ventana del bosque; la tira horizontal, una pantalla por estación
    stage.style.width = vw + "px"; hsIn.style.width = NS * vw + "px";
    snaps.innerHTML = Array.from({ length: NS }, (_, k) => `<i style="left:${k * vw}px"></i>`).join("");
    fsnap.style.top = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + "px";
    S.side = vw / H > 1.25 && H < 560;
    stage.classList.toggle("side", S.side);
    stage.style.setProperty("--navh", S.navH + "px"); stage.style.setProperty("--tabh", S.tabsH + "px");
    under.style.setProperty("--navh", S.navH + "px");
    S.hudW = S.side ? Math.min(vw * .46, 420) : 0;
    stage.style.setProperty("--hudw", S.hudW + "px");
    measureHud();
    const topSafe = S.navH + 20;
    if (S.side) { S.fx = (vw - S.hudW - 16) / 2; S.G = H - S.tabsH - 14; }
    else { S.fx = vw / 2; S.G = Math.max(H * .5, H - S.tabsH - S.hudH - 22); }
    stage.style.setProperty("--g", S.G + "px");
    stage.style.setProperty("--arr", ((S.navH + S.G) / 2).toFixed(0) + "px");
    S.k = clamp((S.G - topSafe) / 640, .26, 1.32);
    const tw = 400 * S.k, view = S.side ? S.fx * 2 : vw;
    S.sp = Math.max(view * (vw > 900 ? .58 : .8), tw * 1.06);
    S.X = TREES.map((_, i) => (i + 1) * S.sp);
    S.P = [{ x: S.X[0] - S.sp * .4, y: H * .5 }, ...S.X.map(x => ({ x, y: 0 }))];
    hs.scrollLeft = keep * vw;
    paintWorld(); ffSize();
    S.ready = true; cam = null; updArrows(); kick(true);
  }
  function measureHud() {
    const m = document.createElement("div"); m.className = "vz-hud vz-measure"; stage.append(m);
    let h = 0;
    TREES.forEach((_, i) => { m.innerHTML = hudHTML(i, false); h = Math.max(h, m.offsetHeight); });
    m.remove(); S.hudH = h; stage.style.setProperty("--hudh", h + "px");
  }

  /* ---------- el mundo: cielo lejano, bosque, suelo y agua ---------- */
  let wseed = 1;
  const wr = (a, b) => { wseed = (wseed * 16807) % 2147483647; return a + (wseed / 2147483647) * (b - a); };
  const BX = TREES.map(() => ({ box: null, svg: null, pm: null, lts: [], slots: [], mine: [], gold: [] }));
  function paintWorld() {
    const k = S.k, G = S.G, H = S.H, x0 = -S.vw * 1.2, x1 = S.X[NT - 1] + S.sp + S.vw * 1.2;
    // suelo con lomas suaves (plano bajo cada árbol) y la tierra que baja hacia las raíces
    wseed = 3; let d = `M${x0},${G + 8}`;
    for (let x = x0; x <= x1; x += 24) {
      let y = G + 6 + Math.sin(x / 190) * 7 + Math.sin(x / 67) * 3;
      S.X.forEach(X => { const t = 1 - smooth(0, S.sp * .22, Math.abs(x - X)); y = lerp(y, G, t); });
      const m = S.X[3]; if (Math.abs(x - m) < S.sp * .46) y = lerp(y, G + 16, 1 - smooth(S.sp * .3, S.sp * .46, Math.abs(x - m)));
      d += `L${x.toFixed(0)},${y.toFixed(1)}`;
    }
    d += `L${x1},${G + H * 1.5}L${x0},${G + H * 1.5}Z`;
    let grass = "";
    for (let x = x0; x <= x1; x += wr(10, 22)) {
      if (Math.abs(x - S.X[3]) < S.sp * .42) continue;
      const y = G + 4 + Math.sin(x / 190) * 6, h = wr(5, 13) * Math.min(1, k + .2);
      grass += `M${x.toFixed(0)},${y.toFixed(1)}l${wr(-3, -1).toFixed(1)},${(-h).toFixed(1)}M${(x + 2).toFixed(0)},${y.toFixed(1)}l${wr(1, 4).toFixed(1)},${(-h * .8).toFixed(1)}`;
    }
    // capas de la tierra y piedritas: anuncian lo que hay más abajo
    let strat = "", peb = "";
    [.22, .44, .7, 1.0].forEach((f, n) => {
      let s = `M${x0},${(G + H * f).toFixed(0)}`;
      for (let x = x0; x <= x1; x += 60) s += `L${x.toFixed(0)},${(G + H * f + Math.sin(x / (140 + n * 30) + n) * (8 + n * 3)).toFixed(1)}`;
      strat += s;
    });
    for (let n = 0; n < 160; n++) { const x = wr(x0, x1), y = G + wr(.08, 1.4) * H, r = wr(1.2, 3.6); peb += `M${(x - r).toFixed(0)},${y.toFixed(0)}a${r.toFixed(1)},${(r * .7).toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)},0a${r.toFixed(1)},${(r * .7).toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)},0`; }
    let html = `<svg class="vz-ground" style="left:${x0}px;top:0;width:${x1 - x0}px;height:${G + H * 1.5}px" viewBox="${x0} 0 ${x1 - x0} ${G + H * 1.5}" aria-hidden="true"><path class="vz-soil" d="${d}"/><path class="vz-strat" d="${strat}"/><path class="vz-peb" d="${peb}"/><path class="vz-grass" d="${grass}"/></svg>`;
    // agua del manglar
    const wm = S.sp * .84;
    html += `<div class="vz-water" style="left:${S.X[3] - wm / 2}px;top:${G - 2}px;width:${wm}px;height:${Math.max(26, 40 * k)}px" aria-hidden="true"><i></i><i></i></div>`;
    // árboles: el de noche y, encima, el de sus colores, que deja ver solo la máscara de la pintura
    TREES.forEach((t, i) => {
      const td = TDEF[i], X = S.X[i];
      html += `<svg class="vz-tree t-${t.id}${woke[i] ? "" : " zz"}" data-t="${i}" style="left:${X - 200 * k}px;top:${G - 600 * k}px;width:${400 * k}px;height:${760 * k}px;--sw:${(1.3 / k).toFixed(2)};--i:${i}" viewBox="0 0 400 760" aria-hidden="true" focusable="false">`
        + `<defs><linearGradient id="vzPmG${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".485" stop-color="#000"/><stop offset=".515" stop-color="#fff"/><stop offset="1" stop-color="#fff"/></linearGradient>`
        + `<mask id="vzPm${i}" maskUnits="userSpaceOnUse" x="-100" y="-100" width="600" height="1000"><rect class="vz-pm" x="-100" y="${(PT[i].cur - 1000).toFixed(1)}" width="600" height="2000" fill="url(#vzPmG${i})"/></mask></defs>`
        + `${td.svg}<g class="t-paint" mask="url(#vzPm${i})">${td.paint}</g></svg>`;
      html += `<div class="vz-birds" data-t="${i}" style="left:${X}px;top:${G}px;${tvars(t.c)}"></div>`;
    });
    html += `<div class="vz-flyers"></div>`;
    // el texto del cielo: en su estación no hay texto abajo, así que va al centro de la pantalla
    html += `<div class="vz-intro" style="left:${S.P[0].x + S.vw / 2 - S.fx}px"></div>`;
    world.innerHTML = html;
    flyers = $(".vz-flyers", world); intro = $(".vz-intro", world); introOp = -1;
    TREES.forEach((_, i) => {
      const B = BX[i];
      B.box = $(`.vz-birds[data-t="${i}"]`, world); B.svg = $(`.vz-tree[data-t="${i}"]`, world); B.pm = $(".vz-pm", B.svg);
      B.lts = $$(".lt", B.svg).map(e => [e, +($(".lt-c", e)?.getAttribute("cy") || 0)]);
      B.slots = []; B.mine = []; B.gold = [];
      drawPaint(i, true);
    });
    renderIntro();
    TREES.forEach((_, i) => { if (woke[i]) populate(i, false); });
    updLight(true); onStation(hudS);   // las cajas nuevas conservan la estación viva tras un relayout
    // capa media: el dosel lejano; capa del fondo: la cordillera
    wseed = 9;
    const mw0 = -S.vw * 1.3, mw1 = (S.X[NT - 1] + S.sp) * .62 + S.vw * 1.3, base = G + 4;
    let md = `M${mw0},${base}`, tuft = "";
    const ts = clamp(H / 800, .7, 1.3);
    for (let x = mw0; x < mw1;) {
      const w = wr(30, 70), h = wr(.06, .2) * H;
      if (wr(0, 1) < .28) {
        // palmas de cera lejanas: tallo finísimo con su penacho
        const cx = x + w * .5, cy = base - h * 1.25;
        md += `L${(x + w * .48).toFixed(0)},${(base - h * .2).toFixed(0)}L${cx.toFixed(0)},${cy.toFixed(0)}L${(x + w * .52).toFixed(0)},${(base - h * .2).toFixed(0)}`;
        tuft += [[-13, 1, -6, -6], [-9, -7, -4, -8], [9, -7, 4, -8], [13, 1, 6, -6]].map(([ex, ey, qx, qy]) => `M${cx.toFixed(0)},${cy.toFixed(0)}q${(qx * ts).toFixed(1)},${(qy * ts).toFixed(1)} ${(ex * ts).toFixed(1)},${(ey * ts).toFixed(1)}`).join("");
      }
      else md += `Q${(x + w * .05).toFixed(0)},${(base - h).toFixed(0)} ${(x + w * .5).toFixed(0)},${(base - h).toFixed(0)}Q${(x + w * .95).toFixed(0)},${(base - h).toFixed(0)} ${(x + w).toFixed(0)},${(base - h * .3).toFixed(0)}`;
      x += w;
    }
    md += `L${mw1},${base}L${mw1},${base + H}L${mw0},${base + H}Z`;
    mid.innerHTML = `<svg style="left:${mw0}px;width:${mw1 - mw0}px;height:${base + H}px" viewBox="${mw0} 0 ${mw1 - mw0} ${base + H}"><path d="${md}"/><path class="vz-mid-t" d="${tuft}"/></svg>`;
    wseed = 17;
    const fw0 = -S.vw * 1.3, fw1 = (S.X[NT - 1] + S.sp) * .3 + S.vw * 1.3, fb = G - H * .03;
    let fd = `M${fw0},${fb}`;
    for (let x = fw0; x < fw1;) { const w = wr(80, 200), h = wr(.12, .34) * H; fd += `L${(x + w * .5).toFixed(0)},${(fb - h).toFixed(0)}L${(x + w).toFixed(0)},${(fb - wr(.03, .1) * H).toFixed(0)}`; x += w; }
    fd += `L${fw1},${fb + H}L${fw0},${fb + H}Z`;
    far.innerHTML = `<i class="vz-hz" style="left:${fw0}px;width:${fw1 - fw0}px;top:${(fb - H * .46).toFixed(0)}px;height:${(H * .46).toFixed(0)}px"></i><svg style="left:${fw0}px;width:${fw1 - fw0}px;height:${fb + H}px" viewBox="${fw0} 0 ${fw1 - fw0} ${fb + H}"><path d="${fd}"/></svg>`;
    // primer plano: helechos que enmarcan los bordes
    wseed = 29;
    const fy = S.side ? H - S.tabsH : H - S.tabsH - S.hudH * .35; let fe = "";
    for (let i = 0; i <= NT; i++) {
      const xf = (i + .5) * S.sp * 1.3;
      for (let j = 0; j < 3; j++) fe += A.frond(xf + wr(-30, 30), fy + 30, -90 + wr(-38, 38), H * wr(.16, .26), wr(.15, .35), H * .035);
    }
    fore.innerHTML = `<svg style="left:-200px;width:${(S.X[NT - 1] + S.sp) * 1.3 + 600}px;height:${H}px" viewBox="-200 0 ${(S.X[NT - 1] + S.sp) * 1.3 + 600} ${H}"><path d="${fe}"/></svg>`;
  }
  function renderIntro() {
    if (!intro) return;
    const u = U();
    intro.innerHTML = `<p class="eyebrow">${esc(u.intro_eb)}</p><h2 class="vz-intro-t"><span class="gold">${esc(u.intro_t)}</span></h2><p class="vz-intro-p">${esc(O.coarse ? u.intro_p_t : u.intro_p_m)}</p><p class="vz-hint h"><span>${esc(O.coarse ? u.intro_h : u.intro_h_m)}</span><i aria-hidden="true"></i></p>`;
    // en el cielo, por encima de las copas cuando la cámara mira hacia arriba
    const crown = S.G - (600 - TDEF[0].top) * S.k, h = intro.offsetHeight;
    intro.style.top = Math.max(S.navH + 16 - S.P[0].y, crown - h - Math.max(18, S.H * .04)) + "px";
  }

  /* ---------- cámara: la sigue el scroll horizontal ---------- */
  let active = false, inView = false, raf = 0, cam = null, lastT = 0;
  function camAt(s) {
    const k = Math.min(NS - 2, Math.floor(s)), e = s - k, a = S.P[k], b = S.P[k + 1];
    return { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, smooth(0, 1, e)), st: s };
  }
  function applyCam() {
    const { x, y } = cam, tr = (el, fx, fy) => { el.style.transform = `translate3d(${(S.fx - x * fx).toFixed(1)}px,${(y * fy).toFixed(1)}px,0)`; };
    const par = O.reduce ? [1, 1, 1, 1] : [.3, .62, 1, 1.3];
    tr(far, par[0], O.reduce ? 1 : .3); tr(mid, par[1], O.reduce ? 1 : .58); tr(world, 1, 1); tr(fore, par[3], O.reduce ? 1 : 1.18);
    // el cielo queda casi quieto (con movimiento reducido, quieto del todo: así la luna no tapa el texto del cielo)
    sky.style.transform = O.reduce ? "" : `translate3d(0,${(y * .22).toFixed(1)}px,0)`;
    // el texto del cielo solo se ve en su estación
    const io = 1 - smooth(.2, .65, cam.st);
    if (intro && Math.abs(io - introOp) > .01) { introOp = io; intro.style.opacity = io.toFixed(2); intro.style.visibility = io < .02 ? "hidden" : ""; }
  }
  let introOp = -1;
  function loop(t) {
    raf = 0; if (!active || !S.ready) return;
    const dt = Math.min(64, t - (lastT || t)); lastT = t;
    cam = camAt(stationFloat());
    applyCam(); hudFor(cam.st); flights(t); ffDraw(t, dt); hops(t); paintStep(t);
    if (inView) raf = requestAnimationFrame(loop);
  }
  function kick(force) { if (force) lastT = 0; if (active && S.ready && (inView || force) && !raf) raf = requestAnimationFrame(loop); }

  /* ---------- texto de cada árbol (abajo; a la derecha en horizontal) ---------- */
  let hudS = -2, hudOp = -1;
  function hudHTML(i, anim = true) {
    const t = TREES[i], u = U(), list = ofTree(t.id), mine = list.some(a => a.mine);
    const words = t.q[L()].split(" ").map((w, j) => `<span class="w" style="--j:${j}">${esc(w)}</span>`).join(" ");
    return `<div class="vz-hud-in${anim ? " anim" : ""}" style="${tvars(t.c)}">
      <div class="vz-trees" role="group" aria-label="${esc(u.dots)}">${TREES.map((x, j) => `<button type="button" class="vz-dot${j === i ? " cur" : ""}" data-go="${j}" style="${tvars(x.c)}" aria-label="${esc(fmt(u.go_tree, { t: x.n[L()] }))}"${j === i ? ' aria-current="step"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${A.GLYPH[x.id]}</svg></button>`).join("")}</div>
      <p class="vz-eb"><b>${esc(t.n[L()])}</b><span>${esc(t.eco[L()])}</span></p>
      <h2 class="vz-q">${words}</h2>
      <div class="vz-act"><button class="btn btn-gold vz-cta" type="button" data-sing="${t.id}">${A.NOTE}<span>${esc(mine ? u.cta_again : u.cta)}</span></button><p class="vz-cnt">${cntText(i)}</p></div>
      <button class="vz-down" type="button" data-down>${A.CHEV}<span>${esc(u.down)}</span></button>
    </div>`;
  }
  function cntText(i) {
    const u = U(), list = ofTree(TREES[i].id), h = list.filter(isHeard).length;
    return !list.length ? esc(u.cnt_none) : h >= list.length ? `<span class="vz-ok">✦</span> ${esc(u.cnt_all)}` : esc(fmt(u.cnt, { h, n: list.length }));
  }
  function hudFor(st) {
    const n = Math.round(st), d = Math.abs(st - n), i = n >= 1 && n <= NT ? n - 1 : -1;
    const op = i < 0 ? 0 : 1 - smooth(.14, .38, d);
    if (i !== hudS && (i < 0 || op > .05)) { hudS = i; if (i >= 0) { hud.innerHTML = hudHTML(i); updDots(); } else hud.innerHTML = ""; onStation(i); }
    if (Math.abs(op - hudOp) > .004) {
      hudOp = op; hud.style.opacity = op.toFixed(3); scrim.style.opacity = op.toFixed(3);
      hud.style.visibility = op < .02 ? "hidden" : "visible"; hud.inert = op < .5;
    }
    // los árboles despiertan cuando la cámara se acerca
    TREES.forEach((_, j) => { if (!woke[j] && Math.abs(st - (j + 1)) < .8) wake(j); });
  }
  function onStation(i) {
    BX.forEach((B, j) => { if (!B.box) return; const on = j === i; B.box.classList.toggle("live", on || Math.abs(j - i) === 1 && S.vw > 900); $$(".vz-bird", B.box).forEach(b => b.tabIndex = on ? 0 : -1); });
  }
  function updCount() { if (hudS >= 0) { const c = $(".vz-cnt", hud); if (c) c.innerHTML = cntText(hudS); } }
  function updDots() {
    $$(".vz-dot", hud).forEach((b, j) => { const l = ofTree(TREES[j].id); b.classList.toggle("done", l.length > 0 && l.every(isHeard)); b.classList.toggle("mine", l.some(a => a.mine)); });
  }
  function updArrows() {
    if (!arrP) return;
    const s = stationFloat(), a = s < .5, b = s > NS - 1.5;
    arrP.classList.toggle("off", a); arrP.tabIndex = a ? -1 : 0;
    arrN.classList.toggle("off", b); arrN.tabIndex = b ? -1 : 0;
  }
  // ir a una estación: el bosque se acomoda a lo alto de la pantalla y la tira corre de lado
  const docked = () => Math.abs(forestEl.getBoundingClientRect().top) < 3;
  function dock(beh) { const top = forestEl.getBoundingClientRect().top; if (Math.abs(top) > 1) scrollTo({ top: top + scrollY, behavior: beh }); }
  function scrollH(n, beh) { hs.scrollTo({ left: clamp(n, 0, NS - 1) * S.vw, behavior: beh || (O.reduce ? "instant" : "smooth") }); }
  function goStation(n, instant) {
    const beh = instant || O.reduce ? "instant" : "smooth";
    dock(beh); scrollH(n, beh); wTarget = clamp(n, 0, NS - 1); wStepT = performance.now();
  }
  // un paso (flechas en pantalla y del teclado): las pulsaciones seguidas se suman aunque la tira aún esté moviéndose
  function stepBy(dir) {
    const base = performance.now() - wStepT < 700 ? wTarget : Math.round(stationFloat());
    goStation(clamp(base + dir, 0, NS - 1));
  }
  function goUnder() {
    const top = under.getBoundingClientRect().top + scrollY - S.navH;
    scrollTo({ top, behavior: O.reduce ? "instant" : "smooth" });
  }

  /* ---------- dos superficies: sobre los árboles la rueda recorre el bosque; sobre la tierra, baja ---------- */
  let wLast = 0, wGest = null, wTarget = 0, wStepT = 0, dockT = 0, padUntil = 0;
  function zoneAt(x, y) {
    const r = stage.getBoundingClientRect(), lx = x - r.left, ly = y - r.top;
    if (S.side) return lx < r.width - S.hudW ? "trees" : "soil";
    return ly < Math.min(S.G, S.H - S.tabsH - (hudS >= 0 ? S.hudH : 0)) ? "trees" : "soil";
  }
  // una muesca de rueda ≈ 100 px (Firefox cuenta en líneas; los ratones de giro suave la reparten en varios eventos)
  let mAcc = 0, mLast = 0, wGestT = 0;
  const wheelPx = (e, v) => v * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? S.H : 1);
  function notch(d, now) {
    if (now - mLast > 400 || Math.sign(mAcc) !== Math.sign(d)) mAcc = 0;
    mLast = now; mAcc += d;
    if (Math.abs(mAcc) < 60) return false;
    mAcc = 0; return true;
  }
  function stepWheel(n) { wTarget = n; wStepT = performance.now(); scrollH(n); }
  function onWheel(e) {
    if (!active || MODALS.length || e.ctrlKey || !S.ready) return;
    const dx = wheelPx(e, e.deltaX), dy = wheelPx(e, e.deltaY), ax = Math.abs(dx), ay = Math.abs(dy), now = performance.now();
    if (!ax && !ay) return;
    if (ax >= ay) {
      // de lado: el panel táctil desliza la tira solo (con su inercia); la rueda inclinada o Mayús + rueda, un árbol por
      // muesca (una muesca sola no alcanza a pasar el imán)
      if (ax < 24) { padUntil = now + 900; return; }
      if (now <= padUntil) return;
      e.preventDefault();
      if (now - wStepT > 500) wTarget = Math.round(stationFloat());
      if (notch(dx, now)) { const next = clamp(wTarget + Math.sign(dx), 0, NS - 1); if (next !== wTarget) stepWheel(next); }
      return;
    }
    const fresh = now - wLast > 220; wLast = now;
    if (fresh) { clearTimeout(wGestT); wGest = { acc: 0, done: false, pass: false }; }
    if (wGest.pass || zoneAt(e.clientX, e.clientY) !== "trees") return;
    const dir = Math.sign(dy), top = forestEl.getBoundingClientRect().top;
    if (Math.abs(top) > 2) {
      // el bosque aún no está entero a la vista: si la rueda va hacia él, se acomoda justo ahí
      if (dir > 0 === top > 0) { e.preventDefault(); if (!wGest.done) { wGest.done = true; dockT = now; dock(O.reduce ? "instant" : "smooth"); } }
      return;
    }
    if (now - dockT < 380) { e.preventDefault(); return; }             // la cola del gesto que lo acomodó
    if (ay < 24) padUntil = now + 900;                                  // panel táctil: deltas pequeños y continuos
    const cur = Math.round(stationFloat());
    if (now > padUntil) {
      // rueda del ratón: un árbol por muesca; en los extremos, si ya llevaba un rato quieta, sigue de largo
      if (now - wStepT > 500) wTarget = cur;
      const next = wTarget + dir;
      if (next < 0 || next > NS - 1) { if (now - wStepT > 450) { wGest.pass = true; mAcc = 0; return; } e.preventDefault(); return; }
      e.preventDefault();
      if (notch(dy, now)) stepWheel(next);
      return;
    }
    // panel táctil: un árbol por gesto; en los extremos, un gesto nuevo sigue de largo hacia arriba o hacia abajo
    const next = cur + dir;
    if (!wGest.done && fresh && (next < 0 || next > NS - 1)) { wGest.pass = true; return; }
    e.preventDefault();
    if (wGest.done || next < 0 || next > NS - 1) return;
    wGest.acc += dy;
    clearTimeout(wGestT);
    if (Math.abs(wGest.acc) >= 26) { wGest.done = true; stepWheel(next); return; }
    // un gesto corto que no llega al umbral (por ejemplo, la muesca suave de un ratón en Mac) también cuenta al terminar
    const g = wGest;
    wGestT = setTimeout(() => {
      if (g !== wGest || g.done || Math.abs(g.acc) < 3 || !active || MODALS.length) return;
      g.done = true;
      const c = Math.round(stationFloat()), n = clamp(c + Math.sign(g.acc), 0, NS - 1);
      if (n !== c) stepWheel(n);
    }, 240);
  }
  // con el ratón también se puede arrastrar el bosque
  let drag = null, dragged = false;
  function onDown(e) {
    if (e.pointerType !== "mouse" || e.button !== 0 || MODALS.length || !S.ready) return;
    if (e.target.closest("input,select,textarea,a,.vz-hud,.vz-arr")) return;
    drag = { id: e.pointerId, x0: e.clientX, l0: hs.scrollLeft, on: false, vx: 0, lx: e.clientX, lt: performance.now() };
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0;
    if (!drag.on) { if (Math.abs(dx) < 6) return; drag.on = true; hs.classList.add("drag"); try { stage.setPointerCapture(drag.id); } catch { } }
    const now = performance.now(), dt = Math.max(1, now - drag.lt);
    drag.vx = lerp(drag.vx, (e.clientX - drag.lx) / dt, .5); drag.lx = e.clientX; drag.lt = now;
    hs.scrollLeft = drag.l0 - dx;
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    if (!d.on) return;
    dragged = true; setTimeout(() => { dragged = false; }, 0);
    const s = stationFloat(), fast = performance.now() - d.lt < 90 && Math.abs(d.vx) > .3;
    const n = clamp(fast ? (d.vx < 0 ? Math.ceil(s) : Math.floor(s)) : Math.round(s), 0, NS - 1);
    scrollH(n);
    let done = false;
    const end = () => { if (done) return; done = true; hs.classList.remove("drag"); hs.removeEventListener("scrollend", end); };
    hs.addEventListener("scrollend", end); setTimeout(end, 900);
  }
  function onKey(e) {
    if (!active || MODALS.length || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || !S.ready) return;
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    if (e.target && e.target.closest && e.target.closest("input,textarea,select,[contenteditable]")) return;
    const r = forestEl.getBoundingClientRect(); if (r.bottom < innerHeight * .45 || r.top > innerHeight * .55) return;
    e.preventDefault(); stepBy(e.key === "ArrowRight" ? 1 : -1);
  }
  function onHScroll() {
    if (!active) return;
    kick(); updArrows();
    if (!resizing && !placeRaf) placeRaf = requestAnimationFrame(() => { placeRaf = 0; if (!resizing) notePlace(); });
  }

  /* ---------- colibríes ---------- */
  const maxBirds = () => S.vw < 560 ? 4 : 5;
  const wpos = (i, pt) => [S.X[i] + (pt[0] - 200) * S.k, S.G + (pt[1] - 600) * S.k];       // punto del árbol en el mundo
  const lpos = pt => [(pt[0] - 200) * S.k, (pt[1] - 600) * S.k];                            // punto del árbol relativo a su base
  function birdHTML(kind) {
    const bub = kind === "new" ? `<span class="vz-bub"><i></i><i></i><i></i></span>` : kind === "mine" ? `<span class="vz-bub vz-me"><b>${esc(U().mine)}</b></span>` : "";
    return `<span class="vz-bx"><span class="vz-by"><span class="vz-bob"><span class="vz-face">${A.BIRD}<span class="vz-wg">${A.WING}</span></span>${bub}</span></span></span>`;
  }
  function birdLabel(b, a) {
    const u = U();
    b.setAttribute("aria-label", a.mine ? fmt(u.bird_mine, { t: TREES[TI[a.tree]].n[L()] }) : fmt(heard.has(a.id) ? u.bird_gold : u.bird_new, { n: a.name, c: coName(a.co) }));
  }
  // un colibrí posado (mira hacia el tronco); con «arrive» entra volando desde fuera de la pantalla
  function makeBird(i, a, kind, pt, arrive, k = 0) {
    const B = BX[i], b = document.createElement("button"), [x, y] = lpos(pt), side = pt[0] > 200 ? 1 : -1;
    b.type = "button"; b.className = `vz-bird ${kind}${side > 0 ? " l" : ""}`; b.dataset.id = a.id;
    b.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--bd:-${(Math.random() * 2.6).toFixed(2)}s`;
    b.innerHTML = birdHTML(kind); b.tabIndex = hudS === i ? 0 : -1; birdLabel(b, a);
    if (arrive && !O.reduce) {
      // llega desde su lado: el de la derecha vuela hacia la izquierda (ya mira hacia allá), y viceversa
      b.classList.add("arr");
      b.style.setProperty("--ax", (side * (S.vw * .5 + 40 + k * 30)).toFixed(0) + "px");
      b.style.setProperty("--ay", (-S.H * (.26 + Math.random() * .12) - k * 18).toFixed(0) + "px");
      B.box.append(b);
      setTimeout(() => { b.classList.remove("arr"); setTimeout(() => b.classList.add("sat"), 1150); }, 120 + k * 170);
    } else { b.classList.add("sat"); B.box.append(b); }
    return b;
  }
  function populate(i, arrive) {
    const B = BX[i]; if (!B.box) return;
    B.box.innerHTML = ""; B.slots = []; B.mine = []; B.gold = [];
    fill(i, arrive);
    renderMine(i); renderGold(i);
    if (S.ready && hudS === i) onStation(i);
  }
  function fill(i, arrive) {
    const B = BX[i], td = TDEF[i], t = TREES[i]; if (!B.box) return;
    const shown = new Set(B.slots.filter(Boolean).map(s => s.a.id));
    const queue = ofTree(t.id).filter(a => !a.mine && !heard.has(a.id) && !shown.has(a.id));
    const n = Math.min(maxBirds(), td.perches.length);
    let k = 0;
    for (let j = 0; j < n; j++) {
      if (B.slots[j] || !queue.length) continue;
      const a = queue.shift(), el = makeBird(i, a, "new", td.perches[j], arrive, k);
      B.slots[j] = { a, el, j };
      if (arrive) k++;
    }
  }
  function renderMine(i) {
    const B = BX[i], td = TDEF[i]; if (!B.box) return;
    B.mine.forEach(m => m.el.remove()); B.mine = [];
    ofTree(TREES[i].id).filter(a => a.mine).slice(0, td.mine.length).forEach((a, j) => { B.mine.push({ a, el: makeBird(i, a, "mine", td.mine[j], false) }); });
  }
  function renderGold(i) {
    const B = BX[i], td = TDEF[i]; if (!B.box) return;
    B.gold.forEach(g => g.el.remove()); B.gold = [];
    ofTree(TREES[i].id).filter(a => !a.mine && heard.has(a.id)).slice(0, td.roosts.length).forEach((a, j) => B.gold.push(goldAt(i, j, a)));
  }
  function goldAt(i, j, a) {
    const B = BX[i], [x, y] = lpos(TDEF[i].roosts[j]), el = document.createElement("span");
    el.className = "vz-gb" + (TDEF[i].roosts[j][0] > 200 ? " l" : ""); el.setAttribute("aria-hidden", "true");
    el.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--bd:-${(Math.random() * 3).toFixed(2)}s`;
    el.innerHTML = `<span class="vz-bob"><span class="vz-face">${A.BIRD}<span class="vz-wg">${A.WING}</span></span></span>`;
    B.box.append(el);
    return { a, el, j };
  }
  function wake(i) {
    woke[i] = true;
    const svg = BX[i].svg; if (svg) { svg.classList.remove("zz"); svg.classList.add("wk"); }
    populate(i, true); updLight();
  }

  /* vuelos: el colibrí escuchado se vuelve dorado, pasea hacia el árbol vecino y vuelve a posarse en su copa */
  const FL = [];
  function flyerEl(kind) { const e = document.createElement("span"); e.className = "vz-fly " + kind; e.innerHTML = `<span class="vz-face">${A.BIRD}<span class="vz-wg">${A.WING}</span></span>`; flyers.append(e); return e; }
  function flyPath(el, pts, dur, done) { FL.push({ el, pts, dur, t0: performance.now(), done }); kick(); }
  const bez = (a, b, c, d, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
  function flights(now) {
    for (let n = FL.length - 1; n >= 0; n--) {
      const f = FL[n], t = clamp((now - f.t0) / f.dur, 0, 1), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const segs = f.pts.length, si = Math.min(segs - 1, Math.floor(e * segs)), st = e * segs - si, [a, b, c, d] = f.pts[si];
      const [x, y] = bez(a, b, c, d, st), [x2] = bez(a, b, c, d, Math.min(1, st + .02));
      f.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`;
      f.el.classList.toggle("l", x2 < x - .05);
      if (t >= 1) { FL.splice(n, 1); f.done && f.done(); }
    }
  }
  function arcTo(a, b, lift) { const dx = b[0] - a[0]; return [a, [a[0] + dx * .3, a[1] - lift], [b[0] - dx * .3, b[1] - lift], b]; }
  function goldFlight(i, from, a) {
    const B = BX[i], free = TDEF[i].roosts.map((_, j) => j).filter(j => !B.gold.some(g => g.j === j));
    const j = free.length ? free[(Math.random() * free.length) | 0] : -1;
    const end = j >= 0 ? wpos(i, TDEF[i].roosts[j]) : [from[0] + (Math.random() < .5 ? -1 : 1) * S.vw, from[1] - S.H * .5];
    const nb = i < NT - 1 && (i === 0 || Math.random() < .5) ? i + 1 : i - 1;
    const via = [S.X[nb] + (Math.random() - .5) * S.sp * .3, S.G - 430 * S.k - Math.random() * 60 * S.k];
    const el = flyerEl("gold"); el.style.transform = `translate3d(${from[0]}px,${from[1]}px,0)`;
    if (j >= 0) B.gold.push({ a, el: document.createElement("span"), j, pending: true });
    const dist = Math.hypot(via[0] - from[0], via[1] - from[1]) + Math.hypot(end[0] - via[0], end[1] - via[1]);
    flyPath(el, [arcTo(from, via, 90 * S.k + 40), arcTo(via, end, 70 * S.k + 30)], clamp(dist / .42, 1600, 3400), () => {
      el.remove();
      if (j < 0) return;
      const g = B.gold.find(x => x.j === j && x.pending); if (!g) return;
      const real = goldAt(i, j, a); Object.assign(g, real, { pending: false }); g.el.classList.add("land");
    });
  }
  // de vez en cuando un colibrí dorado sale a dar una vuelta entre los árboles
  let nextHop = 0;
  function hops(now) {
    if (O.reduce || !nextHop) { nextHop = now + 4000; return; }
    if (now < nextHop) return;
    nextHop = now + 4200 + Math.random() * 4200;
    if (hudS < 0) return;
    const cand = [hudS - 1, hudS, hudS + 1].filter(j => j >= 0 && j < NT && BX[j].gold.some(g => !g.pending));
    if (!cand.length) return;
    const i = cand[(Math.random() * cand.length) | 0], B = BX[i], gs = B.gold.filter(g => !g.pending), g = gs[(Math.random() * gs.length) | 0];
    const from = wpos(i, TDEF[i].roosts[g.j]); g.el.remove(); B.gold.splice(B.gold.indexOf(g), 1);
    goldFlight(i, from, g.a);
  }

  /* ---------- los colores del bosque ----------
     Cada árbol guarda dos dibujos con la misma forma: el de noche y el de sus colores. p = cantos escuchados del árbol /
     cantos del árbol; la línea de la pintura sube desde la raíz hasta dejar debajo la fracción p del dibujo (fórmula en
     listen-art.js, paintLine). La línea viaja animada cuando el árbol está cerca de la cámara: si escuchas abajo, al
     volver lo ves llenarse de color. */
  const PT = TREES.map(() => ({ cur: 840, to: 840, from: 840, t0: null }));
  function setPaint(i, Lp, instant) {
    const P = PT[i];
    if (instant || O.reduce) { P.cur = P.from = P.to = Lp; P.t0 = null; drawPaint(i, true); return; }
    if (Math.abs(Lp - P.to) < .5) return;
    P.from = P.cur; P.to = Lp; P.t0 = null; kick();
  }
  function paintStep(now) {
    PT.forEach((P, i) => {
      if (P.cur === P.to) return;
      if (!woke[i] || Math.abs((cam ? cam.st : 0) - (i + 1)) > 1.05) { P.t0 = null; return; }   // espera a que lo veas
      if (P.t0 == null) { P.t0 = now; P.from = P.cur; }
      const t = clamp((now - P.t0) / 1900, 0, 1), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      P.cur = t >= 1 ? P.to : lerp(P.from, P.to, e);
      drawPaint(i, false);
    });
  }
  function drawPaint(i, silent) {
    const B = BX[i], P = PT[i]; if (!B.pm) return;
    B.pm.setAttribute("y", (P.cur - 1000).toFixed(1));
    // las flores del frailejón se encienden cuando la pintura las alcanza
    B.lts.forEach(([e, y]) => { const on = y > P.cur - 4; if (on && !e.classList.contains("on") && !silent) e.classList.add("pop"); e.classList.toggle("on", on); });
  }
  let lightV = -1, doneTrees = null;
  function updLight(silent) {
    const all = forest(), n = all.length || 1, h = all.filter(isHeard).length, v = h / n;
    stage.style.setProperty("--light", v.toFixed(3)); lightV = v;
    const nowDone = TREES.map(t => { const l = ofTree(t.id); return l.length > 0 && l.every(isHeard); });
    TREES.forEach((t, i) => {
      const svg = BX[i].svg; if (!svg) return;
      const l = ofTree(t.id), p = l.length ? l.filter(isHeard).length / l.length : 0;
      svg.style.setProperty("--lit", p.toFixed(3));
      // dormido, el árbol espera sin color; al despertar, la pintura sube hasta su nivel
      if (woke[i]) setPaint(i, A.paintLine(t.id, p), silent && PT[i].cur === PT[i].to && PT[i].t0 == null && PT[i].cur < 820);
      svg.classList.toggle("bloom", nowDone[i]);
      if (nowDone[i] && woke[i]) petals(i, !silent && doneTrees && !doneTrees[i]);
      if (!silent && active && doneTrees && nowDone[i] && !doneTrees[i]) toast(fmt(U().tree_done, { t: t.n[L()] }), true);
    });
    if (!silent && doneTrees && nowDone.every(Boolean) && !doneTrees.every(Boolean)) setTimeout(() => { if (active) toast(U().lit_all, true); }, 1800);
    stage.classList.toggle("all-lit", nowDone.every(Boolean));
    doneTrees = nowDone;
  }
  function petals(i, burst) {
    const B = BX[i]; if (!B.box || $(".vz-pet", B.box)) return;
    const box = document.createElement("span"); box.className = "vz-pet p-" + TREES[i].id; box.setAttribute("aria-hidden", "true");
    const n = O.reduce ? 0 : (S.vw < 560 ? 10 : 16);
    box.innerHTML = Array.from({ length: n }, (_, j) => `<i style="--x:${((Math.random() - .5) * 380 * S.k).toFixed(0)}px;--y:${(-(Math.random() * 300 + 160) * S.k).toFixed(0)}px;--d:${(5 + Math.random() * 5).toFixed(1)}s;--dl:-${(Math.random() * 9).toFixed(1)}s;--dx:${((Math.random() - .5) * 120).toFixed(0)}px"></i>`).join("");
    B.box.prepend(box);
    if (burst) sparkAt(B.box, 0, -300 * S.k, 14);
  }

  /* ---------- luciérnagas ---------- */
  const FF = []; let ffSprite = null, ffCtx = null, ffD = 1;
  function ffSize() {
    if (!cvs) return;
    ffD = Math.min(devicePixelRatio || 1, 1.5); cvs.width = Math.round(S.vw * ffD); cvs.height = Math.round(S.H * ffD); ffCtx = cvs.getContext("2d");
    if (!ffSprite) {
      const c = document.createElement("canvas"); c.width = c.height = 48; const x = c.getContext("2d"), g = x.createRadialGradient(24, 24, 0, 24, 24, 24);
      g.addColorStop(0, "rgba(255,250,222,1)"); g.addColorStop(.22, "rgba(243,224,166,.7)"); g.addColorStop(1, "rgba(243,224,166,0)"); x.fillStyle = g; x.fillRect(0, 0, 48, 48); ffSprite = c;
    }
  }
  // más cantos escuchados (y los trinos respondidos) = más luciérnagas
  const ffWant = () => Math.round((S.vw < 560 ? 6 : 10) + (S.vw < 560 ? 40 : 64) * Math.max(0, lightV) + (quick ? (S.vw < 560 ? 6 : 10) : 0));
  const newFF = (x, y, burst) => ({ x: x ?? Math.random() * (S.vw + 80) - 40, y: y ?? S.navH + Math.random() * (S.G - S.navH + 30), vx: burst ? (Math.random() - .5) * .25 : (Math.random() - .5) * .02, vy: burst ? (Math.random() - .5) * .25 : (Math.random() - .5) * .015, ph: Math.random() * 6.28, sp: .0012 + Math.random() * .0022, r: 7 + Math.random() * 9, z: .85 + Math.random() * .3, born: performance.now(), burst: !!burst });
  let ffCamX = null;
  function ffDraw(t, dt) {
    if (!ffCtx) return;
    const want = ffWant();
    let calm = 0; for (const f of FF) if (!f.burst) calm++;
    for (; calm < want; calm++) FF.push(newFF());
    for (let n = FF.length - 1; n >= 0 && calm > want; n--) if (!FF[n].burst) { FF.splice(n, 1); calm--; }
    ffCtx.clearRect(0, 0, cvs.width, cvs.height);
    const dx = ffCamX == null ? 0 : cam.x - ffCamX; ffCamX = cam.x;
    const W = S.vw + 80;
    for (let n = FF.length - 1; n >= 0; n--) {
      const f = FF[n], age = t - f.born;
      if (!O.reduce) {
        f.vx += (Math.random() - .5) * .0016 * dt; f.vy += (Math.random() - .5) * .0012 * dt;
        f.vx *= f.burst ? .985 : .99; f.vy *= f.burst ? .985 : .99;
        f.x += f.vx * dt - dx * f.z; f.y += f.vy * dt;
        if (f.burst && age > 2600) { f.burst = false; }
      }
      f.x = ((f.x + 40) % W + W) % W - 40;
      if (f.y < S.navH - 20) f.vy += .002 * dt; if (f.y > S.G + 40) f.vy -= .002 * dt;
      const tw = .3 + .7 * Math.max(0, Math.sin(t * f.sp + f.ph)), a = Math.min(1, age / 900) * tw * (.55 + .45 * Math.max(0, lightV));
      if (a < .02) continue;
      const sy = f.y + cam.y * f.z, s = f.r * ffD;
      if (sy < -20 || sy > S.H + 20) continue;
      ffCtx.globalAlpha = a; ffCtx.drawImage(ffSprite, f.x * ffD - s, sy * ffD - s, s * 2, s * 2);
    }
    ffCtx.globalAlpha = 1;
  }
  function ffBurst(sx, sy, n) { for (let j = 0; j < n; j++) FF.push(newFF(sx, sy - (cam ? cam.y : 0), true)); kick(); }

  /* ---------- destellos (estrellas de 4 puntas) ---------- */
  const STAR = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path d="M0-10 2.2-2.2 10 0 2.2 2.2 0 10-2.2 2.2-10 0-2.2-2.2Z"/></svg>';
  function sparkAt(host, x, y, n = 8) {
    if (O.reduce) return;
    for (let j = 0; j < n; j++) {
      const s = document.createElement("span"), a = Math.random() * 6.283, r = 30 + Math.random() * 70;
      s.className = "vz-spk"; s.innerHTML = STAR;
      s.style.cssText = `left:${x}px;top:${y}px;--tx:${(Math.cos(a) * r).toFixed(0)}px;--ty:${(Math.sin(a) * r).toFixed(0)}px;--s:${(8 + Math.random() * 12).toFixed(0)}px;--dl:${(Math.random() * .2).toFixed(2)}s`;
      s.addEventListener("animationend", () => s.remove()); host.append(s);
    }
  }
  const sparkScreen = (x, y, n) => sparkAt(fx, x, y, n);
  const sparkEl = (el, n) => { const r = el.getBoundingClientRect(); sparkScreen(r.left + r.width / 2, r.top + r.height * .4, n); };

  /* ---------- aviso flotante ---------- */
  let toastT = 0;
  function toast(msg, gold) {
    toastEl.innerHTML = `${gold ? STAR : ""}<span>${esc(msg)}</span>`; toastEl.classList.toggle("au", !!gold);
    toastEl.classList.remove("in"); void toastEl.offsetWidth; toastEl.classList.add("in");
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("in"), 3600);
  }

  /* ---------- ventanas: leer, cantar y trinar ---------- */
  let RD, CP, TR;
  const MODALS = [];
  function buildModals() {
    const mk = (cls, lab) => { const m = document.createElement("div"); m.className = "vz-md " + cls; m.hidden = true; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-labelledby", lab); m.innerHTML = `<div class="vz-md-bd" data-x></div><div class="vz-md-card"></div>`; document.body.append(m); return m; };
    RD = { root: mk("vz-rd", "vzRdQ") }; RD.card = $(".vz-md-card", RD.root);
    CP = { root: mk("vz-cp", "vzCpQ") }; CP.card = $(".vz-md-card", CP.root);
    TR = { root: mk("vz-tr", "vzTrQ") }; TR.card = $(".vz-md-card", TR.root);
    RD.root.addEventListener("click", onReaderClick);
    CP.root.addEventListener("click", onComposerClick); CP.root.addEventListener("submit", onComposerSubmit); CP.root.addEventListener("input", onComposerInput);
    TR.root.addEventListener("click", onTrinosClick);
    document.addEventListener("keydown", e => {
      const m = MODALS[MODALS.length - 1]; if (!m) return;
      if (e.key === "Escape") { e.preventDefault(); m === RD.root ? closeReader() : closeModal(m); }
      else if (e.key === "Tab") trap(e, m);
    });
  }
  function lock(on) {
    document.documentElement.classList.toggle("vz-lock", on);
    ["app", "nav", "tabs"].forEach(id => { const n = document.getElementById(id); if (n) n.inert = on; });
  }
  function openModal(m, focusSel) {
    if (!MODALS.includes(m)) { MODALS.push(m); m._ret = document.activeElement; }
    m.hidden = false; lock(true);
    if (O.reduce) m.classList.add("in"); else requestAnimationFrame(() => requestAnimationFrame(() => m.classList.add("in")));
    setTimeout(() => { const f = (focusSel && $(focusSel, m)) || $(".vz-x", m); if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function closeModal(m, instant) {
    const i = MODALS.indexOf(m); if (i < 0) return;
    MODALS.splice(i, 1); m.classList.remove("in");
    const done = () => { if (!m.classList.contains("in")) m.hidden = true; };
    if (instant || O.reduce) done(); else setTimeout(done, 340);
    if (!MODALS.length) lock(false);
    const r = m._ret; m._ret = null;
    if (!instant && r && r.isConnected && r.focus) r.focus({ preventScroll: true });
    if (!MODALS.length && relayoutPending) { relayoutPending = false; requestAnimationFrame(onResize); }
  }
  function trap(e, root) {
    const f = $$("button:not([disabled]),a[href],input,select,textarea", root).filter(n => n.tabIndex >= 0 && n.getClientRects().length && !n.closest("[hidden]"));
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (!root.contains(document.activeElement)) { e.preventDefault(); a.focus(); }
    else if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  }
  // la ventana nace desde el punto tocado
  function originFrom(m, el) {
    const c = $(".vz-md-card", m);
    if (!el || !el.getBoundingClientRect) { c.style.removeProperty("--ox"); c.style.removeProperty("--oy"); return; }
    const r = el.getBoundingClientRect(), x = r.left + r.width / 2 - innerWidth / 2, y = r.top + r.height / 2 - innerHeight / 2;
    c.style.setProperty("--ox", x.toFixed(0) + "px"); c.style.setProperty("--oy", y.toFixed(0) + "px");
  }

  /* leer un canto */
  function openReader(a, el) {
    RD.a = a; RD.el = el; RD.confirm = false;
    renderReader();
    originFrom(RD.root, el && ($(".vz-bub", el) || el));
    openModal(RD.root, ".vz-rd-go");
  }
  function nextUnread(a) {
    const i = TI[a.tree]; if (i == null) return null;
    const s = BX[i].slots.find(x => x && x.a.id !== a.id && !heard.has(x.a.id));
    return s ? s.a : ofTree(TREES[i].id).find(x => x.id !== a.id && !isHeard(x)) || null;
  }
  function renderReader() {
    const a = RD.a, u = U(), t = treeOf(a), nx = !a.mine ? nextUnread(a) : null;
    RD.card.style.cssText = tvars(t.c) + (RD.card.style.getPropertyValue("--ox") ? `;--ox:${RD.card.style.getPropertyValue("--ox")};--oy:${RD.card.style.getPropertyValue("--oy")}` : "");
    RD.card.innerHTML = `<button class="vz-x" type="button" data-x aria-label="${esc(u.close)}">${A.X}</button>
      <div class="vz-rd-top"><span class="vz-rd-bird${a.mine ? " mine" : isHeard(a) ? " gold" : ""}">${A.BIRD}</span><p class="vz-rd-eb"><svg viewBox="0 0 24 24" aria-hidden="true">${A.GLYPH[t.id]}</svg><b>${esc(t.n[L()])}</b><span>${esc(t.eco[L()])}</span></p></div>
      <p class="vz-rd-q" id="vzRdQ">${esc(qOf(a))}</p>
      <blockquote class="vz-rd-t">${esc(textOf(a))}</blockquote>
      <p class="vz-rd-by">${who(a)}<time>${esc(ago(a.t))}</time>${a.sample ? `<em class="vz-tag">${esc(u.sample)}</em>` : ""}${a.mine ? `<em class="vz-tag mine">${esc(u.mine)}</em>` : ""}</p>
      <div class="vz-rd-act">${a.mine
        ? (RD.confirm ? `<p class="vz-rd-conf">${esc(u.remove_ok)}</p><button class="btn btn-silver" type="button" data-no>${esc(u.no)}</button><button class="btn btn-gold" type="button" data-del>${esc(u.yes)}</button>`
          : `<button class="vz-link" type="button" data-rm>${esc(u.remove)}</button><button class="btn btn-gold vz-rd-go" type="button" data-x>${esc(u.close)}</button>`)
        : `${nx ? `<button class="btn btn-silver vz-rd-go" type="button" data-next>${esc(u.rd_next)}</button>` : ""}<button class="btn btn-gold${nx ? "" : " vz-rd-go"}" type="button" data-sing="${a.tree}">${A.NOTE}<span>${esc(u.rd_sing)}</span></button>`}</div>`;
  }
  function onReaderClick(e) {
    const t = e.target;
    if (t.closest("[data-x]")) return closeReader();
    if (t.closest("[data-next]")) {
      const a = RD.a, nx = nextUnread(a); hearNow(a);
      if (nx) { RD.a = nx; RD.el = birdFor(nx); RD.card.classList.remove("swap"); void RD.card.offsetWidth; RD.card.classList.add("swap"); renderReader(); const f = $(".vz-rd-go", RD.card); if (f) f.focus({ preventScroll: true }); }
      return;
    }
    const s = t.closest("[data-sing]");
    if (s) {
      // de leer a cantar: la ventana nueva nace del botón y, al cerrarse, el foco vuelve al colibrí
      const r = s.getBoundingClientRect(), ret = RD.root._ret, leaving = ret === RD.el || !ret || !ret.isConnected || ret.disabled;
      closeReader(true); openComposer({ tree: s.dataset.sing, from: { getBoundingClientRect: () => r } }); CP.root._ret = leaving ? spareFocus(RD.a) : ret;
      return;
    }
    if (t.closest("[data-rm]")) { RD.confirm = true; renderReader(); $("[data-no]", RD.card)?.focus(); return; }
    if (t.closest("[data-no]")) { RD.confirm = false; renderReader(); return; }
    if (t.closest("[data-del]")) { const a = RD.a; closeModal(RD.root); removeSong(a); }
  }
  const birdFor = a => { const i = TI[a.tree]; if (i == null) return null; const s = BX[i].slots.find(x => x && x.a.id === a.id); return s ? s.el : null; };
  function closeReader(keepLock) {
    const a = RD.a;
    // el foco vuelve al último colibrí leído; si ya se fue, a otro del árbol o al botón de cantar
    const r = RD.root._ret, usable = n => n && n.isConnected && !n.disabled;
    if (!keepLock && !usable(r)) RD.root._ret = usable(RD.el) ? RD.el : spareFocus(a);
    else if (!keepLock && r && r.classList.contains("vz-bird") && usable(RD.el)) RD.root._ret = RD.el;
    closeModal(RD.root, keepLock);
    if (a) setTimeout(() => hearNow(a), O.reduce ? 0 : 160);
  }
  function spareFocus(a) {
    const i = a ? TI[a.tree] : null, box = i != null ? BX[i].box : null;
    return (box && $$(".vz-bird:not([disabled])", box).find(b => b.dataset.id !== (a && a.id) && b.tabIndex === 0)) || $(".vz-cta", hud) || null;
  }
  // marcar como escuchado: el colibrí se vuelve dorado y se va volando
  function hearNow(a) {
    if (!a || a.mine || heard.has(a.id) || a.tree === "kronos") return;
    heard.add(a.id); saveHeard();
    const i = TI[a.tree];
    if (i != null && BX[i].box) {
      const B = BX[i], s = B.slots.find(x => x && x.a.id === a.id);
      if (s) {
        const had = document.activeElement === s.el;
        B.slots[s.j] = null; s.el.classList.add("gold"); s.el.tabIndex = -1; s.el.disabled = true;
        if (had) { const n = spareFocus(a); if (n) n.focus({ preventScroll: true }); }
        const from = wpos(i, TDEF[i].perches[s.j]);
        const sc = worldToScreen(from); ffBurst(sc[0] - stage.getBoundingClientRect().left, sc[1] - stage.getBoundingClientRect().top - 14, 5);
        if (O.reduce) { s.el.remove(); renderGold(i); fill(i, false); }
        else {
          setTimeout(() => { s.el.remove(); goldFlight(i, [from[0], from[1] - 14], a); }, 520);
          setTimeout(() => fill(i, true), 1300);
        }
      } else if (woke[i]) { renderGold(i); fill(i, false); }
    }
    updLight(); updCount(); updDots(); markUnder(a.id); refreshSeed();
  }
  function worldToScreen([x, y]) { const r = stage.getBoundingClientRect(); return [r.left + x + S.fx - (cam ? cam.x : 0), r.top + y + (cam ? cam.y : 0)]; }

  /* cantar: el formulario del árbol (y, si hace falta, primero quién canta) */
  function idFields(pre, v = {}) {
    const u = U(), lg = L();
    const cos = D.countries.filter(c => c.id !== "XX").sort((a, b) => a[lg].localeCompare(b[lg], lg)).concat(D.countries.filter(c => c.id === "XX"));
    return `<label class="vz-fld"><span>${esc(u.name)}</span><input name="name" maxlength="40" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="next" placeholder="${esc(u.name_ph)}" value="${esc(v.name || "")}"></label>
      <label class="vz-fld"><span>${esc(u.country)}</span><select name="co"><option value="">${esc(u.country_ph)}</option>${cos.map(c => `<option value="${c.id}"${v.co === c.id ? " selected" : ""}>${FLAG_OK && c.id !== "XX" ? flagEmoji(c.id) + " " : ""}${esc(c[lg])}</option>`).join("")}</select></label>
      <fieldset class="vz-fld vz-roles"><legend>${esc(u.role)}</legend><div>${D.roles.map(r => `<label class="vz-role"><input type="radio" name="role-${pre}" value="${r.id}"${v.role === r.id ? " checked" : ""}><span>${esc(r[lg])}</span></label>`).join("")}</div></fieldset>`;
  }
  const readId = (box, pre) => ({ name: ($("[name=name]", box).value || "").trim().replace(/\s+/g, " "), co: $("[name=co]", box).value, role: ($(`[name=role-${pre}]:checked`, box) || {}).value || "" });
  function checkId(v, errEl, box) {
    const u = U(), msg = !v.name ? u.err_name : !v.co ? u.err_co : "";
    errEl.textContent = msg;
    if (msg) { const f = $(!v.name ? "[name=name]" : "[name=co]", box); f.focus(); f.classList.add("bad"); setTimeout(() => f.classList.remove("bad"), 600); }
    return !msg;
  }
  function setMe(v) { me = { name: v.name, co: v.co, role: v.role, t: Date.now() }; store.set(KEY.me, me); renderGate(); }
  let draft = { name: "", co: GUESS, role: "" };
  function projectHints() {
    const M = window.MAP_DATA && MAP_DATA.ui; if (!M) return null;
    return (M.es.qs || []).map((q, j) => ({ q: { es: q, en: (M.en.qs || [])[j] || q }, s: null }));
  }
  function openComposer(req) {
    if (!req || TI[req.tree] == null) return;
    CP.mode = "song"; CP.after = null; CP.editId = false;
    CP.req = req; CP.hint = req.ctx && req.ctx.kind === "project" ? req.ctx.sub ?? null : null; CP.text = req.starter || "";
    renderComposer(true);
    originFrom(CP.root, req.from);
    openModal(CP.root, me ? "#vzCpT" : "[name=name]");
    if (me) setTimeout(() => { const ta = $("#vzCpT", CP.card); if (ta) { const n = ta.value.length; ta.setSelectionRange(n, n); } }, 80);
  }
  // solo «quién canta» (para responderle al cronosaurio, si aún no se presentó)
  function openIdOnly(done, from) {
    CP.mode = "id"; CP.after = done; CP.editId = false; CP.req = { tree: TREES[0].id }; CP.hint = null; CP.text = "";
    renderComposer(true);
    originFrom(CP.root, from);
    openModal(CP.root, "[name=name]");
  }
  function confirmId() {
    const box = $(".vz-cp-id", CP.card), v = readId(box, "c");
    if (!checkId(v, $(".vz-err", box), box)) return;
    setMe(v); draft = { ...v };
    if (CP.mode === "id") { const fn = CP.after; CP.after = null; closeModal(CP.root); if (fn) fn(); return; }
    CP.editId = false; renderComposer(false);
    const ta = $("#vzCpT", CP.card); if (ta) { ta.focus(); const n = ta.value.length; ta.setSelectionRange(n, n); }
  }
  function composerHints() {
    const t = TREES[TI[CP.req.tree]], ctx = CP.req.ctx;
    if (ctx && ctx.kind === "project") return projectHints() || t.hints;
    if (ctx && ctx.kind === "propose") return [];
    return t.hints;
  }
  function composerQ() {
    const t = TREES[TI[CP.req.tree]], ctx = CP.req.ctx, u = U();
    return ctx && ctx.kind === "propose" ? fmt(u.prop_q, { r: ctx.rname ? ctx.rname[L()] : "" }) : t.q[L()];
  }
  function renderComposer(first) {
    const u = U(), idMode = CP.mode === "id", t = idMode ? K : TREES[TI[CP.req.tree]], ctx = idMode ? null : CP.req.ctx, hints = idMode ? [] : composerHints();
    const ta0 = first ? null : $("#vzCpT", CP.card), keep = ta0 ? ta0.value : (CP.text || "");
    const idBox = first ? null : $(".vz-cp-id", CP.card), idv = idBox ? readId(idBox, "c") : { ...draft, ...(me || {}) };
    const showId = idMode || !me || CP.editId;
    const sub = CP.hint != null && hints[CP.hint] ? hints[CP.hint].q[L()] : "";
    const ctxLine = ctx && ctx.kind === "project" ? fmt(u.ctx_project, { p: ctx.name ? ctx.name[L()] : "" }) : ctx && ctx.kind === "propose" ? fmt(u.ctx_propose, { r: ctx.rname ? ctx.rname[L()] : "" }) : "";
    CP.card.style.cssText = tvars(t.c) + (CP.card.style.getPropertyValue("--ox") ? `;--ox:${CP.card.style.getPropertyValue("--ox")};--oy:${CP.card.style.getPropertyValue("--oy")}` : "");
    if (idMode) {
      CP.card.innerHTML = `<button class="vz-x" type="button" data-x aria-label="${esc(u.close)}">${A.X}</button>
        <form class="vz-cp-f" novalidate><h3 class="vz-cp-q" id="vzCpQ">${esc(u.cp_id_t)}</h3>
        <div class="vz-cp-id">${idFields("c", idv)}<p class="vz-err" role="alert"></p><button class="btn btn-gold" type="button" data-idok>${esc(u.cp_next)}</button></div></form>`;
      return;
    }
    CP.card.innerHTML = `<button class="vz-x" type="button" data-x aria-label="${esc(u.close)}">${A.X}</button>
      <form class="vz-cp-f" novalidate>
        <p class="vz-cp-eb"><svg viewBox="0 0 24 24" aria-hidden="true">${A.GLYPH[t.id]}</svg><b>${esc(t.n[L()])}</b><span>${esc(t.eco[L()])}</span></p>
        ${ctxLine ? `<p class="vz-cp-ctx">${esc(ctxLine)}</p>` : ""}
        <h3 class="vz-cp-q" id="vzCpQ">${esc(composerQ())}</h3>
        <div class="vz-cp-id"${showId ? "" : " hidden"}><p class="vz-cp-idt">${esc(u.cp_id_t)}</p>${idFields("c", idv)}<p class="vz-err" role="alert"></p><button class="btn btn-gold" type="button" data-idok>${esc(u.cp_next)}</button></div>
        <div class="vz-cp-main"${showId ? " hidden" : ""}>
          <p class="vz-cp-sub"${sub ? "" : " hidden"}>${esc(sub)}</p>
          <div class="vz-cp-ta"><textarea id="vzCpT" maxlength="400" rows="4" placeholder="${esc(u.cp_ph)}" aria-labelledby="vzCpQ">${esc(keep)}</textarea><span class="vz-cp-n" aria-hidden="true">${keep.length}/400</span></div>
          ${hints.length ? `<div class="vz-cp-h"><span>${esc(u.cp_hints)}</span><div>${hints.map((h, j) => `<button type="button" class="vz-hn${CP.hint === j ? " on" : ""}" data-h="${j}" aria-pressed="${CP.hint === j}">${esc(h.q[L()])}</button>`).join("")}</div></div>` : ""}
          <p class="vz-err" role="alert"></p>
          <div class="vz-cp-go">${me ? `<p class="vz-cp-who">${esc(u.cp_who)} ${who(me)}<button type="button" class="vz-link" data-chid>${esc(u.cp_change)}</button></p>` : ""}<button class="btn btn-gold" type="submit">${A.NOTE}<span>${esc(u.cp_go)}</span></button></div>
          <small class="vz-cp-note">${esc(u.cp_note)}</small>
        </div>
      </form>`;
  }
  function onComposerInput(e) {
    if (e.target.id === "vzCpT") { const n = $(".vz-cp-n", CP.card); if (n) n.textContent = e.target.value.length + "/400"; $(".vz-cp-main .vz-err", CP.card).textContent = ""; }
  }
  function onComposerClick(e) {
    const t = e.target;
    if (t.closest("[data-x]")) { CP.after = null; return closeModal(CP.root); }
    if (t.closest("[data-idok]")) return confirmId();
    if (t.closest("[data-chid]")) { CP.editId = true; renderComposer(false); $(".vz-cp-id [name=name]", CP.card)?.focus(); return; }
    const h = t.closest("[data-h]");
    if (h) {
      const j = +h.dataset.h, hints = composerHints(), ta = $("#vzCpT", CP.card);
      CP.hint = CP.hint === j ? null : j;
      const starters = hints.map(x => x.s && x.s[L()]).filter(Boolean);
      if (CP.hint != null && hints[j].s && ta && (!ta.value.trim() || starters.some(s => ta.value.trim() === s.trim()))) ta.value = hints[j].s[L()];
      renderComposer(false); const ta2 = $("#vzCpT", CP.card); if (ta2) { ta2.focus(); const n = ta2.value.length; ta2.setSelectionRange(n, n); }
    }
  }
  function onComposerSubmit(e) {
    e.preventDefault();
    const idb = $(".vz-cp-id", CP.card);
    if (idb && !idb.hidden) confirmId(); else submitSong();
  }
  function submitSong() {
    const u = U(), ta = $("#vzCpT", CP.card); if (!ta || !me || CP.mode !== "song") return;
    const txt = ta.value.trim().replace(/[ \t]+\n/g, "\n"), hints = composerHints(), starters = [CP.req.starter, ...hints.map(x => x.s && x.s[L()])].filter(Boolean).map(s => s.trim());
    if (txt.length < 3 || starters.includes(txt)) { $(".vz-cp-main .vz-err", CP.card).textContent = u.cp_err; ta.focus(); return; }
    const t = TREES[TI[CP.req.tree]], ctx = CP.req.ctx;
    const rec = { id: "yo" + Date.now().toString(36), tree: t.id, t: Date.now(), name: me.name, co: me.co, role: me.role || "", text: txt, lang: L(), q: composerQ(),
      sub: CP.hint != null && hints[CP.hint] ? hints[CP.hint].q[L()] : null,
      ctx: ctx ? (ctx.kind === "project" ? { kind: "project", code: ctx.code, name: ctx.name && ctx.name.es } : { kind: "propose", region: ctx.region }) : null };
    const btn = $(".vz-cp-go .btn", CP.card), r = btn.getBoundingClientRect();
    own.unshift(rec); store.set(KEY.own, own); rebuild();
    closeModal(CP.root, true);
    birth(rec, [r.left + r.width / 2, r.top + r.height / 2]);
  }
  // el canto se pliega en un colibrí plateado que vuela hasta su árbol
  function birth(rec, from) {
    const i = TI[rec.tree], first = own.filter(o => o.tree !== "kronos").length === 1;
    const after = () => {
      cam = camAt(stationFloat());
      const td = TDEF[i], end = worldToScreen(wpos(i, td.mine[0]));   // el canto más nuevo se posa en el primer lugar
      const land = () => {
        if (woke[i]) renderMine(i); else wake(i);
        const b = BX[i].mine.find(m => m.a.id === rec.id); if (b) { b.el.classList.add("born"); const r = b.el.getBoundingClientRect(); sparkScreen(r.left + r.width / 2, r.top + r.height * .7, 12); }
        updLight(); hudS >= 0 && (hud.innerHTML = hudHTML(hudS, false), updDots()); renderUnder();
        if (!active) return;   // si ya se fue a otra sala, sin avisos ni ventanas
        toast(U().sent, true);
        if (!MODALS.length && (!document.activeElement || document.activeElement === document.body)) { const c = $(".vz-cta", hud); if (c) c.focus({ preventScroll: true }); }
        if (first && !quick) setTimeout(() => { if (active && !MODALS.length) openTrinos(); }, 1500);
      };
      if (O.reduce) return land();
      const g = document.createElement("span"); g.className = "vz-ghost"; g.innerHTML = `<span class="vz-face">${A.BIRD}<span class="vz-wg">${A.WING}</span></span>`;
      fx.append(g);
      const dx = end[0] - from[0], pts = [from, [from[0] + dx * .2, from[1] - 160], [end[0] - dx * .25, end[1] - 140], end];
      const kf = Array.from({ length: 25 }, (_, n) => { const [x, y] = bez(...pts, n / 24); return { transform: `translate3d(${x - 23}px,${y - 16}px,0) scaleX(${dx < 0 ? -1 : 1})` }; });
      sparkScreen(from[0], from[1], 10);
      const an = g.animate(kf, { duration: 1500, easing: "cubic-bezier(.45,0,.3,1)", fill: "forwards" });
      an.onfinish = () => { g.remove(); land(); };
    };
    const target = i + 1, there = () => Math.abs(stationFloat() - target) < .04 && docked();
    if (!there() || !inView) {
      goStation(target);
      const t0 = performance.now();
      (function wait() { if (there() || performance.now() - t0 > 2600) setTimeout(after, 120); else requestAnimationFrame(wait); })();
    } else after();
  }
  function removeSong(a) {
    own = own.filter(o => o.id !== a.id); store.set(KEY.own, own); rebuild();
    const i = TI[a.tree]; if (i != null && woke[i]) renderMine(i);
    updLight(); updCount(); updDots(); renderUnder(); toast(U().removed);
    if (hudS >= 0) { hud.innerHTML = hudHTML(hudS, false); updDots(); }
  }

  /* tres trinos rápidos (opinión rápida del documento) */
  function openTrinos(from) {
    TR.step = 0; TR.ans = { ...(quick || {}) }; TR.done = false;
    renderTrinos(); originFrom(TR.root, from); openModal(TR.root, ".vz-tr-o, .vz-tr-n");
  }
  function renderTrinos() {
    const u = U(), lg = L();
    if (TR.done) { TR.card.innerHTML = `<button class="vz-x" type="button" data-x aria-label="${esc(u.close)}">${A.X}</button><div class="vz-tr-done"><span class="vz-tr-star">${STAR}</span><h3 class="vz-tr-q" id="vzTrQ"><span class="gold">${esc(u.tr_done_t)}</span></h3><p>${esc(u.tr_done_p)}</p></div>`; return; }
    const q = D.quick[TR.step], dot = Math.min(2, TR.step);
    let body = "";
    if (q.scale) body = `<div class="vz-tr-sc">${Array.from({ length: q.scale }, (_, j) => `<button type="button" class="vz-tr-n${TR.ans[q.id] === j + 1 ? " on" : ""}" data-v="${j + 1}" aria-pressed="${TR.ans[q.id] === j + 1}" style="--j:${j}"><i></i><span>${j + 1}</span></button>`).join("")}</div><p class="vz-tr-lh"><span>${esc(q.lo[lg])}</span><span>${esc(q.hi[lg])}</span></p>`;
    else if (q.multi) { const sel = TR.ans[q.id] || []; body = `<p class="vz-tr-more">${esc(u.tr_more)}</p><div class="vz-tr-os">${q.opts.map(o => `<button type="button" class="vz-tr-o${sel.includes(o.id) ? " on" : ""}" data-m="${o.id}" aria-pressed="${sel.includes(o.id)}">${esc(o[lg])}</button>`).join("")}</div><button type="button" class="btn btn-gold vz-tr-ok" data-ok>${esc(u.tr_ok)}</button>`; }
    else body = `<div class="vz-tr-os">${q.opts.map(o => `<button type="button" class="vz-tr-o${TR.ans[q.id] === o.id ? " on" : ""}" data-o="${o.id}" aria-pressed="${TR.ans[q.id] === o.id}">${esc(o[lg])}</button>`).join("")}</div>`;
    TR.card.innerHTML = `<button class="vz-x" type="button" data-x aria-label="${esc(u.close)}">${A.X}</button>
      <p class="vz-tr-eb"><span>${esc(u.tr_eb)}</span><span class="vz-tr-steps" aria-hidden="true">${[0, 1, 2].map(j => `<i class="${j < dot ? "ok" : j === dot ? "cur" : ""}"></i>`).join("")}</span>${TR.step === 0 ? `<span class="vz-tr-p">${esc(u.tr_p)}</span>` : ""}</p>
      <h3 class="vz-tr-q" id="vzTrQ">${esc(q.q[lg])}</h3>${body}
      <button type="button" class="vz-link vz-tr-skip" data-x>${esc(u.tr_skip)}</button>`;
  }
  function trinoNext(btn) {
    const r = btn.getBoundingClientRect(); sparkScreen(r.left + r.width / 2, r.top + r.height / 2, 9);
    if (cam && inView) ffBurst(S.fx + (Math.random() - .5) * 120, S.G * .5, 3);
    setTimeout(() => { TR.step++; if (TR.step >= D.quick.length) return finishTrinos(); TR.card.classList.remove("swap"); void TR.card.offsetWidth; TR.card.classList.add("swap"); renderTrinos(); $(".vz-tr-o, .vz-tr-n", TR.card)?.focus({ preventScroll: true }); }, O.reduce ? 0 : 380);
  }
  function finishTrinos() {
    quick = { ...TR.ans, t: Date.now(), lang: L(), name: me ? me.name : "", co: me ? me.co : "", role: me ? me.role : "" };
    store.set(KEY.quick, quick); TR.done = true; renderTrinos(); refreshSeed();
    if (S.ready) ffBurst(S.fx, S.G * .45, 14);   // los trinos encienden más luces en el bosque
    setTimeout(() => { if (TR.done && MODALS.includes(TR.root)) closeModal(TR.root); }, 2200);
  }
  function onTrinosClick(e) {
    const t = e.target, q = D.quick[TR.step];
    if (t.closest("[data-x]")) return closeModal(TR.root);
    if (TR.done || !q) return;
    const o = t.closest("[data-o]"), v = t.closest("[data-v]"), m = t.closest("[data-m]");
    if (o) { TR.ans[q.id] = o.dataset.o; $$(".vz-tr-o", TR.card).forEach(b => { b.classList.toggle("on", b === o); b.setAttribute("aria-pressed", b === o); }); trinoNext(o); }
    else if (v) { TR.ans[q.id] = +v.dataset.v; $$(".vz-tr-n", TR.card).forEach(b => { const on = +b.dataset.v <= +v.dataset.v; b.classList.toggle("on", on); b.setAttribute("aria-pressed", b === v); }); trinoNext(v); }
    else if (m) { const s = new Set(TR.ans[q.id] || []); s.has(m.dataset.m) ? s.delete(m.dataset.m) : s.add(m.dataset.m); TR.ans[q.id] = [...s]; m.classList.toggle("on"); m.setAttribute("aria-pressed", s.has(m.dataset.m)); }
    else if (t.closest("[data-ok]")) trinoNext(t.closest("[data-ok]"));
  }

  /* ---------- la entrada: quién llega al bosque ---------- */
  let gateEdit = false;
  function renderGate() {
    if (!gate) return;
    const u = U();
    if (me && !gateEdit) {
      gate.innerHTML = `<div class="vz-gate-back"><span class="vz-gate-bird awake" aria-hidden="true"><span class="vz-face">${A.BIRD}<span class="vz-wg">${A.WING}</span></span></span>
        <p class="vz-gate-hi" id="vzGateT">${esc(fmt(u.back, { n: me.name }))}<span class="vz-who">${flag(me.co)}${esc(coName(me.co))}${me.role ? " · " + esc(roleName(me.role)) : ""}</span></p>
        <div class="vz-gate-acts"><button type="button" class="btn btn-gold" data-enter>${esc(u.enter)}</button><button type="button" class="vz-link" data-notme>${esc(u.notme)}</button></div></div>`;
      return;
    }
    gate.innerHTML = `<div class="vz-gate-in"><span class="vz-gate-bird${draft.name ? " awake" : ""}" aria-hidden="true"><span class="vz-face">${A.BIRD}<span class="vz-wg">${A.WING}</span></span><i class="vz-zz">z</i><i class="vz-zz">z</i></span>
      <p class="eyebrow">${esc(u.gate_eb)}</p><h2 class="vz-gate-t" id="vzGateT"><span class="gold">${esc(u.gate_t)}</span></h2><p class="vz-gate-p">${esc(u.gate_p)}</p>
      <form class="vz-id" novalidate>${idFields("g", draft)}<p class="vz-err" role="alert"></p><button class="btn btn-gold" type="submit">${esc(u.enter)}</button></form>
      <button type="button" class="vz-link" data-skip>${esc(u.skip)}</button></div>`;
  }
  function enterForest(fromGate) {
    const bird = $(".vz-gate-bird", gate);
    if (bird && !O.reduce) {
      const r = bird.getBoundingClientRect(), g = document.createElement("span");
      g.className = "vz-ghost"; g.innerHTML = `<span class="vz-face">${A.BIRD}<span class="vz-wg">${A.WING}</span></span>`; fx.append(g);
      const x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, kf = Array.from({ length: 21 }, (_, n) => { const t = n / 20; return { transform: `translate3d(${x0 - 23 + Math.sin(t * 5) * 40 * t}px,${y0 - 16 + t * innerHeight * .9 - Math.sin(t * 3.14) * 120}px,0) scale(${1 - t * .3})`, opacity: t > .85 ? (1 - t) / .15 : 1 }; });
      g.animate(kf, { duration: 1300, easing: "ease-in-out", fill: "forwards" }).onfinish = () => g.remove();
      sparkScreen(x0, y0, 10);
    }
    setTimeout(() => goStation(0), fromGate && !O.reduce ? 260 : 0);
  }
  function onSubmit(e) {
    const f = e.target;
    if (f.classList.contains("vz-id")) {
      e.preventDefault();
      const v = readId(f, "g"); if (!checkId(v, $(".vz-err", f), f)) return;
      gateEdit = false; setMe(v); enterForest(true);
    } else if (f.classList.contains("vz-kr-f")) { e.preventDefault(); krSubmit(f); }
  }
  function onInput(e) {
    const f = e.target.closest(".vz-id");
    if (f) {
      draft = readId(f, "g"); const er = $(".vz-err", f); if (er) er.textContent = "";
      // el colibrí de la entrada despierta cuando escribes tu nombre
      const b = $(".vz-gate-bird", gate); if (b) b.classList.toggle("awake", !!draft.name);
    }
  }

  /* ---------- clics dentro de la sala ---------- */
  function onClick(e) {
    const t = e.target;
    const bird = t.closest(".vz-bird");
    if (bird) { const a = byId(bird.dataset.id); if (a && !bird.disabled) openReader(a, bird); return; }
    const go = t.closest("[data-go]"); if (go) { goStation(+go.dataset.go + 1); return; }
    const step = t.closest("[data-step]"); if (step) { stepBy(+step.dataset.step); return; }
    const sing = t.closest("[data-sing]"); if (sing) { openComposer({ tree: sing.dataset.sing, from: sing }); return; }
    if (t.closest("[data-down]")) return goUnder();
    if (t.closest("[data-enter]")) return enterForest(false);
    if (t.closest("[data-skip]")) return goStation(0);
    if (t.closest("[data-notme]")) { me = null; store.del(KEY.me); gateEdit = false; draft = { name: "", co: GUESS, role: "" }; renderGate(); $("[name=name]", gate)?.focus(); return; }
    if (t.closest("[data-trinos]")) return openTrinos(t.closest("[data-trinos]"));
    if (t.closest("[data-up]")) return goStation(1);
    const rt = t.closest(".vz-root"); if (rt) return setFilter(rt.dataset.f);
    const fd = t.closest(".vz-fd"); if (fd) return unearth(fd);
    const kr = t.closest(".vz-kr-art"); if (kr) return krTalk(kr.closest(".vz-kr"), true);
    if (t.closest(".vz-den-art")) return denRoar();
    // tocar un canto lo marca escuchado y la criatura de su madriguera se asoma
    const say = t.closest(".vz-say"); if (say && !t.closest("a,button")) { const a = byId(say.dataset.id); if (a) { hearNow(a); say.classList.add("heard"); } replay($(".vz-cr", say), "wig"); }
  }

  /* ---------- bajo tierra: todos los cantos por orden de llegada ---------- */
  let filter = "all", uio = null, iio = null, utimers = new Map(), fid = 0;
  // vuelve a lanzar una animación de clase aunque ya esté puesta
  const replay = (el, cls) => { if (!el) return; el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  function say(a, cr, j) {
    const t = treeOf(a), u = U();
    return `<article class="vz-say ${j % 2 ? "r" : "l"}${isHeard(a) ? " heard" : ""}${a.mine ? " mine" : ""}" data-tree="${a.tree}" data-id="${a.id}" style="${tvars(t.c)}">
      <span class="vz-cr" aria-hidden="true"><svg viewBox="0 0 48 48">${A.CR[cr]}</svg></span>
      <div class="vz-bbl"><span class="vz-typing" aria-hidden="true"><i></i><i></i><i></i></span>
        <p class="vz-say-q"><svg viewBox="0 0 24 24" aria-hidden="true">${A.GLYPH[t.id]}</svg><span><b>${esc(t.n[L()])}</b> · ${esc(qOf(a))}</span></p>
        <p class="vz-say-t">${esc(textOf(a))}</p>
        <p class="vz-say-by">${who(a)}<time>${esc(ago(a.t))}</time>${a.sample ? `<em class="vz-tag">${esc(u.sample)}</em>` : ""}${a.mine ? `<em class="vz-tag mine">${esc(u.mine)}</em>` : ""}</p>
      </div></article>`;
  }
  // el cronosaurio aparece de repente entre los cantos y cuenta un dato de Colombia
  function krRow(n) {
    const u = U(), txt = K.facts[n % K.facts.length][L()], el = document.createElement("div");
    el.className = `vz-kr ${n % 2 ? "l" : "r"}`; el.setAttribute("style", tvars(K.c));
    el.innerHTML = `<button type="button" class="vz-kr-art" aria-label="${esc(u.kr_again)}">${A.KRBED}<span class="kr-sw">${A.KRONOS}</span></button>
      <div class="vz-kr-bbl"><p class="vz-kr-n">${esc(u.kr_n)}</p><p class="vz-kr-t"><span class="vh">${esc(txt)}</span><span class="vz-kr-ty" aria-hidden="true">${txt.split(" ").map((w, j) => `<i style="--c:${j}">${esc(w)}</i>`).join(" ")}</span></p></div>`;
    return el;
  }
  function krTalk(row, again) {
    if (!row) return;
    if (O.reduce) { row.classList.add("said"); return; }
    const ty = $(".vz-kr-ty", row), n = ty ? ty.children.length : 10, dur = n * 75 + 300;
    if (again) { row.classList.remove("said"); void row.offsetWidth; }
    clearTimeout(row._t1); clearTimeout(row._t2);
    row._t1 = setTimeout(() => { row.classList.add("said", "talk"); row._t2 = setTimeout(() => row.classList.remove("talk"), dur); }, again ? 60 : 650);
  }
  // lo que hay enterrado en la capa: uno o dos hallazgos, cada uno en su hueco de la misma tierra. Los vivos (lombriz,
  // hormigas, la cueva) ya están a la vista; lo demás espera cubierto de polvo hasta que lo desentierras.
  // Cada hallazgo se reconoce por su sitio: la capa (su día, o la guarida) y cuántos iguales van antes en esa capa
  // (`seen`), así sigue siendo el mismo al filtrar, cambiar de idioma o recargar.
  function digRow(kind, ec, at, seen) {
    const list = FINDS[kind] || FINDS.humus, el = document.createElement("div"), u = U(), i = ec[kind] || 0, ks = [list[i % list.length]];
    const k2 = list[(i + 1) % list.length];
    if (!A.FIND[ks[0]].wide && k2 !== ks[0] && !A.FIND[k2].wide) ks.push(k2);
    ec[kind] = i + ks.length;
    el.className = "vz-dig" + (ks.length === 1 ? " one" : "");
    el.innerHTML = ks.map((k, j) => {
      const F = A.FIND[k], nth = seen[k] = (seen[k] || 0) + 1, id = `${at}|${k}|${nth}`, dug = F.alive || found.has(id);
      return `<button type="button" class="vz-fd fd-${k}${dug ? " found" : ""}${F.alive ? " alive" : ""}${F.wide ? " wide" : ""} ${j ? "b" : "a"}" data-k="${k}" data-u="${id}" aria-label="${esc(K.tk[k].n[L()])}"${TOGGLE.has(k) ? ' aria-pressed="false"' : ""}>${A.find(k, "vzF" + (fid++))}</button>`;
    }).join("") + `<span class="vh">${esc(u.tk_hint)}</span>`;
    return el;
  }
  function unearth(b) {
    const k = b.dataset.k, line = K.tk[k] && K.tk[k][L()];
    if (!b.classList.contains("found")) {
      // la primera vez: cae el polvo, saltan migajas de su tierra y aparecen sus colores (y queda guardado); solo
      // este: los iguales de otras capas o más abajo siguen tapados
      found.add(b.dataset.u); store.set(KEY.finds, [...found]);
      b.classList.add("found");
      crumbsEl(b, 12);
    }
    if (TOGGLE.has(k)) b.setAttribute("aria-pressed", b.classList.toggle("on"));
    else { replay(b, "act"); clearTimeout(b._t); b._t = setTimeout(() => b.classList.remove("act"), 2800); }
    if (k === "hormigas" && !O.reduce) $$(".walk", b).forEach(m => { try { m.beginElement(); } catch { } });
    if (k !== "lombriz" || b.classList.contains("on")) sparkEl(b, GOLD.has(k) ? 12 : 5);
    if (line) toast(line, GOLD.has(k));
  }
  // migajas de la misma tierra que saltan al desenterrar
  function crumbsEl(el, n) {
    if (O.reduce) return;
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el), c = [cs.getPropertyValue("--s4").trim() || "#4a3a40", cs.getPropertyValue("--s5").trim() || "#8d7276"];
    for (let j = 0; j < n; j++) {
      const s = document.createElement("span"), sz = 3 + Math.random() * 5;
      s.className = "vz-crm";
      s.style.cssText = `left:${(r.left + r.width * (.25 + Math.random() * .5)).toFixed(0)}px;top:${(r.top + r.height * (.3 + Math.random() * .35)).toFixed(0)}px;background:${c[j % 2]};--tx:${((Math.random() - .5) * 110).toFixed(0)}px;--ty:${(36 + Math.random() * 70).toFixed(0)}px;--s:${sz.toFixed(1)}px;--r:${(Math.random() * 300 - 150).toFixed(0)}deg;--dl:${(Math.random() * .12).toFixed(2)}s`;
      s.addEventListener("animationend", () => s.remove()); fx.append(s);
    }
  }
  // la guarida, al fondo: su pregunta corta (para la campaña) y lo que le han contado
  function denHTML() {
    const u = U(), list = ofTree("kronos");
    return `<section class="vz-den" id="vzDen" aria-labelledby="vzKrQ" data-k="roca" style="${tvars(K.c)};${A.soilVars("roca")}">
      <div class="vz-tex" aria-hidden="true"></div>
      <p class="vz-era"><b>${esc(K.eras.roca.n[L()])}</b><span>${esc(K.eras.roca.t[L()])}</span></p>
      <div class="vz-den-dig"></div>
      <div class="vz-den-in"><div class="vz-cave" aria-hidden="true"></div>
        <button type="button" class="vz-den-art" aria-label="${esc(u.kr_roar)}">${A.KRONOS}</button>
        <div class="vz-den-talk">
          <p class="vz-den-eb">${esc(u.kr_eb)}</p><p class="vz-den-hi">${esc(u.kr_hi)}</p>
          <h3 class="vz-den-q" id="vzKrQ">${esc(K.q[L()])}</h3>
          <form class="vz-kr-f" novalidate><input maxlength="120" placeholder="${esc(u.kr_ph)}" aria-labelledby="vzKrQ" enterkeyhint="send" autocomplete="off"><button class="btn btn-gold" type="submit">${esc(u.kr_go)}</button></form>
          <p class="vz-kr-ok" role="status"></p>
        </div>
      </div>
      <div class="vz-den-col"><p class="vz-den-ct">${esc(u.kr_col)}</p><div>${list.slice(0, 9).map((a, j) => `<span class="vz-den-ph" style="--j:${j}">“${esc(textOf(a))}”<small>${flag(a.co)}</small></span>`).join("")}</div></div>
    </section>`;
  }
  function denRoar() {
    const d = $(".vz-den-art", under); if (!d) return;
    d.classList.remove("hey"); void d.offsetWidth; d.classList.add("hey");
    const f = K.facts[(Math.random() * K.facts.length) | 0][L()];
    toast(f);
  }
  function seedInner() {
    const u = U(), all = forest(), h = all.filter(isHeard).length;
    return `<div class="vz-seed-art" aria-hidden="true">${A.SEED}</div>
      <p class="eyebrow">${esc(u.seed_eb)}</p><h3 class="vz-seed-t"><span class="gold">${esc(u.seed_t)}</span></h3><p class="vz-seed-p">${esc(u.seed_p)}</p>
      <div class="vz-seed-trees">${TREES.map(t => `<button type="button" class="vz-seed-b" data-sing="${t.id}" style="${tvars(t.c)}"><svg viewBox="0 0 24 24" aria-hidden="true">${A.GLYPH[t.id]}</svg><span>${esc(t.n[L()])}</span></button>`).join("")}</div>
      <div class="vz-seed-tr">${quick ? `<p><span class="vz-ok">✦</span> ${esc(u.seed_tr_ok)}</p>` : `<p>${esc(u.seed_tr)}</p><button type="button" class="btn btn-silver" data-trinos>${esc(u.seed_tr_b)}</button>`}</div>
      <p class="vz-seed-sum">${esc(fmt(u.heard_all, { h, n: all.length }))}</p>
      <p class="vz-seed-bye">${esc(u.seed_bye)}</p>
      <button type="button" class="vz-link vz-up" data-up>↑ ${esc(u.seed_up)}</button>`;
  }
  // al fondo solo cambian el resumen y la invitación a los trinos
  function refreshSeed() {
    const s = $("#vzSeed"); if (!s) return;
    const u = U(), all = forest(), h = all.filter(isHeard).length, sum = $(".vz-seed-sum", s), tr = $(".vz-seed-tr", s);
    if (sum) sum.textContent = fmt(u.heard_all, { h, n: all.length });
    if (tr) tr.innerHTML = quick ? `<p><span class="vz-ok">✦</span> ${esc(u.seed_tr_ok)}</p>` : `<p>${esc(u.seed_tr)}</p><button type="button" class="btn btn-silver" data-trinos>${esc(u.seed_tr_b)}</button>`;
  }
  function renderUnder() {
    if (!under) return;
    const u = U(), days = [], songs = forest();
    let cur = null;
    songs.forEach(a => { const k = dayKey(a.t); if (!cur || cur.k !== k) { cur = { k, t: a.t, items: [] }; days.push(cur); } cur.items.push(a); });
    const chips = [["all", u.all, null, songs.length], ...TREES.map(t => [t.id, t.n[L()], t, ofTree(t.id).length])];
    let strata = "";
    days.forEach((d, di) => {
      // cada día más viejo, una era más antigua; pasada la última, todo es roca madre
      const kind = ERAS[Math.min(di, ERAS.length - 1)], sp = SPEAK[kind], era = K.eras[kind];
      strata += `<section class="vz-st st-${kind}" data-d="${di}" data-day="${d.k}" data-k="${kind}" style="${A.soilVars(kind)}">
        <div class="vz-tex" aria-hidden="true"></div>
        <p class="vz-era"><b>${esc(era.n[L()])}</b><span>${esc(era.t[L()])}</span></p>
        <h3 class="vz-day"><span>${esc(dayLabel(d.t))}</span><small>${esc(dayDate(d.t))}</small></h3>
        <div class="vz-says">${d.items.map((a, j) => say(a, sp[j % sp.length], j)).join("")}</div>
      </section>`;
    });
    const keepKr = $(".vz-kr-f input", under)?.value || "";
    under.innerHTML = `<header class="vz-uh" id="vzUh"><svg class="vz-uh-roots" aria-hidden="true"><path/></svg>
        <p class="eyebrow">${esc(u.outro_eb)}</p><h2 class="vz-uh-t"><span class="gold">${esc(u.outro_t)}</span></h2><p class="vz-uh-p">${esc(u.outro_p)}</p></header>
      <div class="vz-ub"><p class="vz-ub-l">${esc(u.ub_l)}</p><div class="vz-roots" role="toolbar" aria-label="${esc(u.ub_l)}">${chips.map(([id, n, t, c]) => `<button type="button" class="vz-root${filter === id ? " on" : ""}" data-f="${id}" aria-pressed="${filter === id}"${t ? ` style="${tvars(t.c)}"` : ""}>${t ? `<svg viewBox="0 0 24 24" aria-hidden="true">${A.GLYPH[id]}</svg>` : ""}<span>${esc(n)}</span><i>${c}</i></button>`).join("")}</div></div>
      <div class="vz-uin"><svg class="vz-spine" aria-hidden="true"><path class="vz-sp0"/><path class="vz-sp1"/></svg>${strata}
        <p class="vz-empty" hidden>${esc(u.ub_empty)}</p>
        ${denHTML()}
        <section class="vz-seed" id="vzSeed" aria-labelledby="vzSeedT">${seedInner()}</section></div>`;
    $(".vz-seed-t", under)?.setAttribute("id", "vzSeedT");
    if (keepKr) $(".vz-kr-f input", under).value = keepKr;
    applyFilter(false); observeUnder(); requestAnimationFrame(spineLayout);
    // si una capa cambia de alto después (la letra que termina de cargar, un canto nuevo), la raíz y la tierra se
    // vuelven a medir; la tierra solo se repinta si su tamaño redondeado cambió
    if (!uro && window.ResizeObserver) uro = new ResizeObserver(() => { if (!uroRaf) uroRaf = requestAnimationFrame(() => { uroRaf = 0; if (active) spineLayout(); }); });
    if (uro) { uro.disconnect(); uro.observe($(".vz-uin", under)); }
  }
  let uro = null, uroRaf = 0;
  function setFilter(f) {
    filter = f;
    $$(".vz-root", under).forEach(b => { const on = b.dataset.f === f; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
    applyFilter(true);
    const ub = $(".vz-ub", under), top = $(".vz-uin", under).getBoundingClientRect().top + scrollY - (ub ? ub.offsetHeight : 0) - S.navH - 8;
    if (scrollY > top) scrollTo({ top, behavior: O.reduce ? "instant" : "smooth" });
  }
  function applyFilter(anim) {
    under.dataset.f = filter;
    const t = filter === "all" ? null : TREES[TI[filter]];
    under.style.cssText = `--navh:${S.navH}px;--grain:${A.GRAIN};` + (t ? tvars(t.c) : "");
    $$(".vz-kr, .vz-dig", under).forEach(n => n.remove());
    let any = false, vis = 0, enc = 0, last = null;
    const ec = {};   // por era: el siguiente hallazgo que toca desenterrar
    fid = 0;
    $$(".vz-st", under).forEach(st => {
      const kind = st.dataset.k, at = st.dataset.day, seen = {};
      let n = 0, prev = false, dug = 0, owe = false;
      $$(".vz-say", st).forEach(s => {
        const on = filter === "all" || s.dataset.tree === filter; s.hidden = !on;
        if (!on) return;
        // cada seis cantos aparece el cronosaurio; en cada capa, al tercer canto (y luego cada cuatro), algo enterrado.
        // Si los dos caen en el mismo sitio, el hallazgo espera al canto siguiente.
        const digHere = n % 4 === 2 || owe;
        if (vis % 6 === 0) { s.before(krRow(enc++)); prev = false; owe = digHere; }
        else if (digHere) { s.before(digRow(kind, ec, at, seen)); prev = false; dug++; owe = false; }
        // zigzag según los visibles: izquierda, derecha… y cada uno encaja bajo el canto anterior
        s.classList.toggle("l", n % 2 === 0); s.classList.toggle("r", n % 2 === 1); s.classList.toggle("pk", prev);
        n++; vis++; prev = true; if (anim) s.classList.remove("in", "said");
      });
      // ninguna capa se queda sin algo que desenterrar
      if (n && (!dug || owe)) $(".vz-says", st).append(digRow(kind, ec, at, seen));
      st.hidden = n === 0; any = any || n > 0;
      // el nombre de la era solo donde empieza (varios días seguidos pueden ser roca madre)
      if (n) { const e = $(".vz-era", st); if (e) e.hidden = last === kind; last = kind; }
    });
    // la guarida está en la roca madre: si ninguna capa llegó tan hondo, allí empieza y tiene sus propios hallazgos
    const den = $(".vz-den", under);
    if (den) {
      const e = $(":scope > .vz-era", den), dd = $(".vz-den-dig", den);
      if (e) e.hidden = last === "roca";
      if (dd) dd.replaceChildren(...(last === "roca" ? [] : [digRow("roca", ec, "den", {})]));
    }
    $(".vz-empty", under).hidden = any;
    if (anim) { observeUnder(); requestAnimationFrame(spineLayout); }
  }
  function observeUnder() {
    if (uio) uio.disconnect();
    uio = new IntersectionObserver(es => es.forEach(e => {
      const s = e.target, isSay = s.classList.contains("vz-say");
      if (e.isIntersecting) {
        if (!s.classList.contains("in")) {
          s.classList.add("in");
          if (isSay) setTimeout(() => s.classList.add("said"), O.reduce ? 0 : 650);
          if (s.classList.contains("vz-kr")) krTalk(s);
        }
        // un canto leído abajo (1,4 s a la vista) también cuenta como escuchado
        if (isSay && e.intersectionRatio >= .55 && !s.classList.contains("heard") && !utimers.has(s)) utimers.set(s, setTimeout(() => { utimers.delete(s); const a = byId(s.dataset.id); if (a && active && s.isConnected) { hearNow(a); s.classList.add("heard"); } }, 1400));
      } else if (utimers.has(s)) { clearTimeout(utimers.get(s)); utimers.delete(s); }
    }), { threshold: [0, .55], rootMargin: "0px 0px -8% 0px" });
    $$(".vz-say:not([hidden]), .vz-kr, .vz-dig, .vz-den-art, .vz-seed-art", under).forEach(s => uio.observe(s));
    // lo que queda lejos de la pantalla se queda quieto (sus adornos animados no gastan cuadros); lo que se acerca
    // se despierta y, si su tierra aún no estaba dibujada, se dibuja ya
    if (iio) iio.disconnect();
    iio = new IntersectionObserver(es => es.forEach(e => { e.target.classList.toggle("idle", !e.isIntersecting); if (e.isIntersecting) soilNow(e.target); }), { rootMargin: "100% 0px" });
    $$(".vz-st, .vz-den, .vz-seed", under).forEach(s => iio.observe(s));
  }
  function markUnder(id) { const s = under && $(`.vz-say[data-id="${id}"]`, under); if (s) s.classList.add("heard"); }
  // la raíz que baja por todo el subsuelo y se dibuja mientras desciendes; arriba, las raíces del bosque llegan a ella
  let spineLen = 0;
  function spineLayout() {
    const uin = $(".vz-uin", under), sv = $(".vz-spine", under); if (!uin || !sv) return;
    // en pantallas anchas la raíz baja por el centro; en el teléfono, por las criaturas que hablan
    const cr = $(".vz-say:not([hidden]) .vz-cr", uin), ur = uin.getBoundingClientRect();
    const w = uin.clientWidth, h = uin.scrollHeight, x = w > 860 || !cr ? w / 2 : cr.getBoundingClientRect().left - ur.left + cr.offsetWidth / 2;
    sv.setAttribute("viewBox", `0 0 ${w} ${h}`); sv.style.height = h + "px";
    let d = `M${x},0`; for (let y = 60; y <= h; y += 60) d += `Q${(x + (y / 60 % 2 ? 9 : -9)).toFixed(0)},${y - 30} ${x},${y}`;
    $$("path", sv).forEach(p => p.setAttribute("d", d));
    const p1 = $(".vz-sp1", sv); spineLen = p1.getTotalLength(); p1.style.strokeDasharray = `${spineLen} ${spineLen}`; p1._off = null; spineDraw();
    const uh = $(".vz-uh", under), rs = uh && $(".vz-uh-roots", uh);
    if (rs) {
      const hh = uh.offsetHeight + ($(".vz-ub", under)?.offsetHeight || 0);
      rs.setAttribute("viewBox", `0 0 ${w} ${hh}`); rs.style.height = hh + "px";
      $("path", rs).setAttribute("d", [.1, .27, .5, .73, .9].map(f => { const x0 = w * f; return `M${x0.toFixed(0)},0C${x0.toFixed(0)},${(hh * .5).toFixed(0)} ${(x + (x0 - x) * .2).toFixed(0)},${(hh * .62).toFixed(0)} ${x.toFixed(0)},${hh}`; }).join(""));
    }
    soilLayout();
  }
  // La tierra de cada capa se dibuja a su medida, con la misma semilla para el mismo día, y solo se repinta si la capa
  // cambia de tamaño (el alto se redondea hacia arriba: lo que sobra queda oculto bajo la capa siguiente). La capa que
  // está cerca de la pantalla se dibuja enseguida; las demás, una a una cuando el navegador está libre, o en cuanto
  // se acercan (así entrar a la sección no congela la página dibujando tierra que aún no se ve).
  const soilJobs = new Map();
  let soilT = 0;
  const whenIdle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1500 }) : setTimeout(() => f(null), 90);
  function soilNow(box) { const tx = box && $(":scope > .vz-tex", box), job = tx && soilJobs.get(tx); if (job) { soilJobs.delete(tx); job(); } }
  function soilPump(dl) {
    soilT = 0;
    for (const [tx, job] of soilJobs) { soilJobs.delete(tx); if (tx.isConnected) job(); if (!dl || dl.timeRemaining() < 10) break; }
    if (soilJobs.size) soilT = whenIdle(soilPump);
  }
  function soilLayout() {
    const vh = innerHeight;
    const fit = (box, kind, w, h, sd) => {
      const tx = $(":scope > .vz-tex", box); if (!tx || !w || !h) return;
      const H = Math.ceil((h + 40) / 240) * 240, sz = w + "x" + H;
      if (tx.dataset.sz === sz) { soilJobs.delete(tx); return; }
      const job = () => { tx.dataset.sz = sz; tx.innerHTML = A.soil(kind, w, H, sd); }, r = box.getBoundingClientRect();
      if (r.bottom > -vh && r.top < vh * 2) { soilJobs.delete(tx); job(); } else soilJobs.set(tx, job);
    };
    $$(".vz-st:not([hidden])", under).forEach(st => fit(st, st.dataset.k, st.clientWidth, st.offsetHeight, 101 + (+st.dataset.d) * 37));
    const den = $(".vz-den", under);
    if (den) {
      fit(den, "roca", den.clientWidth, den.offsetHeight, 977);
      // la boca de la cueva rodea al cronosaurio y su pregunta
      const cv = $(".vz-cave", den), w = cv && cv.clientWidth, h = cv && cv.clientHeight, sz = w + "x" + h;
      if (cv && w && h && cv.dataset.sz !== sz) { cv.dataset.sz = sz; cv.innerHTML = A.cave(w, h, 983, w / 2, h / 2, w / 2 - 4, h / 2 - 4); }
    }
    if (soilJobs.size && !soilT) soilT = whenIdle(soilPump);
  }
  function spineDraw() {
    const sv = under && $(".vz-spine", under); if (!sv || !spineLen) return;
    const r = sv.getBoundingClientRect(), prog = clamp((innerHeight * .75 - r.top) / r.height, 0, 1), p1 = $(".vz-sp1", sv), off = (spineLen * (1 - prog)).toFixed(1);
    if (p1._off !== off) { p1._off = off; p1.style.strokeDashoffset = off; }   // solo si cambió: escribir el estilo obliga a recalcularlo
  }

  /* la pregunta del cronosaurio */
  function krSubmit(f) {
    const inp = $("input", f), v = inp.value.trim(), ok = $(".vz-kr-ok", under), u = U();
    if (v.length < 2) { inp.focus(); inp.classList.add("bad"); setTimeout(() => inp.classList.remove("bad"), 600); return; }
    const save = () => {
      const rec = { id: "yo" + Date.now().toString(36), tree: "kronos", t: Date.now(), name: me.name, co: me.co, role: me.role || "", text: v, lang: L(), q: K.q[L()] };
      own.unshift(rec); store.set(KEY.own, own); rebuild();
      const back = keepPlace(); renderUnder(); back();   // la guarida no se mueve al repintar
      const ok2 = $(".vz-kr-ok", under); if (ok2) ok2.textContent = u.kr_thanks;
      const d = $(".vz-den-art", under); if (d) { d.classList.add("hey"); sparkEl(d, 12); }
      const ph = $(".vz-den-ph", under); if (ph) ph.classList.add("new");
    };
    if (me) return save();
    // sin presentarse aún: primero quién canta
    if (ok) ok.textContent = "";
    openIdOnly(save, f.querySelector("button") || f);
  }

  /* ---------- eventos globales ---------- */
  let lastW = 0, lastH = 0, relayoutPending = false, rt = 0, resizing = false;
  function onResize() {
    const settle = () => requestAnimationFrame(() => { resizing = false; notePlace(); });
    if (!active || !stage) { resizing = false; return; }
    const w = hs.clientWidth, h = forestEl.clientHeight;
    if (w === lastW && h === lastH) return settle();
    if (MODALS.length) { relayoutPending = true; return; }   // con una ventana abierta se espera a cerrarla (el lugar anotado se conserva)
    lastW = w; lastH = h;
    const p = place; layout(); goPlace(p); requestAnimationFrame(spineLayout); settle();
  }
  // Dónde va el visitante: el bosque (y en qué árbol) o el canto del subsuelo que tiene a la vista. Se anota mientras
  // hace scroll porque, cuando llega el aviso de cambio de tamaño, las tarjetas ya se reacomodaron. Tras girar la
  // pantalla, cambiar de idioma o repintar el subsuelo se vuelve allí (la sala lleva overflow-anchor:none para que
  // el navegador no sume su propio ajuste).
  let place = null, placeRaf = 0;
  function whereAmI() {
    if (!S.ready) return null;
    const fr = forestEl.getBoundingClientRect();
    if (fr.top <= 1 && fr.bottom > innerHeight * .5) return { st: Math.round(stationFloat()), top: fr.top };
    const ur = under.getBoundingClientRect();
    if (ur.top < innerHeight && ur.bottom > 0) {
      // el elemento que cruza la línea de lectura (a un 30 % de la zona visible), no el que asoma arriba
      const line = S.navH + (innerHeight - S.navH - S.tabsH) * .3;
      const el = $$(".vz-uh, .vz-say:not([hidden]), .vz-den, .vz-seed", under).find(e => e.getBoundingClientRect().bottom > line);
      if (el) return { sel: el.id ? "#" + el.id : `.vz-say[data-id="${el.dataset.id}"]`, top: el.getBoundingClientRect().top };
    }
    return null;
  }
  function goPlace(p) {
    if (!p) return;
    if (p.st != null) { scrollTo({ top: forestEl.getBoundingClientRect().top + scrollY - p.top, behavior: "instant" }); hs.scrollLeft = p.st * S.vw; return; }
    const n = $(p.sel, under); if (!n) return;
    const d = n.getBoundingClientRect().top - p.top; if (Math.abs(d) > 1) scrollTo({ top: scrollY + d, behavior: "instant" });
  }
  const notePlace = () => { place = active ? whereAmI() : null; };
  function keepPlace() { const p = whereAmI(); return () => goPlace(p); }
  // en pantallas táctiles la página se imanta al bosque, pero solo mientras está a media pantalla: en la entrada y en
  // el subsuelo se lee de corrido
  let snapOn = false;
  function updSnap() {
    const r = forestEl.getBoundingClientRect(), mid = innerHeight / 2, want = active && !!O.coarse && r.top <= mid && r.bottom >= mid;
    if (want !== snapOn) { snapOn = want; document.documentElement.classList.toggle("vz-snap", want); }
  }
  addEventListener("resize", () => { resizing = true; clearTimeout(rt); rt = setTimeout(onResize, 160); });
  addEventListener("scroll", () => {
    if (!active) return;
    kick(); spineDraw(); updSnap();
    if (!resizing && !placeRaf) placeRaf = requestAnimationFrame(() => { placeRaf = 0; if (!resizing) notePlace(); });
  }, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (active && S.ready) layout(); });

  /* ---------- interfaz pública ---------- */
  let pending = null, tio = null;
  function enter() {
    if (!root) return;
    active = true;
    requestAnimationFrame(() => {
      if (!active) return;
      lastW = hs.clientWidth; lastH = forestEl.clientHeight;
      layout(); if (!pending) hs.scrollLeft = 0;
      updArrows(); updSnap(); notePlace();
      if (!tio) { tio = new IntersectionObserver(es => { inView = es[es.length - 1].isIntersecting; if (inView) kick(); }); tio.observe(forestEl); }
      inView = true; kick(true);
      requestAnimationFrame(spineLayout);
      if (pending) { const r = pending; pending = null; runPending(r); }
    });
  }
  function runPending(r) {
    const i = TI[r.tree]; if (i == null) return;
    goStation(i + 1, true);
    setTimeout(() => { if (active) openComposer(r); }, O.reduce ? 60 : 650);
  }
  function leave() {
    active = false; inView = false;
    document.documentElement.classList.remove("vz-snap"); snapOn = false;
    const reading = MODALS.includes(RD.root) ? RD.a : null;
    [...MODALS].forEach(m => closeModal(m, true));
    // lo que estaba leyendo al salir cuenta como escuchado (sin vuelos: al volver se repinta el bosque)
    if (reading && !reading.mine && !heard.has(reading.id)) { heard.add(reading.id); saveHeard(); markUnder(reading.id); refreshSeed(); }
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    drag = null; hs && hs.classList.remove("drag");
    toastEl && toastEl.classList.remove("in");
  }
  // idioma con el que está dibujada la sala: al arrancar, applyI18n pedía otra vez el mismo dibujo (el subsuelo entero dos veces)
  let drawnLang = null;
  function setLang() {
    if (!root || drawnLang === L()) return;
    drawnLang = L();
    const back = active ? keepPlace() : () => { };
    renderGate(); renderArrows();
    if (S.ready && active) layout();
    if (hudS >= 0) { hud.innerHTML = hudHTML(hudS, false); updDots(); }
    BX.forEach(B => B.slots.concat(B.mine).forEach(s => s && birdLabel(s.el, s.a)));
    $$(".vz-bub.vz-me b", root).forEach(b => b.textContent = U().mine);
    renderUnder(); back();
    if (MODALS.includes(RD.root)) renderReader();
    if (MODALS.includes(CP.root)) renderComposer(false);
    if (MODALS.includes(TR.root)) renderTrinos();
  }
  window.LST = {
    init(o) { O = Object.assign(O, o); if (build()) { renderGate(); renderUnder(); drawnLang = L(); } },
    setLang, enter, leave,
    compose(req) { if (active) runPending(req); else pending = req; },
    // lo que la sala tiene guardado (para revisar cómo quedan organizados los datos)
    data: () => ({ yo: me, cantos: own.map(o => ({ ...o })), trinos: quick, escuchados: [...heard], hallazgos: [...new Set([...found].map(x => x.split("|")[1]))], desenterrados: [...found] }),
    state: () => ({ station: cam ? +cam.st.toFixed(2) : null, hud: hudS, light: +lightV.toFixed(3), woke: [...woke], modal: MODALS.map(m => m.className.split(" ")[1]), filter, flag: FLAG_OK, docked: !!forestEl && docked(), paint: PT.map(p => +p.cur.toFixed(1)) })
  };
})();
