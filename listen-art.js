// Sala III · dibujos del bosque de los cantos, en SVG generado (sin imágenes). Cada árbol se dibuja dos veces con la
// misma forma: de noche (azul, siempre visible) y con sus colores reales, la capa que se va pintando desde la raíz a
// medida que se escuchan sus cantos. Además: el colibrí, el cronosaurio de Villa de Leyva (compañero del subsuelo),
// los hallazgos y tesoros de la tierra colombiana, la semilla e iconos.
// Regla de dibujo (la del frailejón): todo nace de algo —hojas de un centro, ramas del tronco, racimos al final de
// cada rama— y lo que se superpone va de atrás hacia adelante con relleno opaco; las masas (copas, tronco con ramas)
// tienen un solo contorno exterior, sin costuras por dentro.
window.LISTEN_ART = (() => {
  "use strict";
  const R = Math.PI / 180;
  const f = n => Math.round(n * 10) / 10;
  const p = (x, y) => f(x) + "," + f(y);
  let seed = 7;
  const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
  const qpt = (a, c, b, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; };
  const qtan = (a, c, b, t) => { const u = 1 - t, x = 2 * u * (c[0] - a[0]) + 2 * t * (b[0] - c[0]), y = 2 * u * (c[1] - a[1]) + 2 * t * (b[1] - c[1]), l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  // polígono cerrado, siempre en el mismo sentido: así la suma de piezas no deja huecos al rellenar
  function poly(pts) {
    let a = 0; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1; }
    if (a < 0) pts = pts.slice().reverse();
    return "M" + pts.map(q => p(q[0], q[1])).join("L") + "Z";
  }

  /* ---------- piezas ---------- */
  // rama o tronco que se adelgaza a lo largo de una curva (forma cerrada)
  function limbC(a, c, b, w0, w1) {
    const l = [], r = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12, [x, y] = qpt(a, c, b, t), [tx, ty] = qtan(a, c, b, t), w = (w0 + (w1 - w0) * t) / 2;
      l.push([x - ty * w, y + tx * w]); r.push([x + ty * w, y - tx * w]);
    }
    return poly(l.concat(r.reverse()));
  }
  const limb = (x0, y0, x1, y1, bend, w0, w1) => {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1;
    return limbC([x0, y0], [(x0 + x1) / 2 - (y1 - y0) / L * bend, (y0 + y1) / 2 + (x1 - x0) / L * bend], [x1, y1], w0, w1);
  };
  // ramas con familia: curva a→c→b que se adelgaza de w0 a w1. Una hija nace sobre el eje de su madre (en t) y nunca
  // es más ancha que ella allí, así la horqueta queda adentro de la madera y no asoma ninguna punta.
  const Br = (a, c, b, w0, w1) => ({ a, c, b, w0, w1 });
  const kid = (m, t, c, b, w1, wk = .8) => Br(qpt(m.a, m.c, m.b, t), c, b, (m.w0 + (m.w1 - m.w0) * t) * wk, w1);
  const wood = rs => rs.map(r => limbC(r.a, r.c, r.b, r.w0, r.w1)).join("");
  // hoja de palma de línea (la usan los helechos del primer plano y el fósil de fondo)
  function frond(x0, y0, ang, len, droop, leaf) {
    const a = ang * R, dx = Math.cos(a), dy = Math.sin(a);
    const A = [x0, y0], B = [x0 + dx * len, y0 + dy * len + droop * len * .55], C = [x0 + dx * len * .55, y0 + dy * len * .55 - Math.abs(dx) * len * .08];
    let d = `M${p(...A)}Q${p(...C)} ${p(...B)}`;
    for (let t = .14; t <= .97; t += .068) {
      const [x, y] = qpt(A, C, B, t), [tx, ty] = qtan(A, C, B, t), l = leaf * (1.05 - t * .6);
      for (const s of [-1, 1]) {
        const r = s * 60 * R, c = Math.cos(r), sn = Math.sin(r);
        let vx = tx * c - ty * sn, vy = tx * sn + ty * c + .55;
        const vl = Math.hypot(vx, vy) || 1; vx = vx / vl * l; vy = vy / vl * l;
        d += `M${p(x, y)}l${f(vx)},${f(vy)}`;
      }
    }
    return d;
  }
  // hoja de palma rellena: raquis curvo con el borde dentado de los foliolos (los de abajo cuelgan más)
  function plume(cx, cy, ang, len, droop, w, saw = .34) {
    const a = ang * R, dx = Math.cos(a), dy = Math.sin(a);
    const A = [cx, cy], B = [cx + dx * len, cy + dy * len + droop * len], C = [cx + dx * len * .55, cy + dy * len * .55 - droop * len * .14];
    const N = 28, L = [], Rr = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, [x, y] = qpt(A, C, B, t), [tx, ty] = qtan(A, C, B, t), nx = -ty, ny = tx;
      const base = Math.pow(Math.sin(Math.PI * Math.pow(t, .72)), .8) * w * Math.min(1, t / .16), tooth = i % 2 ? 1 - saw : 1;
      const lw = base * tooth * (ny > 0 ? 1.2 : .8), rw = base * tooth * (ny > 0 ? .8 : 1.2);
      L.push(p(x + nx * lw, y + ny * lw)); Rr.push(p(x - nx * rw, y - ny * rw));
    }
    return { d: "M" + L.join("L") + "L" + Rr.reverse().join("L") + "Z", rib: `M${p(...A)}Q${p(...C)} ${p(...B)}` };
  }
  // copa en racimo (contorno festoneado; siempre en el mismo sentido)
  function blob(cx, cy, r, ry = 1, lobes = 9, j = .12) {
    const pts = [], off = rnd(0, 6.28);
    for (let i = 0; i < lobes; i++) { const a = off + i / lobes * 6.2832, k = 1 + rnd(-j, j); pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * ry * k]); }
    let d = "M" + p(...pts[0]);
    for (let i = 0; i < lobes; i++) {
      const A = pts[i], B = pts[(i + 1) % lobes], mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      d += "Q" + p(cx + (mx - cx) * 1.3, cy + (my - cy) * 1.3) + " " + p(...B);
    }
    return d + "Z";
  }
  // hoja lanceolada (frailejón)
  function leaf(x, y, ang, len, w) {
    const a = ang * R, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    const at = (s, o) => p(x + ux * len * s + nx * w * o, y + uy * len * s + ny * w * o);
    return `M${p(x, y)}C${at(.3, 1)} ${at(.75, .75)} ${at(1, 0)}C${at(.75, -.75)} ${at(.3, -1)} ${p(x, y)}Z`;
  }
  const rib = (x, y, ang, len) => { const a = ang * R; return `M${p(x, y)}L${p(x + Math.cos(a) * len * .9, y + Math.sin(a) * len * .9)}`; };
  // espiral de amonita con costillas
  function spiral(cx, cy, r0, r1, turns, ribs) {
    const N = 140, b = Math.log(r1 / r0) / (turns * 6.2832);
    let d = "", rb = "";
    for (let i = 0; i <= N; i++) { const a = i / N * turns * 6.2832, r = r0 * Math.exp(b * a); d += (i ? "L" : "M") + p(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    for (let i = 6; i <= ribs; i++) {
      const a = i / ribs * turns * 6.2832, r = r0 * Math.exp(b * a), r2 = Math.max(r0 * Math.exp(b * (a - 6.2832)), r * .5);
      rb += `M${p(cx + Math.cos(a) * r, cy + Math.sin(a) * r)}L${p(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2)}`;
    }
    return d + rb;
  }
  const circ = (x, y, r) => `M${p(x - r, y)}a${f(r)},${f(r)} 0 1 1 ${f(2 * r)},0a${f(r)},${f(r)} 0 1 1 ${f(-2 * r)},0Z`;
  const ell = (x, y, rx, ry) => `M${p(x - rx, y)}a${f(rx)},${f(ry)} 0 1 1 ${f(2 * rx)},0a${f(rx)},${f(ry)} 0 1 1 ${f(-2 * rx)},0Z`;
  const star5 = (x, y, r, rot = 0) => { let d = ""; for (let i = 0; i < 5; i++) { const a = (rot - 90 + i * 72) * R; d += `M${p(x + Math.cos(a) * r * .25, y + Math.sin(a) * r * .25)}L${p(x + Math.cos(a) * r, y + Math.sin(a) * r)}`; } return d; };
  // flor del frailejón (de noche: apagada; en la capa pintada: amarilla)
  function daisy(x, y, r, k) {
    let rays = "";
    for (let i = 0; i < 10; i++) { const a = i * 36 * R; rays += `M${p(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15)}L${p(x + Math.cos(a) * r * 2.3, y + Math.sin(a) * r * 2.3)}`; }
    return { b: `<g class="lt lt-fl" style="--k:${k}"><circle class="lt-h" cx="${f(x)}" cy="${f(y)}" r="${f(r * 5)}"/><path class="lt-p" d="${rays}"/><circle class="lt-c" cx="${f(x)}" cy="${f(y)}" r="${f(r)}"/></g>`, rays, x, y, r };
  }

  /* ---------- dos capas con la misma forma: la de noche y la pintada ---------- */
  // colores reales de cada árbol; «v:», «h:» y «r:» son degradados (vertical, horizontal, radial) con paradas «|»
  const PAL = {
    palma: {
      wood: "h:#8c95a8|#f3f5f9|#9aa3b4", woodS: "rgba(255,255,255,.78)", ring: "rgba(96,104,126,.62)",
      frond: "v:#8fe2b0|#2c8f60", frondS: "rgba(222,255,236,.85)", frondB: "v:#5cba86|#1d5c42", frondBS: "rgba(184,240,206,.7)",
      rib: "rgba(244,255,246,.92)", stalk: "rgba(240,200,128,.92)", fruit: "r:#ffe6ae|#f7913c|#b8501a", fruitS: "rgba(255,224,176,.85)",
      root: "rgba(226,180,100,.82)"
    },
    frailejon: {
      wood: "v:#94714f|#4c3729", woodS: "rgba(236,210,174,.72)", dry: "rgba(206,170,120,.8)",
      leaf: "v:#dbe6cb|#7f9b78", leafS: "rgba(248,253,240,.88)", stalk: "rgba(214,222,146,.9)", rib: "rgba(252,255,238,.9)",
      petal: "#ffd84a", core: "r:#fff3aa|#f7b71e|#c47d0c", root: "rgba(226,180,100,.82)"
    },
    guayacan: {
      wood: "v:#a38c78|#5a4a3e", woodS: "rgba(240,218,194,.74)",
      crownB: "v:#f2b830|#a9700c", crownBS: "rgba(255,226,140,.66)", crownF: "v:#ffe56e|#f4b51c", crownFS: "rgba(255,247,200,.92)",
      bloom: "rgba(255,251,218,.95)", root: "rgba(226,180,100,.82)"
    },
    mangle: {
      wood: "v:#a96a4d|#5d3527", woodS: "rgba(244,206,182,.74)",
      crownB: "v:#3a9264|#174a33", crownBS: "rgba(156,226,186,.6)", crownF: "v:#66c98d|#2a7e54", crownFS: "rgba(210,252,226,.88)",
      pod: "v:#93d672|#6b8a3a", podS: "rgba(214,248,194,.82)", leafy: "rgba(220,255,232,.75)",
      water: "h:rgba(47,184,212,0)|rgba(60,196,224,.62)|rgba(47,184,212,0)", ripple: "rgba(176,240,252,.8)", root: "rgba(226,180,100,.82)"
    },
    ceiba: {
      wood: "v:#bcbdaf|#707367", woodS: "rgba(240,242,232,.78)", woodB: "v:#94968a|#4f5249", woodBS: "rgba(218,222,210,.62)", bark: "rgba(96,100,88,.6)",
      crownB: "v:#43925f|#1d4b33", crownBS: "rgba(164,228,190,.6)", crownF: "v:#6ec089|#357c50", crownFS: "rgba(216,252,228,.88)",
      pod: "v:#a8946a|#5f5232", podS: "rgba(232,216,174,.8)", bloom: "rgba(255,206,216,.95)", root: "rgba(226,180,100,.82)"
    }
  };
  let BASE = "", PAINT = "", TID = "";
  const begin = id => { BASE = ""; PAINT = ""; TID = id; };
  const col = k => { const v = PAL[TID][k]; return v && /^[hvr]:/.test(v) ? `url(#vzP-${TID}-${k})` : v || "none"; };
  const sty = (fill, stroke) => ` style="${fill ? `fill:${fill};` : ""}${stroke ? `stroke:${stroke}` : ""}"`;
  // pieza rellena con su contorno (cada una se ve entera, como las hojas del frailejón)
  function solid(cls, key, d) {
    BASE += `<path class="${cls} t-d" pathLength="1" d="${d}"/>`;
    PAINT += `<path class="${cls}"${sty(col(key), col(key + "S"))} d="${d}"/>`;
  }
  // masa: varias formas con un solo contorno exterior (el trazo doble queda debajo del relleno)
  function mass(cls, key, d) {
    BASE += `<path class="${cls} u-o t-d" pathLength="1" d="${d}"/><path class="${cls} u-f t-d" d="${d}"/>`;
    PAINT += `<path class="${cls} u-o"${sty(null, col(key + "S"))} d="${d}"/><path class="${cls} u-f"${sty(col(key))} d="${d}"/>`;
  }
  // trazo sin relleno: anillos, nervios, raíces, flores
  function line(cls, key, d) {
    BASE += `<path class="${cls}" d="${d}"/>`;
    PAINT += `<path class="${cls}"${sty(null, col(key))} d="${d}"/>`;
  }
  const done = o => Object.assign(o, { svg: BASE, paint: PAINT });
  function grad(id, spec) {
    const t = spec[0], cs = spec.slice(2).split("|");
    const stops = cs.map((c, i) => `<stop offset="${f(i / (cs.length - 1))}" stop-color="${c}"/>`).join("");
    return t === "r" ? `<radialGradient id="${id}" cx=".4" cy=".36" r=".68">${stops}</radialGradient>`
      : `<linearGradient id="${id}" x1="0" y1="0" x2="${t === "h" ? 1 : 0}" y2="${t === "v" ? 1 : 0}">${stops}</linearGradient>`;
  }
  const PAINT_DEFS = Object.entries(PAL).map(([tid, o]) => Object.entries(o).filter(([, v]) => /^[hvr]:/.test(v)).map(([k, v]) => grad(`vzP-${tid}-${k}`, v)).join("")).join("");

  /* ---------- árboles (unidades: 400 de ancho, el suelo en y=600; las raíces bajan hasta ~760) ---------- */
  function palma() {
    begin("palma"); seed = 11;
    let roots = "";
    for (let i = 0; i < 11; i++) { const s = i - 5; roots += `M${p(197 + s * 1.2, 598)}Q${p(200 + s * 7, 636)} ${p(200 + s * 19 + rnd(-6, 6), 652 + rnd(10, 74))}`; }
    line("t-r", "root", roots);
    // tronco ceroso, altísimo, con las cicatrices de las hojas caídas
    solid("t-wax", "wood", "M191.5,600C188.5,470 194.6,300 196,164L204,164C205.4,300 211.5,470 208.5,600Z");
    let rings = "";
    for (let y = 180; y < 594; y += 13) { const t = (y - 150) / 450, hw = 3.9 + t * 4.4; rings += `M${p(200 - hw, y)}q${f(hw)},2.4 ${f(hw * 2)},0`; }
    line("t-l t-fine", "ring", rings);
    // dos racimos de frutos: nacen del tronco, bajo las hojas
    const C = [200, 156];
    let stalk = "", fruits = "";
    for (const s of [-1, 1]) {
      const x0 = 200 + s * 3.5, ex = 200 + s * 36, ey = 214;
      stalk += `M${p(x0, 170)}Q${p(200 + s * 16, 170)} ${p(ex, ey)}M${p(200 + s * 22, 186)}l${f(s * 9)},${f(14)}M${p(200 + s * 28, 196)}l${f(s * -6)},${f(16)}`;
      [[0, 0, 4.8], [s * 6.5, 6, 4.4], [s * -5, 7.5, 4.4], [s * 2, 13, 4.6], [s * 9.5, -3, 3.8], [s * 11, 12, 3.9], [s * -8, 15, 3.8], [s * 4, 20, 3.9], [s * 4.5, 2.4, 3.4]]
        .forEach(([dx, dy, r]) => { fruits += circ(ex + dx, ey + dy, r); });
    }
    line("t-l", "stalk", stalk);
    solid("t-fruit", "fruit", fruits);
    // hojas de atrás: un abanico que se abre desde el centro y cae a los lados
    const back = [], bribs = [];
    [[-174, 150, .44, 17], [-152, 158, .32, 18.5], [-130, 152, .18, 18.5], [-110, 140, .07, 17.5], [-70, 140, .07, 17.5], [-50, 152, .18, 18.5], [-28, 158, .32, 18.5], [-6, 150, .44, 17]]
      .forEach(([a, l, dr, w]) => { const q = plume(C[0], C[1], a, l, dr, w); back.push(q.d); bribs.push(q.rib); });
    solid("t-leaf t-back", "frondB", back.join(""));
    line("t-au t-dim", "rib", bribs.join(""));
    // hojas de adelante: más cortas, cuelgan sobre los racimos; la flecha del centro apunta al cielo
    const front = [], fribs = [];
    [[-164, 126, .66, 15.5], [-140, 112, .52, 15], [-40, 112, .52, 15], [-16, 126, .66, 15.5], [-90, 96, -.02, 9.5]]
      .forEach(([a, l, dr, w]) => { const q = plume(C[0], C[1] + 2, a, l, dr, w, a === -90 ? .2 : .34); front.push(q.d); fribs.push(q.rib); });
    solid("t-leaf", "frond", front.join(""));
    line("t-au", "rib", fribs.join(""));
    return done({ id: "palma", top: 52,
      perches: [[62, 118], [338, 118], [34, 236], [366, 236], [200, 40]],
      mine: [[128, 312], [272, 312]],
      roosts: [[146, 120], [254, 120], [104, 150], [296, 150], [178, 98], [222, 98], [70, 184], [330, 184]] });
  }

  function frailejon() {
    begin("frailejon"); seed = 23;
    const Lx = [], Rx = [];
    for (let y = 600, i = 0; y >= 334; y -= 14, i++) { const z = i % 2 ? 5 : 0, sp = (600 - y) * .012; Lx.push(p(180 - z - sp, y)); Rx.push(p(220 + z + sp, y)); }
    const stem = "M" + Lx.join("L") + "L" + Rx.reverse().join("L") + "Z";
    let dry = "";
    for (let y = 352; y < 590; y += 18) for (const s of [-1, 1]) dry += `M${p(200 + s * 12, y)}q${f(s * 6)},8 ${f(s * 3)},16`;
    const back = [], ribs = [];
    for (let i = 0; i < 15; i++) { const a = -168 + i * 11.1, len = 84 + 12 * Math.sin(i * 1.9); back.push(leaf(200, 326, a, len, 12.5)); ribs.push(rib(200, 326, a, len)); }
    const front = [6, 22, 158, 174].map(a => leaf(200, 332, a, 62, 11));
    [6, 22, 158, 174].forEach(a => ribs.push(rib(200, 332, a, 62)));
    const tips = [[150, 178], [176, 140], [216, 132], [248, 170], [198, 104], [126, 214], [272, 208]];
    let stalks = "";
    tips.forEach(([x, y]) => { stalks += `M200,312Q${p(200 + (x - 200) * .25, 250)} ${p(x, y + 5)}`; });
    // dos frailejones pequeños a los lados
    const mini = (x0, s, k) => {
      let d = `M${p(x0 - 9 * s, 600)}L${p(x0 - 8 * s, 600 - 70 * s)}L${p(x0 + 8 * s, 600 - 70 * s)}L${p(x0 + 9 * s, 600)}Z`, lv = "";
      for (let i = 0; i < 11; i++) { const a = -165 + i * 15; lv += leaf(x0, 600 - 72 * s, a, 60 * s, 9 * s); }
      const fx = x0 + 14 * s, fy = 600 - 175 * s;
      return { d, lv, st: `M${p(x0, 600 - 76 * s)}Q${p(x0 + 4 * s, 600 - 130 * s)} ${p(fx, fy + 4)}`, fl: daisy(fx, fy, 4.2, k) };
    };
    const m1 = mini(64, .5, 7), m2 = mini(336, .58, 6);
    line("t-r", "root", "M196,600Q180,640 150,668M204,600Q222,644 254,664M200,600Q198,650 204,700M190,600Q160,628 128,630M210,600Q244,622 276,628");
    solid("t-trunk", "wood", m1.d); solid("t-trunk", "wood", m2.d);
    solid("t-leaf", "leaf", m1.lv); solid("t-leaf", "leaf", m2.lv);
    line("t-l t-fine", "stalk", m1.st + m2.st);
    solid("t-trunk", "wood", stem); line("t-l t-fine", "dry", dry);
    solid("t-leaf", "leaf", back.join("")); line("t-l t-fine", "stalk", stalks);
    solid("t-leaf", "leaf", front.join("")); line("t-au", "rib", ribs.join(""));
    const fl = tips.map(([x, y], k) => daisy(x, y, 5, k)).concat([m1.fl, m2.fl]);
    BASE += `<g class="t-lts">${fl.map(d => d.b).join("")}</g>`;
    PAINT += `<g>${fl.map(d => `<path class="lt-p"${sty(null, col("petal"))} d="${d.rays}"/><circle class="lt-c"${sty(col("core"))} cx="${f(d.x)}" cy="${f(d.y)}" r="${f(d.r * 1.12)}"/>`).join("")}</g>`;
    return done({ id: "frailejon", top: 92,
      perches: [[86, 262], [314, 256], [130, 100], [270, 108], [200, 58]],
      mine: [[118, 396], [282, 392]],
      roosts: [[150, 300], [250, 298], [108, 330], [292, 330], [176, 270], [224, 268], [200, 250], [70, 520]] });
  }

  function guayacan() {
    begin("guayacan"); seed = 31;
    let roots = "";
    for (let i = 0; i < 7; i++) { const s = i - 3; roots += `M${p(200 + s * 4, 600)}Q${p(200 + s * 18, 632)} ${p(200 + s * 38 + rnd(-8, 8), 650 + rnd(16, 70))}`; }
    line("t-r", "root", roots);
    // la copa de atrás: una sola nube de flores, más oscura
    const BK = [[200, 176, 60], [144, 196, 52], [256, 196, 52], [100, 240, 40], [300, 240, 40], [150, 256, 46], [250, 256, 46], [200, 234, 54], [172, 158, 40], [228, 158, 40]];
    mass("t-crown t-back", "crownB", BK.map(([x, y, r]) => blob(x, y, r, 1, 11, .07)).join(""));
    // tronco y ramas en una sola pieza: las horquetas no tienen costuras y cada rama termina en un racimo
    const T = Br([200, 606], [197, 520], [201, 444], 34, 23);
    const Lb = kid(T, .97, [150, 396], [126, 302], 8, .78), Rb = kid(T, .95, [252, 392], [280, 298], 8, .78), Cb = kid(T, 1, [196, 330], [204, 186], 4, .62);
    mass("t-trunk", "wood", wood([T, Lb, Rb, Cb,
      kid(Lb, .5, [118, 318], [96, 266], 4.4, .72), kid(Lb, .66, [150, 280], [150, 212], 3.6, .62),
      kid(Rb, .5, [286, 314], [308, 262], 4.4, .72), kid(Rb, .66, [252, 276], [252, 210], 3.6, .62)]));
    // racimos de flores al final de cada rama
    const FR = [[96, 262, 32], [150, 208, 36], [204, 182, 38], [252, 206, 36], [308, 258, 32], [126, 298, 28], [280, 294, 28], [204, 240, 32]];
    mass("t-crown", "crownF", FR.map(([x, y, r]) => blob(x, y, r, 1, 9, .08)).join(""));
    // las flores (trompetas): de noche, apenas un brillo; pintadas, amarillo pálido sobre el oro
    let fl = "";
    FR.forEach(([x, y, r], j) => { for (let n = 0; n < 4; n++) { const a = (j * 47 + n * 97) * R, d = r * (.25 + .4 * ((n * 37 + j * 11) % 10) / 10); fl += star5(x + Math.cos(a) * d, y + Math.sin(a) * d * .8, 4.2, j * 13 + n * 29); } });
    BK.forEach(([x, y, r], j) => { if (j % 2 === 0) fl += star5(x + Math.cos(j * 71 * R) * r * .55, y - r * .45, 3.6, j * 17); });
    line("t-l t-fine t-fl", "bloom", fl);
    return done({ id: "guayacan", top: 112,
      perches: [[40, 234], [360, 230], [92, 132], [310, 130], [204, 108]],
      mine: [[132, 392], [272, 390]],
      roosts: [[104, 236], [296, 234], [150, 172], [254, 172], [204, 146], [176, 222], [230, 220], [126, 270]] });
  }

  function mangle() {
    begin("mangle"); seed = 41;
    line("t-r", "root", "M130,606Q120,650 100,690M270,606Q284,648 300,692M200,610Q206,660 196,720");
    // propágulos que cuelgan de la copa (su punta nace adentro de ella)
    const pod = (x, y, l) => `M${p(x - 1.6, y)}C${p(x - 2.8, y + l * .42)} ${p(x - 3.6, y + l * .8)} ${p(x, y + l)}C${p(x + 3.6, y + l * .8)} ${p(x + 2.8, y + l * .42)} ${p(x + 1.6, y)}Z`;
    solid("t-trunk", "pod", [[110, 318, 62], [148, 316, 50], [252, 316, 54], [290, 318, 64], [200, 306, 46], [176, 314, 38], [226, 314, 40]].map(q => pod(...q)).join(""));
    // copa de atrás, ancha y baja
    const BK = [[200, 262, 72, .7], [130, 282, 54, .75], [270, 282, 54, .75], [84, 304, 38, .78], [316, 304, 38, .78], [160, 248, 48, .8], [240, 248, 48, .8]];
    mass("t-crown t-back", "crownB", BK.map(([x, y, r, ry]) => blob(x, y, r, ry, 11, .07)).join(""));
    // tronco, ramas y raíces zancudas en una sola pieza: arcos anidados que nacen del tronco y nunca se cruzan
    // (el tronco se afina hacia el agua: el peso lo cargan las raíces)
    const T = Br([200, 605], [200, 470], [200, 344], 9, 17);
    const RT = [[.72, 108, 406, 56], [.58, 140, 446, 100], [.43, 166, 492, 142], [.28, 186, 534, 174],
      [.69, 294, 412, 342], [.55, 262, 452, 302], [.4, 236, 496, 258], [.25, 215, 538, 226]];
    mass("t-trunk", "wood", wood([T,
      kid(T, .93, [150, 336], [120, 304], 5, .8), kid(T, .93, [250, 336], [280, 304], 5, .8), kid(T, 1, [198, 306], [200, 266], 4.6, .7),
      kid(T, .88, [164, 320], [156, 286], 3.4, .5), kid(T, .88, [236, 320], [244, 286], 3.4, .5),
      ...RT.map(([t, cx, cy, ex]) => kid(T, t, [cx, cy], [ex, 604], 4.4, .56))]));
    // el agua donde entran las raíces, con sus ondas
    let rip = ell(200, 605, 8, 2.2);
    RT.forEach(([, , , ex]) => { rip += ell(ex, 605, 10, 2.4); });
    solid("t-wt", "water", "M20,601H380V617H20Z");
    line("t-l t-fine", "ripple", rip);
    // racimos de hojas al final de las ramas
    const FR = [[120, 300, 32, .8], [280, 300, 32, .8], [200, 264, 36, .82], [156, 282, 26, .85], [244, 282, 26, .85]];
    mass("t-crown", "crownF", FR.map(([x, y, r, ry]) => blob(x, y, r, ry, 9, .08)).join(""));
    let lv = "";
    FR.concat(BK.filter((_, j) => j > 2)).forEach(([x, y, r], j) => { for (let n = 0; n < 3; n++) { const a = (j * 53 + n * 120) * R, d = r * .42, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d * .7; lv += `M${p(cx - 4.5, cy + 2)}q${f(4.5)},-6 ${f(9)},0`; } });
    line("t-l t-fine", "leafy", lv);
    return done({ id: "mangle", top: 214, water: true,
      perches: [[38, 300], [362, 296], [104, 214], [296, 212], [200, 186]],
      mine: [[56, 486], [344, 486]],
      roosts: [[120, 276], [280, 276], [164, 240], [236, 240], [200, 230], [88, 300], [312, 300], [200, 290]] });
  }

  function ceiba() {
    begin("ceiba"); seed = 53;
    let roots = "";
    for (let i = 0; i < 6; i++) { const s = i - 2.5; roots += `M${p(200 + s * 14, 600)}Q${p(200 + s * 40, 640)} ${p(200 + s * 66 + rnd(-10, 10), 668 + rnd(10, 80))}`; }
    line("t-r t-rb", "root", roots);
    // vainas de algodón colgando de la copa
    const pod = (x, y) => `M${p(x - .8, y - 14)}L${p(x - .8, y - 4)}C${p(x - 6, y - 2)} ${p(x - 6.4, y + 11)} ${p(x, y + 15)}C${p(x + 6.4, y + 11)} ${p(x + 6, y - 2)} ${p(x + .8, y - 4)}L${p(x + .8, y - 14)}Z`;
    solid("t-trunk", "pod", [[96, 226], [150, 216], [250, 216], [304, 226], [200, 208]].map(q => pod(...q)).join(""));
    // la copa de atrás: una sombrilla ancha y plana
    const BK = [[200, 168, 96, .36], [118, 186, 66, .4], [282, 186, 66, .4], [62, 206, 42, .46], [338, 206, 42, .46], [158, 158, 56, .42], [242, 158, 56, .42]];
    mass("t-crown t-back", "crownB", BK.map(([x, y, r, ry]) => blob(x, y, r, ry, 13, .06)).join(""));
    // el tronco recto y gris con sus contrafuertes y sus ramas en sombrilla, todo en una sola pieza: la base se abre
    // en curva hasta el suelo como las tablas de una ceiba vieja
    // la base: el fondo oscuro entre las tablas…
    solid("t-trunk t-back", "woodB", "M186,430L214,430C218,500 244,572 304,603L96,603C156,572 182,500 186,430Z");
    // …y el tronco recto y gris con sus tablas y sus ramas en sombrilla, todo en una sola pieza. Las tablas de los lados
    // se ven de frente (cuñas que se abren en curva); las de adelante, de canto (finas arriba, con el pie en el suelo).
    // Todas van en el sentido del tronco para unirse sin costura.
    const T = Br([200, 604], [201, 430], [200, 262], 36, 26);
    const L1 = kid(T, .99, [150, 222], [70, 212], 5.5, .7), R1 = kid(T, .99, [250, 220], [330, 208], 5.5, .7);
    const planks = "M192,404C190,480 160,560 126,603L84,603C150,580 183,500 185.6,404Z" +
      "M198,476C194,530 178,576 160,603L142,603C170,574 188,528 194,468Z" +
      "M214.6,410C217,500 252,580 318,603L272,603C238,560 210,480 208,410Z" +
      "M206,468C212,528 230,574 258,603L240,603C222,576 206,530 202,476Z";
    mass("t-trunk", "wood", wood([T, L1, R1, kid(T, 1, [176, 218], [132, 186], 4.6, .56), kid(T, 1, [224, 216], [268, 184], 4.6, .56),
      kid(T, 1, [200, 214], [200, 166], 4.4, .5)]) + planks);
    line("t-l t-fine", "bark", "M194,300C192,380 194,420 192,456M206,320C208,390 206,430 208,456");
    // racimos al final de cada rama
    const FR = [[70, 212, 36, .52], [132, 186, 42, .5], [200, 166, 46, .5], [268, 184, 42, .5], [330, 208, 36, .52]];
    mass("t-crown", "crownF", FR.map(([x, y, r, ry]) => blob(x, y, r, ry, 11, .07)).join(""));
    let fl = "";
    FR.forEach(([x, y, r], j) => { for (let n = 0; n < 3; n++) { const a = (j * 61 + n * 113) * R; fl += star5(x + Math.cos(a) * r * .45, y + Math.sin(a) * r * .22, 3.6, j * 19 + n * 23); } });
    line("t-l t-fine t-fl", "bloom", fl);
    return done({ id: "ceiba", top: 122,
      perches: [[22, 180], [378, 174], [108, 112], [292, 108], [200, 92]],
      mine: [[118, 360], [282, 356]],
      roosts: [[92, 184], [308, 182], [150, 152], [250, 152], [200, 136], [174, 176], [226, 176], [56, 206]] });
  }

  /* ---------- colibrí (perfil, mira a la derecha) ---------- */
  const BIRD = `<svg class="hb" viewBox="0 0 60 40" aria-hidden="true" focusable="false"><path class="hb-t" d="M10,25.5L1.5,21.5L4.8,26.4L1.2,31.2L11,27.6Z"/><path class="hb-b" d="M8.5,25.4C14,20.4 23.5,17.2 32.6,17.1C37.6,17.1 40.8,18.6 42.6,21.2C39.8,26.2 33,29.2 24.4,29.2C17.6,29.2 12.6,28 8.5,25.4Z"/><path class="hb-g" d="M33.5,21.5C36.8,21.2 39.3,22.2 40.8,23.5C38.5,25.8 35.2,26.6 32,26.4Z"/><circle class="hb-h" cx="41" cy="17.2" r="5.6"/><path class="hb-k" d="M46,15.7L59.2,12.8L46.4,17.5Z"/><circle class="hb-e" cx="42.7" cy="16.2" r="1.15"/></svg>`;
  const WING = `<svg class="hw" viewBox="0 0 34 20" aria-hidden="true" focusable="false"><path d="M1,18C6,8 17,1.5 33,1C25,5 14,11 4,19.5Z"/><path class="hw-l" d="M6,15.5C12,10.5 20,6.5 29,3.5"/></svg>`;

  /* ---------- el cronosaurio de Villa de Leyva: esqueleto que despierta, mira a la derecha ---------- */
  const KRONOS = (() => {
    const sp = t => [16 + t * 196, 80 - t * 8 + Math.sin(t * 6.2832 * .9 + .5) * 5];
    let vert = "";
    for (let i = 0; i <= 30; i++) {
      const t = i / 30, [x, y] = sp(t), [x2, y2] = sp(Math.min(1, t + .01)), a = Math.atan2(y2 - y, x2 - x) / R, rx = 1.5 + 3.6 * Math.pow(t, .7);
      vert += `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(rx * .8)}" transform="rotate(${f(a)} ${f(x)} ${f(y)})"/>`;
    }
    let ribs = "";
    for (let t = .44; t <= .87; t += .042) { const [x, y] = sp(t), k = Math.sin((t - .4) / .5 * Math.PI), l = 10 + 22 * k; ribs += `M${p(x, y + 3.5)}Q${p(x + 6, y + l * .55)} ${p(x - 3, y + l)}`; }
    let up = "", lo = "";
    for (let x = 304; x >= 230; x -= 6.5) up += `M${p(x, 82.4)}l-2.3,6.3l-2.3,-6.1`;
    for (let x = 298; x >= 232; x -= 6.5) lo += `M${p(x, 88.6)}l-2.2,-6l-2.2,5.8`;
    const fin = (jx, jy, hx, hy, d, rays) => `<path class="kr-b" d="${limb(jx, jy, hx, hy, 0, 7, 4.6)}"/><path class="kr-b" d="${d}"/><path class="kr-l kr-thin" d="${rays}"/>`;
    return `<svg class="kr-svg" viewBox="0 0 320 150" aria-hidden="true" focusable="false"><g class="kr-body">
      <g class="kr-fl kr-fl2">${fin(90, 88, 79, 106, "M80,103C72,115 60,125 44,133C58,135 74,129 86,113C86,108 84,105 80,103Z", "M80,108L52,130M83,110L60,131M85,112L70,128")}</g>
      <path class="kr-l" d="${ribs}"/><path class="kr-l kr-thin" d="M102,119q8,3 16,0M120,121q8,3 16,0M138,121q8,3 16,0"/>
      <g class="kr-b kr-sp">${vert}</g>
      <g class="kr-fl kr-fl1">${fin(170, 86, 157, 106, "M158,103C150,115 138,127 120,139C134,141 154,133 166,115C166,109 163,105 158,103Z", "M158,109L128,135M161,111L136,137M164,113L147,134")}</g>
      <g class="kr-head"><g class="kr-jaw"><path class="kr-b" d="M212,84C232,88 266,89 310,83C304,92 284,98 254,99C234,99 220,96 212,90Z"/><path class="kr-l kr-thin" d="${lo}"/></g>
        <path class="kr-b" d="M206,64C214,52 236,48 258,52C280,56 300,63 316,73C306,79 288,82 262,83L220,85C212,81 206,74 206,64Z"/><path class="kr-l kr-thin" d="${up}M248,55C268,56 290,62 306,70"/>
        <ellipse class="kr-hole" cx="219" cy="66" rx="5.4" ry="6.2"/><ellipse class="kr-hole" cx="298" cy="70" rx="3.2" ry="1.7"/><circle class="kr-sock" cx="238" cy="63" r="8.6"/><circle class="kr-eye" cx="239" cy="63.5" r="3.8"/></g>
    </g></svg>`;
  })();

  /* ---------- hallazgos del subsuelo (iconos de línea 48×48) ---------- */
  seed = 61;
  const fern = (() => { let d = "M12,38Q22,26 36,10"; for (let t = .12; t < .95; t += .11) { const x = 12 + 24 * t, y = 38 - 28 * t - Math.sin(t * 3.1) * 2, l = 7 * (1 - t * .5); d += `M${p(x, y)}l${f(-l * .9)},${f(-l * .5)}M${p(x, y)}l${f(l * .5)},${f(l * .8)}`; } return d; })();
  const CR = {
    hormiga: `<ellipse cx="15" cy="27" rx="9.5" ry="7.2"/><ellipse cx="28.5" cy="23.5" rx="4.6" ry="3.2"/><circle cx="37" cy="20" r="3.8"/><path d="M26,25L20,34M29,26L29,35M31,25L37,33M26,22L21,14M30,21L32,13M39.5,17L43,10M37.5,16.5L38.5,9"/>`,
    lombriz: `<path d="M4,30C9,22 14,22 18,28S27,35 31,28S40,20 44,26"/><path d="M8,26.2L9.6,28.4M13,23.8L13.6,26.4M22,32L23.4,30M27,32.6L27.4,30.2M35,24L35.6,26.6M40,22.4L40.4,25"/>`,
    armadillo: `<path d="M7,33C7,22 15,14 25,14S43,22 43,33Z"/><path d="M13,33C13,25 17,19 22,16M19,33C19,26 22,20 26,16M25,33C25,26 27,20 30,16.4M31,33C31,26 32,21 34,18"/><path d="M43,30L47,29.5L44.5,33.5M7,31C4,30 2,27 3,24M5,37H45"/>`,
    tiesto: `<path d="M8,15L26,8L42,17L37,38L15,41Z"/><path d="M11,24L15,21L19,24L23,21L27,24L31,21L35,24L39,21M13,31H35"/>`,
    tunjo: `<path class="cr-au" d="M18,8H30V14H18ZM16,14H32V36H16Z"/><path class="cr-au" d="M21,10.5H22.5M25.5,10.5H27M16,18L10,30M32,18L38,30M20,36V43M28,36V43M20,22H28M20,27H28M20,32H28"/>`,
    amonita: `<path d="${spiral(24, 24, 1.6, 18, 3.2, 40)}"/>`,
    tortuga: `<path d="M6,33C6,22 14,14 24,14S42,22 42,33Z"/><path d="M15,33L18,24L24,20L30,24L33,33M18,24H30M24,20V14M42,30L46,28L45,33M8,33L6,37M38,33L40,37"/>`,
    helecho: `<ellipse cx="24" cy="24" rx="20.5" ry="16"/><path d="${fern}"/>`,
    culebra: `<path d="M4,27C8,20 18,17 30,18C37,19 42,22 44,26C37,29 25,31 14,30C9,30 5,29 4,27Z"/><circle cx="31" cy="22" r="2"/><path d="M38,27.5L37,32M6,33C14,38 26,38 36,34"/>`,
    esmeralda: `<path class="cr-em" d="M16,9H32L41,20L24,41L7,20Z"/><path class="cr-em" d="M7,20H41M16,9L13,20L24,41M32,9L35,20L24,41M13,20L19,9M35,20L29,9"/>`,
    pez: `<path d="M5,24C11,15 25,13 35,20L44,13.5L41.6,24L44,34.5L35,28C25,35 11,33 5,24Z"/><circle cx="12.4" cy="22.4" r="1.7"/><path d="M18.4,18.2C20.6,21.6 20.6,26.4 18.4,29.8M23.4,17C25.8,21.2 25.8,26.8 23.4,31M28.4,17.8C30.6,21.4 30.6,26.6 28.4,30.2"/>`
  };

  /* ---------- semilla ---------- */
  const SEED = `<svg viewBox="0 0 120 140" aria-hidden="true" focusable="false"><ellipse class="sd-glow" cx="60" cy="98" rx="50" ry="32"/><path class="sd-sp" d="M60,80C60,64 64,52 74,46M60,72C58,60 52,52 44,48"/><path class="sd-lf" d="M74,46C82,40 92,40 98,44C92,52 82,54 74,46ZM44,48C36,42 26,42 20,46C26,54 36,56 44,48Z"/><path class="sd-s" d="M60,128C42,120 36,100 48,82C54,74 66,74 72,82C84,100 78,120 60,128Z"/><path class="sd-l" d="M60,124C56,110 56,94 60,80"/></svg>`;

  /* ---------- iconos de los árboles (24×24, de línea) ---------- */
  const GLYPH = {
    palma: `<path d="M12 22V9.5M12 9.5C10 6.6 7.2 5.6 4 6.4M12 9.5C14 6.6 16.8 5.6 20 6.4M12 9.5C11.4 6.4 11.6 4.2 12.6 2.4M12 9.5C9 9.6 6.4 11.2 5 13.8M12 9.5C15 9.6 17.6 11.2 19 13.8"/>`,
    frailejon: `<path d="M10.4 22V14.6H13.6V22M12 14.6 6.2 11.4M12 14.6 17.8 11.4M12 14.6 8.4 8.8M12 14.6 15.6 8.8M12 14.6V7.6"/><circle cx="12" cy="5.4" r="1.6"/>`,
    guayacan: `<path d="M12 22V14.5M12 15.5 8.5 12.5M12 15 15.6 12"/><path d="M6.6 13.4A3.2 3.2 0 0 1 6.2 7.2 4 4 0 0 1 13.4 4.8 3.6 3.6 0 0 1 18.8 8.4 2.9 2.9 0 0 1 17.6 13.4Z"/>`,
    mangle: `<path d="M12 9.5V14M5.2 9.6A6.8 4.6 0 0 1 18.8 9.6ZM12 14C9.8 14.2 7.6 17 6.6 20M12 14C14.2 14.2 16.4 17 17.4 20M12 14V20M3 20.5H21"/>`,
    ceiba: `<path d="M3.6 9.4C5 6.4 8.4 5 12 5S19 6.4 20.4 9.4ZM12 9.4V18M8.2 21.2 12 17.4 15.8 21.2M5.8 21.2 10.8 16.4M18.2 21.2 13.2 16.4"/>`
  };
  const NOTE = `<svg class="vz-note" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 18.5V6.5L19 4.5V16.5"/><circle cx="6.8" cy="18.5" r="2.3"/><circle cx="16.8" cy="16.5" r="2.3"/></svg>`;
  const X = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>`;
  const CHEV = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M6 9.5l6 6 6-6"/></svg>`;

  const trees = { palma: palma(), frailejon: frailejon(), guayacan: guayacan(), mangle: mangle(), ceiba: ceiba() };

  /* ==================== el subsuelo ====================
     Regla de dibujo del subsuelo: nada flota. Cada era tiene su tierra —bandas de borde irregular, piedras con la luz
     arriba y su propio rasgo (raicillas, láminas, vetas, brillos del carbón)— y cada hallazgo vive en un hueco excavado
     en esa tierra, con grietas, migajas y un poco de tierra encima. Los colores de la capa llegan por variables
     (--s0…--s7): el hueco, la tierra que tapa y el polvo son del mismo material que los rodea. */
  const TAU = Math.PI * 2;
  const pi = (x, y) => Math.round(x) + "," + Math.round(y);
  // contorno irregular alrededor de un centro; con a0 fijo se sabe qué parte del borde es el techo y cuál el suelo
  function lump(cx, cy, rx, ry, n = 9, j = .14, a0, rot = 0) {
    const pts = [], off = a0 ?? rnd(0, TAU), c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < n; i++) {
      const a = off + i / n * TAU, k = 1 + rnd(-j, j), x = Math.cos(a) * rx * k, y = Math.sin(a) * ry * k;
      pts.push([cx + x * c - y * s, cy + x * s + y * c, a]);
    }
    return pts;
  }
  // curva suave que pasa por todos los puntos (Catmull-Rom convertida en Bézier)
  function curve(pts, closed = true) {
    const n = pts.length, P = i => closed ? pts[(i % n + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
    let d = "M" + p(pts[0][0], pts[0][1]);
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const a = P(i - 1), b = P(i), c = P(i + 1), e = P(i + 2);
      d += "C" + p(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6) + " " + p(c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6) + " " + p(c[0], c[1]);
    }
    return d + (closed ? "Z" : "");
  }
  const stone = (cx, cy, r, k = .78, n = 7, j = .2) => curve(lump(cx, cy, r, r * k, n, j));
  const scaleP = (pts, cx, cy, k) => pts.map(q => [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k, q[2]]);
  function spiralLine(cx, cy, r0, r1, turns) {
    const N = 140, b = Math.log(r1 / r0) / (turns * TAU); let d = "";
    for (let i = 0; i <= N; i++) { const a = i / N * turns * TAU, r = r0 * Math.exp(b * a); d += (i ? "L" : "M") + p(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    return d;
  }
  // estalactita (L > 0, cuelga) o estalagmita (L < 0, sube): base ancha y punta redondeada
  const drip = (x, y, L, w) => `M${p(x - w, y)}C${p(x - w * .8, y + L * .5)} ${p(x - w * .22, y + L * .86)} ${p(x, y + L)}C${p(x + w * .22, y + L * .86)} ${p(x + w * .8, y + L * .5)} ${p(x + w, y)}Z`;
  // destello de cuatro puntas (titila solo; más rápido al tocar el hallazgo)
  const TW = (x, y, s, r = 5) => `<path class="tk-tw" style="--s:${s}" d="M${f(x)},${f(y - r)}L${f(x + r * .24)},${f(y - r * .24)}L${f(x + r)},${f(y)}L${f(x + r * .24)},${f(y + r * .24)}L${f(x)},${f(y + r)}L${f(x - r * .24)},${f(y + r * .24)}L${f(x - r)},${f(y)}L${f(x - r * .24)},${f(y - r * .24)}Z"/>`;

  /* ---------- la tierra de cada era (de arriba abajo, cada capa es más antigua) ---------- */
  const SOIL = {
    humus: { b0: "#2d2024", b1: "#211719", hi: "#382830", lo: "#1a1216", pb: "#45343b", ph: "#836a6e", ps: "#0e090b", rim: "#8d7276", deep: "#0c0709", ln: "#c9a898" },
    arcilla: { b0: "#361e20", b1: "#2a171a", hi: "#432729", lo: "#221214", pb: "#512f2f", ph: "#a06b60", ps: "#130708", rim: "#a06e63", deep: "#0f0607", ln: "#dca487" },
    carbon: { b0: "#19181f", b1: "#111117", hi: "#23222d", lo: "#0a0a0e", pb: "#2c2b36", ph: "#666b88", ps: "#040406", rim: "#5d6383", deep: "#050407", ln: "#93a6dc" },
    lutita: { b0: "#1b1e29", b1: "#141720", hi: "#252a3a", lo: "#0e1018", pb: "#2f3446", ph: "#7882a3", ps: "#06070b", rim: "#6a759c", deep: "#06070b", ln: "#b2bcda" },
    roca: { b0: "#211e28", b1: "#17161e", hi: "#2b2734", lo: "#111017", pb: "#3b3545", ph: "#8b7f99", ps: "#07060a", rim: "#7b6f8a", deep: "#07060a", ln: "#d2c8e2" }
  };
  const soilVars = k => { const P = SOIL[k] || SOIL.humus; return `--s0:${P.b0};--s1:${P.b1};--s2:${P.hi};--s3:${P.lo};--s4:${P.pb};--s5:${P.rim};--s6:${P.deep};--s7:${P.ln}`; };
  // borde de una banda, de izquierda a derecha: ondas largas y rugosidad corta (tierra cortada con pala)
  function edgeLine(w, y0, amp, tilt, jit, step = 16) {
    const l1 = rnd(260, 640), l2 = rnd(80, 170), f1 = rnd(0, TAU), f2 = rnd(0, TAU), pts = [];
    for (let x = -step; x < w + step * 2; x += step * rnd(.7, 1.3)) {
      let y = y0 + Math.sin(x / l1 * TAU + f1) * amp + Math.sin(x / l2 * TAU + f2) * amp * .35 + (x - w / 2) * tilt + rnd(-jit, jit);
      if (rnd(0, 1) < .08) y += rnd(-jit, jit) * 2.4;   // un grumo de vez en cuando
      pts.push([x, y]);
    }
    return pts;
  }
  const line2 = (pts, dy = 0) => pts.map((q, i) => (i ? "L" : "M") + pi(q[0], q[1] + dy)).join("");
  // textura de una capa de w×h px; además, 44 px arriba donde su borde irregular muerde la capa anterior
  function soil(kind, w, h, sd, o = {}) {
    seed = sd;
    const P = SOIL[kind] || SOIL.humus, E = 44, id = "vzSo" + sd;
    w = Math.max(20, Math.round(w)); h = Math.max(20, Math.round(h));
    const top = edgeLine(w, -22, 6, 0, 2.6, 13);
    let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.b0}"/><stop offset="1" stop-color="${P.b1}"/></linearGradient></defs>`;
    s += `<path d="${line2(top)}L${w + 20},${h}L-20,${h}Z" fill="url(#${id})"/>`;
    // bandas: unas más claras, otras más oscuras, con el mismo borde rugoso
    const TH = { humus: [44, 104], arcilla: [30, 76], carbon: [36, 140], lutita: [24, 58], roca: [110, 230] }[kind] || [44, 104];
    const tilt = kind === "humus" ? 0 : rnd(-.018, .018);
    let lt = "", dk = "", rims = "", lam = "", y = rnd(16, 50), prev = edgeLine(w, y, rnd(3, 8), tilt, 2.2);
    while (y < h + 24) {
      const y2 = y + rnd(TH[0], TH[1]), next = edgeLine(w, y2, rnd(3, 9), tilt, 2.2), r = rnd(0, 1);
      const band = line2(prev) + "L" + line2(next.slice().reverse()).slice(1) + "Z";
      if (r < .4) lt += band; else if (r < .78) dk += band;
      rims += line2(prev);
      if (kind === "arcilla" || kind === "lutita") {   // láminas finas dentro de la banda
        const nl = Math.floor(kind === "lutita" ? rnd(2, 5) : rnd(0, 3));
        for (let i = 1; i <= nl; i++) { const dy = (y2 - y) * i / (nl + 1); lam += prev.filter((_, q) => q % 2 === 0).map((q, q2) => (q2 ? "L" : "M") + pi(q[0], q[1] + dy + rnd(-1, 1))).join(""); }
      }
      prev = next; y = y2;
    }
    s += `<path d="${lt}" fill="${P.hi}" opacity=".85"/><path d="${dk}" fill="${P.lo}" opacity=".88"/>`;
    if (lam) s += `<path d="${lam}" fill="none" stroke="${kind === "lutita" ? P.hi : P.lo}" stroke-width=".8" opacity="${kind === "lutita" ? .85 : .55}"/>`;
    // el rasgo de cada era
    if (kind === "humus") {
      // raicillas que bajan de los árboles (pálidas, muy suaves) y túneles viejos de lombriz
      let rt = "", tun = "";
      for (let i = 0, n = Math.max(3, Math.round(w / 160)); i < n; i++) {
        const x0 = rnd(0, w), d = Math.min(h * .85, rnd(110, 380)), m = Br([x0, -16], [x0 + rnd(-50, 50), d * .45], [x0 + rnd(-90, 90), d], rnd(2.6, 4.8), .5);
        rt += wood([m, kid(m, rnd(.25, .45), [m.b[0] + rnd(-60, 60), d * .55], [m.b[0] + rnd(-110, 110), d * rnd(.6, .9)], .4, .7), kid(m, rnd(.5, .7), [m.b[0] + rnd(-50, 50), d * .8], [m.b[0] + rnd(-80, 80), d * rnd(.85, 1.05)], .35, .7)]);
      }
      for (let i = 0, n = Math.max(2, Math.round(w * h / 420000)); i < n; i++) {
        const pts = [[rnd(20, w - 20), rnd(60, h - 40)]];
        for (let j = 0; j < 4; j++) { const q = pts[pts.length - 1]; pts.push([q[0] + rnd(-42, 42), q[1] + rnd(-16, 22)]); }
        tun += curve(pts, false);
      }
      s += `<path d="${rt}" fill="${P.ln}" opacity=".15"/><path d="${tun}" fill="none" stroke="${P.deep}" stroke-width="5" stroke-linecap="round" opacity=".6"/><path d="${tun}" fill="none" stroke="${P.ph}" stroke-width=".8" opacity=".2" transform="translate(0 -2.6)"/>`;
    } else if (kind === "arcilla") {
      // nódulos de arcilla y tiestos de cerámica
      let nd = "", sh = "", zz = "";
      for (let i = 0, n = Math.round(w * h / 90000) + 2; i < n; i++) nd += curve(lump(rnd(0, w), rnd(20, h - 20), rnd(8, 18), rnd(4, 8), 9, .12, 0, rnd(-.3, .3)));
      for (let i = 0, n = Math.round(w * h / 160000) + 2; i < n; i++) {
        const x = rnd(10, w - 10), y0 = rnd(30, h - 20), r = rnd(5, 9), a = rnd(0, TAU);
        sh += `M${pi(x + Math.cos(a) * r, y0 + Math.sin(a) * r)}L${pi(x + Math.cos(a + 2.2) * r * .9, y0 + Math.sin(a + 2.2) * r * .9)}L${pi(x + Math.cos(a + 3.9) * r * 1.1, y0 + Math.sin(a + 3.9) * r * 1.1)}Z`;
        zz += `M${pi(x - r * .5, y0)}l${f(r * .25)},${f(-r * .3)}l${f(r * .25)},${f(r * .3)}l${f(r * .25)},${f(-r * .3)}`;
      }
      s += `<path d="${nd}" fill="${P.hi}" opacity=".75" stroke="${P.ph}" stroke-width=".8" stroke-opacity=".3"/><path d="${sh}" fill="#7a3f2c" opacity=".45"/><path d="${zz}" fill="none" stroke="#e8c39a" stroke-width=".8" opacity=".35"/>`;
    } else if (kind === "carbon") {
      // vetas negras de carbón
      let seam = "";
      for (let i = 0, n = Math.max(1, Math.round(h / 700)); i < n; i++) {
        const y0 = rnd(40, Math.max(60, h - 60)), a = edgeLine(w, y0, rnd(4, 10), tilt, 2.4), b = edgeLine(w, y0 + rnd(16, 40), rnd(4, 10), tilt, 2.4);
        seam += line2(a) + "L" + line2(b.slice().reverse()).slice(1) + "Z";
      }
      s += `<path d="${seam}" fill="#060609" opacity=".85"/>`;
    } else if (kind === "lutita") {
      // vetas blancas de calcita y granitos de pirita en la roca negra
      let vn = "", py = "";
      for (let i = 0, n = Math.max(2, Math.round(w * h / 300000)); i < n; i++) {
        let x = rnd(0, w), y0 = rnd(0, h), a = rnd(-.9, -.3) + (rnd(0, 1) < .5 ? Math.PI : 0), d = `M${pi(x, y0)}`;
        for (let j = 0, m = Math.floor(rnd(5, 10)); j < m; j++) { a += rnd(-.4, .4); const l = rnd(14, 34); x += Math.cos(a) * l; y0 += Math.sin(a) * l; d += `L${pi(x, y0)}`; }
        vn += d;
      }
      for (let i = 0, n = Math.round(w * h / 60000); i < n; i++) py += stone(rnd(0, w), rnd(0, h), rnd(.8, 1.6), 1, 5, .3);
      s += `<path d="${vn}" fill="none" stroke="#dfe3ee" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".14"/><path d="${py}" fill="#e9c46a" opacity=".35"/>`;
    } else if (kind === "roca") {
      // granos del granito y vetas de cuarzo
      const gr = ["", "", ""]; let qv = "";
      for (let i = 0, n = Math.round(Math.min(900, w * h / 2400)); i < n; i++) { const x = rnd(0, w), y0 = rnd(0, h), r = rnd(1, 3.2), a = rnd(0, TAU); gr[i % 3] += `M${pi(x + Math.cos(a) * r, y0 + Math.sin(a) * r)}L${pi(x + Math.cos(a + 2.1) * r, y0 + Math.sin(a + 2.1) * r)}L${pi(x + Math.cos(a + 4.2) * r, y0 + Math.sin(a + 4.2) * r)}Z`; }
      for (let i = 0, n = Math.max(1, Math.round(h / 900)); i < n; i++) qv += curve(edgeLine(w, rnd(40, Math.max(60, h - 40)), rnd(10, 26), rnd(-.06, .06), 3, 40), false);
      s += `<path d="${gr[0]}" fill="#5c4452" opacity=".5"/><path d="${gr[1]}" fill="#4a4858" opacity=".55"/><path d="${gr[2]}" fill="#0b0a0f" opacity=".6"/><path d="${qv}" fill="none" stroke="#e8e4f2" stroke-width="2.4" opacity=".1"/>`;
    }
    // el borde de cada banda: luz arriba, sombra justo debajo
    s += `<g fill="none" stroke="${P.ph}" stroke-width="1" opacity=".24"><path id="${id}r" d="${rims}"/></g><use href="#${id}r" fill="none" stroke="${P.ps}" stroke-width="1.5" opacity=".5" transform="translate(0 1.8)"/>`;
    // piedras: sombra, cuerpo y la luz arriba a la izquierda
    let pf = "", hl = "";
    for (let i = 0, n = Math.round(Math.min(120, Math.max(10, w * h / 34000))); i < n; i++) {
      const u = rnd(0, 1), r = u < .6 ? rnd(2.4, 5) : u < .93 ? rnd(5.5, 10.5) : rnd(12, 19);
      const pts = lump(rnd(0, w), rnd(6, h - 6), r, r * rnd(.6, .86), 7, .2, 0, rnd(-.45, .45));
      pf += curve(pts); hl += curve(pts.slice(4), false);
    }
    s += `<defs><path id="${id}p" d="${pf}"/></defs><use href="#${id}p" fill="${P.ps}" opacity=".55" transform="translate(1.4 2.4)"/><use href="#${id}p" fill="${P.pb}"/><path d="${hl}" fill="none" stroke="${P.ph}" stroke-width="1.1" stroke-linecap="round" opacity=".5"/>`;
    // el contacto con la capa de arriba
    s += `<path d="${line2(top)}" fill="none" stroke="${P.rim}" stroke-width="1.2" opacity=".45"/><path d="${line2(top, 2.2)}" fill="none" stroke="${P.ps}" stroke-width="2" opacity=".6"/>`;
    const box = `width="${w}" height="${h + E}" viewBox="0 ${-E} ${w} ${h + E}" aria-hidden="true" focusable="false"`;
    let out = `<svg class="vz-tex-svg" ${box}>${s}</svg>`;
    if (kind === "carbon") {   // brillos del carbón: tres capas aparte que titilan por turnos (sin repintar la tierra)
      const g = ["", "", ""];
      for (let i = 0, n = Math.round(w * h / 22000); i < n; i++) { const x = rnd(0, w), y0 = rnd(0, h), r = rnd(1.4, 2.8); g[i % 3] += `M${f(x)},${f(y0 - r)}L${f(x + r * .28)},${f(y0 - r * .28)}L${f(x + r)},${f(y0)}L${f(x + r * .28)},${f(y0 + r * .28)}L${f(x)},${f(y0 + r)}L${f(x - r * .28)},${f(y0 + r * .28)}L${f(x - r)},${f(y0)}L${f(x - r * .28)},${f(y0 - r * .28)}Z`; }
      out += g.map((d, i) => `<svg class="vz-gl g${i}" ${box}><path d="${d}" fill="${P.ln}"/></svg>`).join("");
    }
    return out;
  }
  // grano fino de la tierra: un mosaico pequeño que el CSS repite en dos tamaños (no se nota la repetición)
  const GRAIN = (() => {
    seed = 97; let a = "", b = "";
    const dot = (x, y, r) => `M${f(x - r)},${f(y)}a${f(r)},${f(r * .72)} 0 1 0 ${f(2 * r)},0a${f(r)},${f(r * .72)} 0 1 0 ${f(-2 * r)},0`;
    for (let i = 0; i < 80; i++) a += dot(rnd(3, 197), rnd(3, 197), rnd(.6, 1.7));
    for (let i = 0; i < 110; i++) b += dot(rnd(3, 197), rnd(3, 197), rnd(.5, 1.5));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><path d="${a}" fill="#ffeedd" fill-opacity=".075"/><path d="${b}" fill="#000" fill-opacity=".32"/></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  })();

  /* ---------- huecos, tierra que tapa y polvo ---------- */
  // un hueco a partir de su contorno: grietas que salen de su borde, sombra arriba, luz en el labio y migajas en el suelo
  function hollow(pts, o = {}) {
    const d = curve(pts), n = pts.length;
    const cx = pts.reduce((a, q) => a + q[0], 0) / n, cy = pts.reduce((a, q) => a + q[1], 0) / n;
    let crk = "", cr = "";
    for (let c = 0; c < (o.ncr ?? 3); c++) {
      const q = pts[Math.floor(rnd(0, n))]; let x = q[0], y = q[1], b = Math.atan2(y - cy, x - cx);
      crk += `M${p(x, y)}`;
      for (let s = 0, L = (o.cl || 18) * rnd(.7, 1.25); s < 3; s++) { b += rnd(-.55, .55); const l = L / 3 * rnd(.6, 1.3); x += Math.cos(b) * l; y += Math.sin(b) * l * .8; crk += `L${p(x, y)}`; }
    }
    const low = pts.filter(q => q[1] > cy + (Math.max(...pts.map(q2 => q2[1])) - cy) * .3);
    for (let i = 0; i < (o.crumbs ?? 6) && low.length; i++) { const q = low[Math.floor(rnd(0, low.length))], k = rnd(.12, .32); cr += stone(q[0] + (cx - q[0]) * k, q[1] + (cy - q[1]) * k, rnd(1.5, 3.4), .78, 6, .22); }
    return { d, g: `<g class="n${o.slab ? " slab" : ""}"><path class="n-crk2" d="${crk}"/><path class="n-crk" d="${crk}"/><path class="n-hole" d="${d}"/><path class="n-sh" d="${d}"/>${o.rims === false ? "" : `<path class="n-top" pathLength="100" d="${d}"/><path class="n-lip" pathLength="100" d="${d}"/>`}${cr ? `<path class="n-cru" d="${cr}"/>` : ""}</g>` };
  }
  const niche = (cx, cy, rx, ry, o = {}) => hollow(lump(cx, cy, rx, ry, o.n || 12, o.j ?? .1, 0, o.rot || 0), o);
  // la tierra que todavía tapa la mitad de abajo del hallazgo: un montículo partido en terrones (con sus piedritas)
  // que caen al desenterrarlo. Se recorta al hueco, así que puede pasarse de ancho.
  function dust(cx, cy, rx, ry) {
    const n = Math.max(2, Math.min(6, Math.round(rx / 11))), x0 = cx - rx * 3, x1 = cx + rx * 3, yB = cy + ry * 3.4, top = [];
    for (let x = x0; x <= x1 + .1; x += 4) { const t = Math.max(-1, Math.min(1, (x - cx) / (rx * 1.6))); top.push([x, cy + ry * .16 - ry * .26 * (1 - t * t) + rnd(-1.4, 1.4)]); }
    const at = x => Math.max(1, Math.min(top.length - 2, Math.round((x - x0) / 4))), cuts = [0];
    for (let i = 1; i < n; i++) cuts.push(at(cx - rx * 1.1 + rx * 2.2 * i / n + rnd(-rx * .1, rx * .1)));
    cuts.push(top.length - 1);
    // la grieta entre dos terrones baja en zigzag
    const crack = c => { const d = [top[c]]; let [x, y] = top[c]; while (y < yB) { y += rnd(5, 10); x += rnd(-3.5, 3.5); d.push([x, y]); } return d; };
    const cr = cuts.map((c, i) => i && i < n ? crack(c) : null);
    let s = "";
    for (let i = 0; i < n; i++) {
      const seg = top.slice(cuts[i], cuts[i + 1] + 1), left = i ? cr[i].slice(1).reverse() : [[x0, yB]], right = i < n - 1 ? cr[i + 1].slice(1) : [[x1, yB]];
      const xa = Math.max(seg[0][0], cx - rx * 1.4), xb = Math.min(seg[seg.length - 1][0], cx + rx * 1.4);
      let pb = "", hl = "", sp = "";
      for (let j = 0; j < 2; j++) { const pr = lump(rnd(xa, xb), cy + rnd(ry * .1, ry * .6), rnd(2, 3.4), rnd(1.4, 2.4), 7, .2, 0); pb += curve(pr); hl += curve(pr.slice(4), false); }
      for (let j = 0; j < 7; j++) sp += circ(rnd(xa, xb), cy + rnd(0, ry * .9), rnd(.5, 1.1));
      s += `<g style="--i:${i};--rr:${i % 2 ? -1 : 1}"><path class="du-f" d="M${left.concat(seg, right).map(q => p(q[0], q[1])).join("L")}Z"/><path class="du-sp" d="${sp}"/><path class="du-r" d="${curve(seg, false)}"/><path class="du-p" d="${pb}"/><path class="du-ph" d="${hl}"/></g>`;
    }
    return s;
  }
  // tierra suelta en el fondo del hueco, delante del hallazgo (se recorta al hueco)
  function cover(x0, x1, y, ht, nP = 2) {
    const top = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8; top.push([x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * ht + rnd(-1.6, 1.6)]); }
    const tp = curve(top, false);
    let pb = ""; for (let i = 0; i < nP; i++) pb += stone(rnd(x0 + (x1 - x0) * .25, x1 - (x1 - x0) * .25), y - ht * rnd(.25, .65), rnd(2, 3.4));
    return `<path class="cv-f" d="${tp}L${p(x1 + 40, y + 70)}L${p(x0 - 40, y + 70)}Z"/><path class="cv-r" d="${tp}"/>${pb ? `<path class="cv-p" d="${pb}"/>` : ""}`;
  }
  // el hallazgo completo: lo que va detrás, el hueco, el objeto, la tierra encima, el polvo y los efectos
  function wrap(u, vb, N, o = {}) {
    return `<svg class="fd-svg" viewBox="${vb}" aria-hidden="true" focusable="false"><defs><clipPath id="${u}h"><path d="${N.d}"/></clipPath>${o.defs || ""}</defs>${o.under || ""}${N.g}${o.back || ""}`
      + `<g class="fd-o"${o.clip ? ` clip-path="url(#${u}h)"` : ""}>${o.obj || ""}</g>${o.front || ""}`
      + (o.cover ? `<g class="fd-cv" clip-path="url(#${u}h)">${o.cover}</g>` : "")
      + (o.dust ? `<g class="fd-dust" clip-path="url(#${u}h)">${o.dust}</g>` : "")
      + (o.fx ? `<g class="fd-fx">${o.fx}</g>` : "") + `</svg>`;
  }
  const FIND_DEFS = `<linearGradient id="vzNsh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity=".62"/><stop offset=".55" stop-color="#000" stop-opacity="0"/></linearGradient>
    <linearGradient id="vzBrassG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6dc96"/><stop offset=".5" stop-color="#c9a04a"/><stop offset="1" stop-color="#7a5a22"/></linearGradient>
    <linearGradient id="vzIvoryG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf4e2"/><stop offset="1" stop-color="#c7b28a"/></linearGradient>
    <linearGradient id="vzBoneG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ece2ca"/><stop offset="1" stop-color="#a8977a"/></linearGradient>
    <linearGradient id="vzClayG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d98a5c"/><stop offset=".6" stop-color="#a65532"/><stop offset="1" stop-color="#6e3018"/></linearGradient>
    <linearGradient id="vzWoodG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5c38"/><stop offset="1" stop-color="#4c2e1a"/></linearGradient>
    <radialGradient id="vzAmberG" cx=".38" cy=".34" r=".72"><stop offset="0" stop-color="#ffe2a0"/><stop offset=".55" stop-color="#f0a13a"/><stop offset="1" stop-color="#9a4e0c"/></radialGradient>
    <linearGradient id="vzEmG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9af7cb"/><stop offset=".5" stop-color="#2fbf7f"/><stop offset="1" stop-color="#127a4c"/></linearGradient>
    <linearGradient id="vzQzG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".95"/><stop offset="1" stop-color="#c9d1ee" stop-opacity=".6"/></linearGradient>
    <linearGradient id="vzAmeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1dcff"/><stop offset="1" stop-color="#8d5fcf"/></linearGradient>
    <radialGradient id="vzGlowG"><stop offset="0" stop-color="#ffd98a" stop-opacity=".62"/><stop offset=".45" stop-color="#ffcf73" stop-opacity=".2"/><stop offset="1" stop-color="#ffcf73" stop-opacity="0"/></radialGradient>
    <linearGradient id="vzFossG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c2a57c"/><stop offset="1" stop-color="#6a553c"/></linearGradient>
    <linearGradient id="vzShellG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2c494"/><stop offset=".55" stop-color="#b08a58"/><stop offset="1" stop-color="#6e5230"/></linearGradient>
    <linearGradient id="vzMetalG" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a3f4e"/><stop offset=".45" stop-color="#7a8296"/><stop offset="1" stop-color="#2e3240"/></linearGradient>`;

  /* ---------- hallazgos: por era, cada uno en su hueco ---------- */
  const FIND = {};
  const def = (k, o) => { FIND[k] = o; };

  // humus: la lombriz scout asoma de su túnel
  def("lombriz", { alive: true, draw(u) {
    seed = 701;
    const N = niche(110, 88, 21, 10, { n: 10, ncr: 2, cl: 10, crumbs: 0 });
    const T = "M-8,98C16,88 30,110 54,102S88,86 104,89";
    const obj = `<g class="fd-wm"><path class="fd-worm" d="M106,92C106,74 109,58 120,49C128,42 140,46 139,56"/><path class="fd-wrng" d="M105.6,82l9,1.2M106.4,74l8.6,2.6M109.2,66l8,3.8M113.6,58.6l6.4,4.8M120,52l4.6,5.4"/><path class="fd-scarf" d="M106,68L122,62L115,78Z"/><circle class="fd-wog" cx="114.6" cy="67.4" r="2.6"/><circle class="fd-eye" cx="135.4" cy="51.8" r="1.9"/><circle class="fd-eyeh" cx="136" cy="51.2" r=".6"/><path class="fd-smile" d="M131.4,58q3,2.4 6.2,.6"/></g>`;
    return wrap(u, "0 0 160 124", N, { under: `<path class="fd-tun" d="${T}"/><path class="fd-tunr" d="${T}"/>`, obj, front: `<path class="fd-lipf" d="M88,88C94,100 126,100 132,88C124,95 96,95 88,88Z"/>` });
  } });
  // humus: una brújula scout perdida, con raíces encima
  def("brujula", { draw(u) {
    seed = 709;
    const N = niche(80, 64, 52, 42);
    let tk = ""; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, r0 = i % 4 ? 19.6 : 17.2; tk += `M${p(80 + Math.cos(a) * r0, 64 + Math.sin(a) * r0)}L${p(80 + Math.cos(a) * 21.6, 64 + Math.sin(a) * 21.6)}`; }
    const obj = `<g transform="rotate(-14 80 64)"><circle class="fd-ring" cx="80" cy="34" r="5.2"/><circle class="fd-brass" cx="80" cy="64" r="27.5"/><circle class="fd-face" cx="80" cy="64" r="23"/><path class="fd-tick" d="${tk}"/><path class="fd-nmark" d="M80,44.6L82.6,49.2H77.4Z"/><g class="fd-ndl"><path class="fd-ns" d="M80,46L84.4,64H75.6Z"/><path class="fd-ss" d="M80,82L84.4,64H75.6Z"/></g><circle class="fd-pin" cx="80" cy="64" r="2.5"/><path class="fd-gl" d="M64.5,56Q69,47 79,45"/></g>`;
    const front = `<path class="fd-root" d="${limb(6, 30, 74, 108, -16, 5.5, 1.2)}"/><path class="fd-rootl" d="M14,36Q40,52 70,102"/><path class="fd-root" d="${limb(156, 22, 112, 100, 20, 4.6, 1.1)}"/>`;
    return wrap(u, "0 0 160 124", N, { obj, front, cover: cover(86, 150, 100, 12), dust: dust(80, 64, 26, 24) });
  } });
  // humus: hormigas arrieras en sus cámaras, unidas por túneles; al tocarlas recorren el hormiguero
  def("hormigas", { alive: true, draw(u) {
    seed = 719;
    const LOOP = "C62,34 92,46 124,62C118,82 96,98 66,100C46,92 36,64 42,42", P0 = "M42,42" + LOOP, P2 = P0 + LOOP, UP = "M36,36C30,22 38,10 32,-8";
    let ch = "", hd = "";
    [[42, 42, 21, 12], [124, 62, 28, 16], [66, 100, 24, 12]].forEach(([x, y, rx, ry], i) => { const d = curve(lump(x, y, rx, ry, 10, .1, 0)); if (i === 1) hd = d; ch += `<path class="n-hole" d="${d}"/><path class="n-sh" d="${d}"/><path class="n-lip" pathLength="100" d="${d}"/>`; });
    let fung = ""; for (let i = 0; i < 9; i++) fung += stone(124 + rnd(-16, 16), 66 + rnd(-6, 7), rnd(3, 5.4), .8, 7, .2);
    let bits = ""; for (let i = 0; i < 5; i++) bits += leaf(56 + rnd(-6, 22), 102 + rnd(-4, 3), rnd(-160, -20), rnd(6, 9), rnd(2, 3));
    const ANT = `<path class="ant-l" d="M-2,0L-4.4,-3.6M-2,0L-4.8,3.4M.6,0L-.6,-4M.6,0L-.2,4M2.6,0L3.8,-3.6M2.6,0L4.2,3.4"/><ellipse class="ant-b" cx="-4.2" cy="0" rx="3" ry="2.1"/><ellipse class="ant-b" cx=".6" cy="0" rx="1.9" ry="1.4"/><circle class="ant-b" cx="4.2" cy="0" r="1.8"/><path class="ant-lf" d="M3.6,-1.4C3.4,-7.4 8.6,-10.6 12.8,-8.6C11.8,-4.2 7.8,-1.6 3.6,-1.4Z"/>`;
    // dos animaciones por hormiga: una la deja quieta en su sitio; la otra (al tocar) le hace dar la vuelta al hormiguero
    const ants = [.02, .11, .19, .3, .41].map(a => `<g class="ant"><animateMotion dur=".01s" fill="freeze" path="${P2}" keyPoints="${a};${a}" keyTimes="0;1" calcMode="linear" rotate="auto"/><animateMotion class="walk" begin="indefinite" dur="6s" path="${P2}" keyPoints="${a};${f(a + .5)}" keyTimes="0;1" calcMode="linear" rotate="auto"/>${ANT}</g>`).join("");
    return wrap(u, "0 0 180 124", { d: hd, g: `<g class="n">${ch}</g>` }, { under: `<path class="fd-tun s" d="${P0}${UP}"/><path class="fd-tunr s" d="${P0}${UP}"/>`, obj: `<path class="fd-fung" d="${fung}"/><path class="ant-leaf" d="${bits}"/>${ants}` });
  } });
  // humus: una linterna olvidada tras un campamento (se enciende y alumbra la tierra alrededor)
  def("linterna", { draw(u) {
    seed = 727;
    const N = niche(80, 66, 46, 43);
    const obj = `<g transform="rotate(-9 80 72)"><path class="fd-wire" d="M66,46Q80,24 94,46"/><path class="fd-metal" d="M69,46H91L87,38H73Z"/><path class="fd-metal" d="M75,38H85L84,33H76Z"/><path class="fd-glass" d="M70,48C63,58 63,78 70,88H90C97,78 97,58 90,48Z"/><path class="fd-flame" d="M80,58C86.5,65 86.5,75 80,77.5C73.5,75 73.5,65 80,58Z"/><path class="fd-wick" d="M80,77.5V81"/><path class="fd-wire" d="M73,49C69,60 69,76 73,87M87,49C91,60 91,76 87,87"/><path class="fd-metal" d="M66,88H94L96,98Q80,104 64,98Z"/><circle class="fd-knob" cx="97.4" cy="92" r="2.6"/><path class="fd-gl" d="M73,54Q70,64 71,74"/></g>`;
    return wrap(u, "0 0 160 124", N, { back: `<circle class="fd-glow" cx="80" cy="68" r="62"/>`, obj, cover: cover(42, 106, 100, 9), dust: dust(80, 70, 22, 28) });
  } });
  // humus: un hueso viejo («no es mío», dice el cronosaurio)
  def("hueso", { draw(u) {
    seed = 733;
    const N = niche(80, 60, 56, 30);
    // un hueso largo: la caña y una cabeza de dos nudos en cada punta, en una sola silueta (contorno debajo del relleno)
    const a = -9 * R, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, at = (s, o) => [80 + ux * s + nx * o, 60 + uy * s + ny * o];
    const B = limbC(at(-36, 0), at(0, 2.6), at(36, 0), 10.5, 9.5)
      + circ(...at(-40, -6.2), 8.2) + circ(...at(-41, 6.4), 8.6) + circ(...at(40, -5.8), 7.8) + circ(...at(41.5, 6), 8);
    const hl = `M${p(...at(-31, -3.6))}Q${p(...at(0, -1.6))} ${p(...at(31, -3.4))}M${p(...at(-45, -9))}q${f(ux * 3 - nx * 2)},${f(uy * 3 - ny * 2)} ${f(ux * 7)},${f(uy * 7)}`;
    const obj = `<g class="fd-bj"><path class="fd-bone-o" d="${B}"/><path class="fd-bone" d="${B}"/><path class="fd-bonel" d="${hl}"/></g>`;
    return wrap(u, "0 0 160 112", N, { obj, cover: cover(96, 150, 84, 11), dust: dust(80, 60, 30, 16) });
  } });

  // arcilla: una cueva pequeña con techo y suelo: estalactitas, una columna, un charco donde cae la gota y, al fondo,
  // la pared que se pierde en lo oscuro. Un murciélago duerme colgado del techo (al tocar la cueva, sale volando).
  def("cueva", { alive: true, wide: true, draw(u) {
    seed = 757;
    const cx = 130, cy = 84, rx = 106, ry = 56, fl = cy + ry * .42;
    // boca ancha con el suelo casi plano
    const d = curve(lump(cx, cy, rx, ry, 18, .05, 0).map(([x, y, a]) => [x, y > fl ? fl + (y - fl) * .3 : y, a]));
    const roof = x => cy - ry * Math.sqrt(Math.max(0, 1 - ((x - cx) / rx) ** 2));
    // dos suelos: el de adelante y, más tenue, uno al fondo
    const ledge = (x0, x1, y0, amp, n) => { const q = []; for (let i = 0; i <= n; i++) { const t = i / n; q.push([x0 + (x1 - x0) * t, y0 - Math.sin(t * Math.PI) * amp + rnd(-1.4, 1.4)]); } return q; };
    const yAt = (q, x) => { for (let i = 1; i < q.length; i++) if (x <= q[i][0]) { const [x0, y0] = q[i - 1], [x1, y1] = q[i]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return q[q.length - 1][1]; };
    const nearT = ledge(10, 250, fl - 2, 5, 10), farT = ledge(92, 214, fl - 11, 7, 7);
    // estalactitas en grupos, de largos distintos; la del centro gotea en el charco
    let st = "", sh = "", sg = "", sgf = "", cr = "";
    const hang = (x, L, w) => { const y = roof(x); st += drip(x, y - 8, L + 8, w); sh += `M${p(x - w * .55, y)}Q${p(x - w * .3, y + L * .55)} ${p(x - w * .08, y + L * .85)}`; return [x, y + L]; };
    for (const [x, L, w] of [[52, 9, 5], [64, 17, 6.5], [77, 7, 4.5], [131, 10, 5], [204, 8, 4.5], [215, 15, 6]]) hang(x, L * rnd(.85, 1.15), w);
    const tip = hang(116, 24, 7);
    // una columna: una estalactita y una estalagmita que se juntaron
    const xc = 174, yr = roof(xc), yf = yAt(nearT, xc), ym = yr + (yf - yr) * .55;
    st += drip(xc, yr - 8, ym - yr + 8, 8.5) + drip(xc, yf + 4, -(yf - ym + 4), 10) + `M${p(xc - 3, ym - 10)}Q${p(xc - 1.4, ym)} ${p(xc - 3, ym + 10)}L${p(xc + 3, ym + 10)}Q${p(xc + 1.4, ym)} ${p(xc + 3, ym - 10)}Z`;
    sh += `M${p(xc - 5, yr)}Q${p(xc - 3, yr + (ym - yr) * .5)} ${p(xc - 1.4, ym - 4)}M${p(xc - 6, yf)}Q${p(xc - 3.4, yf - (yf - ym) * .5)} ${p(xc - 1.6, ym + 6)}`;
    for (const [x, L, w] of [[80, 14, 7], [93, 7, 4.8], [228, 9, 6]]) sg += drip(x, yAt(nearT, x) + 4, -(L + 4), w);
    for (const [x, L, w] of [[140, 7, 3.6], [148, 4, 2.6], [198, 6, 3.4]]) sgf += drip(x, yAt(farT, x) + 3, -(L + 3), w);
    const px = tip[0] + 2, py = yAt(nearT, px) + 5;
    for (let i = 0; i < 6; i++) { const x = rnd(30, 236); if (Math.abs(x - px) > 26) cr += stone(x, yAt(nearT, x) + rnd(3, 9), rnd(1.6, 3.2)); }
    // el murciélago dormido, de cabeza (los ojitos titilan en lo oscuro)
    const bx = 150, by = roof(bx);
    const hangBat = `<g class="cu-hang" transform="translate(${f(bx)} ${f(by)}) scale(.8)"><circle class="cu-eg" cx="0" cy="20.4" r="10"/><path class="cu-hf" d="M-2,-4V2M2,-4V2"/><path class="cu-hb" d="M0,1C7,3 8,12 5,17C3,20 -3,20 -5,17C-8,12 -7,3 0,1Z"/><path class="cu-hw" d="M0,3Q1.6,10 0,17"/><circle class="cu-hb" cx="0" cy="20" r="3.6"/><path class="cu-hb" d="M-2.6,22L-3.4,26.4L-1,23.4ZM2.6,22L3.4,26.4L1,23.4Z"/><g class="cu-eyes"><circle cx="-1.4" cy="20.4" r="1"/><circle cx="1.4" cy="20.4" r="1"/></g></g>`;
    const defs = `<radialGradient id="${u}bk" cx=".5" cy=".62" r=".5"><stop offset="0" style="stop-color:var(--s5);stop-opacity:.24"/><stop offset=".6" style="stop-color:var(--s4);stop-opacity:.1"/><stop offset="1" style="stop-color:var(--s4);stop-opacity:0"/></radialGradient>`;
    const N = { d, g: `<g class="n"><path class="n-hole" d="${d}"/><path class="n-sh" d="${d}"/></g>` };
    const obj = `<g clip-path="url(#${u}h)"><ellipse fill="url(#${u}bk)" cx="146" cy="80" rx="86" ry="42"/><path class="cu-bkl" d="M82,68Q128,60 192,70M96,84Q140,78 204,86"/>`
      + `<path class="cu-far" d="${curve(farT, false)}L214,150L92,150Z"/><path class="cu-farr" d="${curve(farT, false)}"/><path class="cu-sgf" d="${sgf}"/>`
      + `<path class="cu-floor" d="${curve(nearT, false)}L262,160L-2,160Z"/><path class="cu-floorr" d="${curve(nearT, false)}"/>`
      + `<ellipse class="cu-pool" cx="${f(px)}" cy="${f(py)}" rx="19" ry="3.4"/><path class="cu-poolh" d="M${p(px - 11, py + 1.2)}Q${p(px - 2, py + 2.4)} ${p(px + 7, py + 1.6)}"/><ellipse class="cu-rip" cx="${f(tip[0])}" cy="${f(py)}" rx="11" ry="2"/><path class="n-cru" d="${cr}"/>`
      + `<path class="cu-st" d="${st}${sg}"/><path class="cu-sth" d="${sh}"/>${hangBat}`
      + `<path class="cu-drip" style="--fall:${f(py - tip[1] - 5.4)}px" d="M${p(tip[0], tip[1])}c-1.6,2.6 -2.4,4.2 0,5.4c2.4,-1.2 1.6,-2.8 0,-5.4Z"/></g>`;
    const bat = `<g class="cu-bat"><g class="cu-batw"><path d="M0,0C-4,-6 -12,-7 -18,-3C-14,-2 -12,1 -12,4C-9,1 -5,1 0,3Z"/><path d="M0,0C4,-6 12,-7 18,-3C14,-2 12,1 12,4C9,1 5,1 0,3Z"/></g><ellipse cx="0" cy="1.5" rx="3.2" ry="4.2"/><path d="M-2.4,-2L-1.6,-5L-.6,-2.4M2.4,-2L1.6,-5L.6,-2.4"/></g>`;
    return wrap(u, "0 0 260 152", N, { defs, obj, front: `<path class="n-top" pathLength="100" d="${d}"/>`, fx: `<g transform="translate(${f(bx)} ${f(by + 14)})">${bat}</g>` });
  } });
  // arcilla: una vasija de barro rota en tres tiestos (al tocarla, se vuelve a armar)
  def("vasija", { draw(u) {
    seed = 739;
    const N = niche(80, 70, 48, 46);
    const POT = "M65,34H95L92,40C90,44 90,46 92,48C110,56 116,72 110,86C106,96 98,102 90,104H70C62,102 54,96 50,86C44,72 50,56 68,48C70,46 70,44 68,40Z";
    const PAT = "M52,66L57,60L62,66L67,60L72,66L77,60L82,66L87,60L92,66L97,60L102,66L107,60L111,65M49,74H111M70,42H90" + [60, 70, 80, 90, 100].map(x => circ(x, 84, 1.6)).join("");
    const Z1 = "L130,51L106,56L92,50L79,57L66,49L54,56L30,52", Z2 = "L74,68L82,78L76,90L81,106L80,130";
    const defs = `<clipPath id="${u}a"><path d="M20,0H140V51${Z1}L20,52Z"/></clipPath><clipPath id="${u}b"><path d="M20,52L30,52L54,56L66,49L79,57${Z2}L20,130Z"/></clipPath><clipPath id="${u}c"><path d="M140,51L130,51L106,56L92,50L79,57${Z2}L140,130Z"/></clipPath>`;
    const piece = c => `<g clip-path="url(#${u}${c})"><path class="fd-clay" d="${POT}"/><path class="fd-pat" d="${PAT}"/><path class="fd-clayh" d="M60,58C54,66 54,80 60,90"/><path class="fd-pcrk" d="M30,52L54,56L66,49L79,57L92,50L106,56L130,51M79,57L74,68L82,78L76,90L81,106"/></g>`;
    const obj = `<g class="fd-sh fd-sh1">${piece("a")}</g><g class="fd-sh fd-sh2">${piece("b")}</g><g class="fd-sh fd-sh3">${piece("c")}</g>`;
    return wrap(u, "0 0 160 132", N, { defs, obj, cover: cover(40, 118, 110, 10), dust: dust(80, 72, 28, 30) });
  } });
  // arcilla: un cofre medio enterrado (se abre y saltan monedas al fondo del hueco)
  def("cofre", { draw(u) {
    seed = 743;
    const N = niche(85, 70, 58, 42, { n: 13 });
    const coins = [[-46, 30, -40], [-30, 34, 25], [-14, 36, -10], [34, 34, 30], [50, 28, -25], [18, 37, 15]].map(([dx, dy, r], i) => `<circle class="fd-coin" style="--dx:${dx}px;--dy:${dy}px;--r:${r}deg;--i:${i}" cx="85" cy="68" r="5"/>`).join("");
    const obj = `<g transform="rotate(-7 85 76)"><g class="fd-in"><path class="fd-pile" d="M57,70Q85,56 113,70Z"/><path class="fd-em" d="M80,60L85,51L90,60L85,66Z"/></g><path class="fd-wood" d="M52,68H118V98Q118,104 112,104H58Q52,104 52,98Z"/><path class="fd-plank" d="M52,82H118"/><path class="fd-band" d="M67,68V104M103,68V104"/><g class="fd-lid"><path class="fd-wood" d="M52,68V60Q52,43 85,43Q118,43 118,60V68Z"/><path class="fd-plank" d="M53,56Q85,49 117,56"/><path class="fd-band" d="M67,45.4V68M103,45.4V68"/></g><rect class="fd-lock" x="80" y="63" width="10" height="12" rx="2"/><path class="fd-kh" d="M85,67.4V71"/></g>`;
    return wrap(u, "0 0 170 124", N, { obj, fx: coins, cover: cover(100, 162, 104, 13), dust: dust(85, 74, 34, 24) });
  } });
  // arcilla: un colmillo de mastodonte que se mete en la pared del hueco
  def("colmillo", { draw(u) {
    seed = 751;
    const N = niche(86, 58, 66, 30, { n: 13, rot: -.2 });
    const A = [16, 80], C = [96, 96], B = [148, 28];
    let gl = "", hl = "";
    for (const t of [.08, .16, .24, .32, .4, .5]) { const [x, y] = qpt(A, C, B, t), [tx, ty] = qtan(A, C, B, t), w = (24 + (3 - 24) * t) / 2 * .9; gl += `M${p(x - ty * w, y + tx * w)}L${p(x + ty * w, y - tx * w)}`; }
    for (let t = .06; t <= .9; t += .06) { const [x, y] = qpt(A, C, B, t), [tx, ty] = qtan(A, C, B, t), w = (24 + (3 - 24) * t) / 2 * .45; hl += (hl ? "L" : "M") + p(x + ty * w, y - tx * w); }
    const obj = `<g class="fd-tk"><path class="fd-ivory" d="${limbC(A, C, B, 24, 3)}"/><path class="fd-grow" d="${gl}"/><path class="fd-gl" d="${hl}"/></g>`;
    return wrap(u, "0 0 170 112", N, { obj, clip: true, cover: cover(4, 66, 90, 13), dust: dust(90, 62, 40, 16) });
  } });

  // carbón: vértebras de titanoboa en una zanja que serpentea (al tocarlas, una onda las recorre)
  def("titanoboa", { wide: true, draw(u) {
    seed = 761;
    const S = t => [18 + 204 * t, 62 + 15 * Math.sin(TAU * .85 * t + .5)];
    const Lp = [], Rp = [];
    for (let i = 0; i <= 24; i++) {
      const t = i / 24, [x, y] = S(t), [x2, y2] = S(Math.min(1, t + .01)), [x1, y1] = S(Math.max(0, t - .01)), tx = x2 - x1, ty = y2 - y1, l = Math.hypot(tx, ty) || 1, w = 13 + 9 * Math.sin(Math.PI * t) + rnd(-1.5, 1.5);
      Lp.push([x - ty / l * w, y + tx / l * w]); Rp.push([x + ty / l * w, y - tx / l * w]);
    }
    const N = hollow(Lp.concat(Rp.reverse()), { rims: false, ncr: 4 });
    // la columna: vértebras en cadena a lo largo de la zanja, cada una con sus apófisis y un par de costillas hacia atrás
    let vs = "";
    for (let i = 0; i < 16; i++) {
      const t = .04 + i * .0613, [x, y] = S(t), [x2, y2] = S(t + .01), a = Math.atan2(y2 - y, x2 - x) / R, k = .8 + .32 * Math.sin(Math.PI * t), rl = i > 0 && i < 15;
      vs += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(k)})"><g class="fd-v" style="--i:${i}">${rl ? `<path class="fd-rib" d="M-1,-5Q-6,-14 -13,-19.5M-1,5Q-6,14 -13,19.5"/>` : ""}<path class="fd-vb" d="M-5.6,-4.2C-2,-5.8 2,-5.8 5.6,-4.2L5.6,4.2C2,5.8 -2,5.8 -5.6,4.2ZM-2.6,-4.6L.4,-9.8L3.6,-4.6ZM-2.6,4.6L.4,9.8L3.6,4.6Z"/><path class="fd-vr" d="M-3.8,0H3.8"/></g></g>`;
    }
    return wrap(u, "0 0 240 124", N, { obj: vs, clip: true, cover: cover(186, 252, 86, 16), dust: dust(120, 62, 90, 12) });
  } });
  // carbón: el caparazón de Carbonemys (al tocarlo, sus escudos se encienden uno a uno)
  def("tortuga", { draw(u) {
    seed = 769;
    const N = niche(85, 62, 62, 42, { n: 13 });
    const out = lump(85, 60, 47, 33, 16, .03, 0), inn = scaleP(out, 85, 60, .78);
    let rad = "", cl = "", sc = "";
    out.forEach((q, i) => { rad += `M${p(inn[i][0], inn[i][1])}L${p(q[0], q[1])}`; });
    [57, 71, 85, 99, 113].forEach((x, i) => { sc += `<path class="fd-sc" style="--i:${i}" d="M${f(x - 6.6)},60L${f(x - 3.3)},50.6H${f(x + 3.3)}L${f(x + 6.6)},60L${f(x + 3.3)},69.4H${f(x - 3.3)}Z"/>`; });
    for (const x of [64, 78, 92, 106]) { const yt = 60 - 25.7 * Math.sqrt(Math.max(0, 1 - ((x - 85) / 36.7) ** 2)); cl += `M${x},50.6L${x},${f(yt)}M${x},69.4L${x},${f(120 - yt)}`; }
    const obj = `<path class="fd-carap" d="${curve(out)}"/><path class="fd-scl" d="${curve(inn)}${rad}${cl}"/>${sc}<path class="fd-crk2" d="M44,44L56,54L52,63L64,74L60,86"/>`;
    return wrap(u, "0 0 170 124", N, { obj, cover: cover(18, 84, 100, 13), dust: dust(85, 60, 36, 22) });
  } });
  // carbón: una hoja fósil con punta de gotero, de las primeras selvas (al tocarla, sus nervios se vuelven verdes)
  def("hoja", { draw(u) {
    seed = 773;
    const N = niche(80, 62, 56, 44, { slab: true, n: 12 });
    const bx = 34, by = 92, ang = -33, len = 104, w = 23, a = ang * R, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
    let vn = `M${p(bx - ux * 8, by - uy * 8)}L${p(bx + ux * len, by + uy * len)}`;
    for (let s = .16; s < .9; s += .1) {
      const x = bx + ux * len * s, y = by + uy * len * s, wd = w * 1.05 * Math.sin(Math.PI * Math.pow(s, .8));
      for (const sg of [-1, 1]) vn += `M${p(x, y)}Q${p(x + ux * wd * .3 + nx * sg * wd * .45, y + uy * wd * .3 + ny * sg * wd * .45)} ${p(x + ux * wd * .7 + nx * sg * wd * .7, y + uy * wd * .7 + ny * sg * wd * .7)}`;
    }
    const tx = bx + ux * len, ty = by + uy * len;
    const obj = `<path class="fd-leaf" d="${leaf(bx, by, ang, len, w)}"/><path class="fd-vein" pathLength="1" d="${vn}"/><path class="fd-dripl" d="M${p(tx, ty)}q${f(ux * 6 + nx * 2)},${f(uy * 6 + ny * 2)} ${f(ux * 9 + nx * 6)},${f(uy * 9 + ny * 6)}"/>`;
    return wrap(u, "0 0 160 124", N, { obj, clip: true, cover: cover(96, 152, 104, 11), dust: dust(80, 62, 36, 26) });
  } });
  // carbón: ámbar con un insecto atrapado
  def("ambar", { draw(u) {
    seed = 787;
    const N = niche(70, 64, 44, 44, { n: 11 });
    const T = "translate(70 66) rotate(12) scale(1.55) translate(-32 -38)";
    const obj = `<g transform="${T}"><path class="fd-amb" d="M32,12C41,25 48,33 48,42C48,51 41,57 32,57S16,51 16,42C16,33 23,25 32,12Z"/><g class="fd-bug"><path d="M28,44C28,40 32,38 35,40C37,42 35,46 31,46C29,46 28,45 28,44Z"/><path class="fd-legs" d="M31,40L26,34M33,40L37,33M29,46L25,50M33,46L37,50"/></g><path class="fd-ambh" d="M24,34C26,28 29,23 31,20"/></g>${TW(58, 40, 0, 4)}`;
    return wrap(u, "0 0 140 124", N, { obj, cover: cover(30, 96, 100, 11), dust: dust(70, 66, 22, 26) });
  } });

  // lutita negra: una amonita del mar de hace 120 millones de años (al tocarla, su espiral se enciende)
  def("amonita", { draw(u) {
    seed = 797;
    const N = niche(80, 66, 54, 50, { n: 13 });
    const obj = `<path class="fd-am" d="${curve(lump(80, 66, 42, 41, 16, .015, 0))}"/><path class="fd-amr" d="${spiral(80, 66, 3, 39, 3.2, 54)}"/><path class="fd-spg" pathLength="1" d="${spiralLine(80, 66, 3, 39, 3.2)}"/>`;
    return wrap(u, "0 0 160 132", N, { obj, cover: cover(72, 156, 108, 15), dust: dust(80, 66, 34, 34) });
  } });
  // lutita negra: esmeraldas que crecen en una veta blanca de calcita
  def("esmeralda", { draw(u) {
    seed = 809;
    const N = niche(80, 62, 52, 40, { n: 12 });
    const C = t => [-6 + 172 * t, 108 - 84 * t + Math.sin(t * 7) * 4], Lv = [], Rv = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, [x, y] = C(t), w = 7 + rnd(-2, 2.5); Lv.push([x - 3, y - w]); Rv.push([x + 3, y + w]); }
    const vein = curve(Lv.concat(Rv.reverse()));
    let cr = "", fc = "";
    for (const [t, ang, Lc, W] of [[.33, -118, 30, 6.5], [.45, -92, 40, 8], [.56, -70, 32, 7], [.65, -100, 22, 5]]) {
      const [x, y] = C(t), a = ang * R, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux;
      const b1 = [x - nx * W, y - ny * W], b2 = [x + nx * W, y + ny * W], s1 = [b1[0] + ux * Lc * .78, b1[1] + uy * Lc * .78], s2 = [b2[0] + ux * Lc * .78, b2[1] + uy * Lc * .78], t1 = [x + ux * Lc - nx * W * .35, y + uy * Lc - ny * W * .35], t2 = [x + ux * Lc + nx * W * .35, y + uy * Lc + ny * W * .35];
      cr += `M${p(...b1)}L${p(...s1)}L${p(...t1)}L${p(...t2)}L${p(...s2)}L${p(...b2)}Z`;
      fc += `M${p(x, y)}L${p((t1[0] + t2[0]) / 2, (t1[1] + t2[1]) / 2)}M${p(...s1)}L${p(...s2)}`;
    }
    const obj = `<path class="fd-vn in" clip-path="url(#${u}h)" d="${vein}"/><path class="fd-cry" d="${cr}"/><path class="fd-cryf" d="${fc}"/>${TW(70, 40, 0)}${TW(98, 46, 1, 4)}`;
    return wrap(u, "0 0 160 124", N, { under: `<path class="fd-vn" d="${vein}"/>`, obj, cover: cover(92, 152, 98, 10), dust: dust(80, 60, 30, 24) });
  } });
  // lutita negra: un pez fósil en una laja (al tocarlo, coletea y suelta burbujas)
  def("pez", { draw(u) {
    seed = 811;
    const N = niche(85, 56, 66, 38, { slab: true, n: 12 });
    const A = [46, 57], C = [88, 46], B = [130, 54];
    let ribs = "", fins = "";
    for (let t = .08; t <= .82; t += .055) {
      const [x, y] = qpt(A, C, B, t), [tx, ty] = qtan(A, C, B, t), nx = -ty, ny = tx, dp = 15 * Math.sin(Math.PI * Math.min(1, t * 1.15 + .05)) + 2;
      for (const sg of [-1, 1]) ribs += `M${p(x, y)}q${f(tx * 3 + nx * sg * dp * .6)},${f(ty * 3 + ny * sg * dp * .6)} ${f(tx * 5 + nx * sg * dp)},${f(ty * 5 + ny * sg * dp)}`;
      if (t > .38 && t < .62) fins += `M${p(x + nx * -dp, y + ny * -dp)}l${f(tx * 4 - nx * 9)},${f(ty * 4 - ny * 9)}`;
      if (t > .56 && t < .74) fins += `M${p(x + nx * dp, y + ny * dp)}l${f(tx * 4 + nx * 8)},${f(ty * 4 + ny * 8)}`;
    }
    const obj = `<g class="fd-fish"><path class="fd-fbody" d="M22,56C36,38 90,34 132,50C136,52 136,56 132,58C90,72 36,74 22,56Z"/><path class="fd-fb" d="M${p(...A)}Q${p(...C)} ${p(...B)}${ribs}${fins}M48,47C40,43 28,47 22,56C28,64 40,68 48,66M23,58L36,61M130,54L146,38M130,54L149,46M130,54L150,54M130,54L149,62M130,54L146,70M146,38Q142,54 146,70"/><circle class="fd-fb" cx="35" cy="54" r="3.6"/></g>`;
    const fx = [0, 1, 2].map(i => `<circle class="fd-bub" style="--i:${i}" cx="20" cy="${52 - i * 2}" r="${f(2 + i * .6)}"/>`).join("");
    return wrap(u, "0 0 170 112", N, { obj, clip: true, fx, dust: dust(85, 56, 44, 20) });
  } });

  // roca madre: una geoda abierta, con amatistas y cuarzo
  def("geoda", { draw(u) {
    seed = 821;
    const N = niche(75, 64, 50, 44, { n: 12 });
    const rind = lump(75, 62, 34, 32, 13, .1, 0), ag1 = scaleP(rind, 75, 62, .84), ag2 = scaleP(rind, 75, 62, .74), cav = scaleP(rind, 75, 62, .62);
    // la cavidad forrada de cristales que apuntan al centro: una fila larga junto a la pared y otra corta delante
    let am = "", qz = "", fc = "", pits = "";
    const ring = [];
    cav.forEach((q, i) => { const r2 = cav[(i + 1) % cav.length]; ring.push(q, [(q[0] + r2[0]) / 2, (q[1] + r2[1]) / 2]); });
    const prism = (q, k, w, qtz) => {
      const dx = 75 - q[0], dy = 62 - q[1], a = Math.atan2(dy, dx), nx = -Math.sin(a) * w, ny = Math.cos(a) * w, tx = q[0] + dx * k, ty = q[1] + dy * k;
      const d = `M${p(q[0] - nx, q[1] - ny)}L${p(tx - nx * .45 - dx * .06, ty - ny * .45 - dy * .06)}L${p(tx, ty)}L${p(tx + nx * .45 - dx * .06, ty + ny * .45 - dy * .06)}L${p(q[0] + nx, q[1] + ny)}Z`;
      if (qtz) qz += d; else am += d;
      fc += `M${p(q[0], q[1])}L${p(tx, ty)}`;
    };
    ring.forEach((q, i) => prism(q, rnd(.34, .52), rnd(2.6, 3.8), i % 7 === 3));
    ring.forEach((q, i) => { const r2 = ring[(i + 1) % ring.length]; prism([(q[0] * 2 + r2[0]) / 3 + (75 - q[0]) * .2, (q[1] * 2 + r2[1]) / 3 + (62 - q[1]) * .2], rnd(.2, .34), rnd(1.8, 2.8), i % 5 === 2); });
    for (let i = 0; i < 10; i++) { const a = rnd(0, TAU), r = rnd(.86, .96); pits += circ(75 + Math.cos(a) * 34 * r, 62 + Math.sin(a) * 32 * r, rnd(.7, 1.4)); }
    const obj = `<path class="fd-rind" d="${curve(rind)}"/><path class="fd-pits" d="${pits}"/><path class="fd-agate" d="${curve(ag1)}${curve(ag2)}"/><path class="fd-cav" d="${curve(cav)}"/><path class="fd-ame" d="${am}"/><path class="fd-qz" d="${qz}"/><path class="fd-amf" d="${fc}"/>${TW(66, 56, 0, 4.5)}${TW(84, 68, 1, 4)}${TW(78, 52, 2, 3.4)}`;
    return wrap(u, "0 0 150 124", N, { obj, cover: cover(28, 96, 104, 11), dust: dust(75, 62, 26, 24) });
  } });
  // roca madre: oro en una veta de cuarzo
  def("oro", { draw(u) {
    seed = 829;
    const N = niche(80, 58, 54, 34, { n: 12 });
    const C = t => [-4 + 168 * t, 72 - 26 * t + Math.sin(t * 9) * 3], Lv = [], Rv = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12, [x, y] = C(t), w = 6 + rnd(-1.5, 2); Lv.push([x, y - w]); Rv.push([x, y + w]); }
    const vein = curve(Lv.concat(Rv.reverse()));
    let au = "", fl = "";
    for (const [t, r] of [[.33, 8], [.46, 10], [.6, 7], [.71, 5.5]]) { const [x, y] = C(t); au += stone(x, y, r, .74, 8, .22); }
    for (let i = 0; i < 7; i++) { const [x, y] = C(rnd(.28, .8)); fl += stone(x + rnd(-6, 6), y + rnd(-5, 5), rnd(1, 1.8), .8, 5, .25); }
    const obj = `<path class="fd-vn in" clip-path="url(#${u}h)" d="${vein}"/><path class="fd-au" d="${au}"/><path class="fd-auf" d="${fl}"/>${TW(60, 56, 0, 4.5)}${TW(84, 48, 1, 4)}${TW(104, 46, 2, 3.4)}`;
    return wrap(u, "0 0 160 112", N, { under: `<path class="fd-vn" d="${vein}"/>`, obj, cover: cover(100, 152, 90, 10), dust: dust(80, 58, 32, 18) });
  } });
  const find = (k, u) => FIND[k] ? FIND[k].draw(u) : "";
  const FMETA = Object.fromEntries(Object.entries(FIND).map(([k, o]) => [k, { alive: !!o.alive, wide: !!o.wide }]));

  // el lecho del cronosaurio: la roca limpia alrededor del esqueleto, con las marcas del cincel
  const KRBED = (() => {
    seed = 611;
    const pts = lump(168, 94, 160, 48, 18, .06, 0), d = curve(pts);
    let ch = "", cr = "";
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + rnd(-.1, .1), x = 168 + Math.cos(a) * 160 * rnd(1.0, 1.05), y = 94 + Math.sin(a) * 48 * rnd(1.02, 1.12), l = rnd(4, 9); ch += `M${p(x, y)}l${f(Math.cos(a) * l)},${f(Math.sin(a) * l * .6)}`; }
    for (let i = 0; i < 9; i++) { const a = rnd(.4, 2.7); cr += stone(168 + Math.cos(a) * 152 * rnd(.7, .96), 94 + Math.sin(a) * 46 * rnd(.72, .96), rnd(1.6, 3.6)); }
    return `<svg class="kr-bed" viewBox="0 0 320 150" aria-hidden="true" focusable="false"><path class="kb-f" d="${d}"/><path class="kb-sh" d="${d}"/><path class="kb-top" pathLength="100" d="${d}"/><path class="kb-lip" pathLength="100" d="${d}"/><path class="kb-ch" d="${ch}"/><path class="kb-cr" d="${cr}"/></svg>`;
  })();
  // la guarida: la boca de una cueva alrededor de su contenido, con estalactitas y estalagmitas
  function cave(w, h, sd, cx, cy, rx, ry) {
    seed = sd;
    // boca casi rectangular (superelipse): deja sitio al contenido y sigue pareciendo excavada
    const E = (a, k = 1) => { const c = Math.cos(a), s = Math.sin(a); return [cx + Math.sign(c) * Math.pow(Math.abs(c), .55) * rx * k, cy + Math.sign(s) * Math.pow(Math.abs(s), .55) * ry * k]; };
    const pts = []; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, [x, y] = E(a, 1 + rnd(-.03, .03)); pts.push([x, y, a]); }
    const d = curve(pts);
    // estalactitas en grupos, con huecos entre ellos, casi todas cortas y unas pocas largas; estalagmitas sueltas
    let st = "", sh = "", sg = "";
    for (let a = 3.66; a < 5.8; a += rnd(.06, .18)) {
      if (rnd(0, 1) < .32) continue;
      const [x, y] = E(a, .99), big = rnd(0, 1) < .2, L = (big ? rnd(26, 44) : rnd(7, 18)) * Math.pow(-Math.sin(a), 2), wd = big ? rnd(8, 12) : rnd(4.5, 8);
      st += drip(x, y - 8, L + 8, wd); sh += `M${p(x - wd * .55, y)}Q${p(x - wd * .3, y + L * .55)} ${p(x - wd * .08, y + L * .85)}`;
    }
    for (let a = .7; a < 2.45; a += rnd(.16, .34)) {
      if (rnd(0, 1) < .35) continue;
      const [x, y] = E(a, .99), L = rnd(6, 20) * Math.pow(Math.sin(a), 2), wd = rnd(7, 13);
      sg += drip(x, y + 8, -(L + 8), wd);
    }
    const id = "vzCv" + sd;
    return `<svg class="vz-cave-svg" width="${Math.round(w)}" height="${Math.round(h)}" viewBox="0 0 ${Math.round(w)} ${Math.round(h)}" aria-hidden="true" focusable="false"><defs><clipPath id="${id}"><path d="${d}"/></clipPath><radialGradient id="${id}g" cx=".3" cy=".55" r=".7"><stop offset="0" stop-color="#e6c487" stop-opacity=".15"/><stop offset="1" stop-color="#e6c487" stop-opacity="0"/></radialGradient></defs><path class="cave-f" d="${d}"/><path d="${d}" fill="url(#${id}g)"/><path class="cave-sh" d="${d}"/><g clip-path="url(#${id})"><path class="cave-st" d="${st}"/><path class="cave-sth" d="${sh}"/><path class="cave-sg" d="${sg}"/></g><path class="cave-rim" pathLength="100" d="${d}"/></svg>`;
  }

  /* ---------- la fórmula de la pintura ----------
     p = cantos escuchados del árbol / cantos del árbol (0…1). Cada canto pinta la misma cantidad de árbol, no la misma
     altura: A(y) es la fracción del dibujo que queda por debajo de la altura y (medida una vez en un lienzo pequeño), y la
     línea de color se pone en y_p = A⁻¹(p). Un degradado de ±b la suaviza: L(p) = y_p + b·(1 − 2p), así con p = 0 no se
     ve nada pintado y con p = 1 el árbol queda entero. */
  const PROF = {};
  function profile(id) {
    if (PROF[id]) return PROF[id];
    const s = .25, W = 100, H = 200, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    const g = cv.getContext("2d"); g.scale(s, s); g.lineWidth = 3;
    const svg = trees[id].paint;
    for (const m of svg.matchAll(/<path class="[^"]*"(?: style="([^"]*)")? d="([^"]+)"/g)) { const P = new Path2D(m[2]); if (/fill:/.test(m[1] || "")) g.fill(P); else g.stroke(P); }
    for (const m of svg.matchAll(/<circle[^>]* cx="([\d.]+)" cy="([\d.]+)" r="([\d.]+)"/g)) { g.beginPath(); g.arc(+m[1], +m[2], +m[3], 0, 6.2832); g.fill(); }
    const px = g.getImageData(0, 0, W, H).data, rows = new Float64Array(H + 1);
    for (let y = H - 1; y >= 0; y--) { let a = 0; for (let x = 0; x < W; x++) a += px[(y * W + x) * 4 + 3]; rows[y] = rows[y + 1] + a; }
    const tot = rows[0] || 1;
    return (PROF[id] = { rows: Array.from(rows, v => v / tot), s });
  }
  function paintLine(id, p, b = 30) {
    if (!(p > 0)) return 800 + b;
    p = Math.min(1, p);
    let rows, s;
    try { ({ rows, s } = profile(id)); } catch { return 630 - p * (630 - trees[id].top + 56); }   // sin lienzo: por altura
    let y = rows.length - 1;
    while (y > 0 && rows[y] < p - 1e-9) y--;
    return y / s + b * (1 - 2 * p);
  }
  return { trees, paintLine, PAINT_DEFS, BIRD, WING, KRONOS, CR, SEED, GLYPH, NOTE, X, CHEV, frond, blob,
    soil, soilVars, GRAIN, FIND_DEFS, find, FIND: FMETA, KRBED, cave };
})();
