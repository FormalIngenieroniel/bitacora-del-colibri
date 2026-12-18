// Genera catalogos.sql (países, roles, preguntas, pistas, opciones, regiones,
// ODS y proyectos) a partir de los datos de la web, para que la base use
// exactamente los mismos códigos que la página.
//
// Uso, desde la carpeta del proyecto:
//   node datos/generar-catalogos.mjs
// Escribe datos/catalogos.sql. Vuelvan a correrlo (y luego catalogos.sql en la
// base) cada vez que cambien listen-data.js o map-data.js. Nunca borra: lo que
// ya no está en la web queda en la base para no romper respuestas viejas
// (las preguntas que desaparecen quedan con activa = false).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const AQUI = dirname(fileURLToPath(import.meta.url));
const WEB = join(AQUI, "..");

const caja = {};
caja.window = caja;
vm.createContext(caja);
for (const f of ["listen-data.js", "map-data.js"]) vm.runInContext(readFileSync(join(WEB, f), "utf8"), caja, { filename: f });
const L = caja.LISTEN_DATA, M = caja.MAP_DATA;
if (!L || !M) throw new Error("No encontré LISTEN_DATA o MAP_DATA en listen-data.js / map-data.js");

// ISO de 3 letras y subregión de la ONU (M49): México va con Centroamérica.
// Si prefieren otra agrupación, cámbienla aquí.
const PAISES = {
  AR: ["ARG", "Sudamérica"], BO: ["BOL", "Sudamérica"], BR: ["BRA", "Sudamérica"], CL: ["CHL", "Sudamérica"],
  CO: ["COL", "Sudamérica"], EC: ["ECU", "Sudamérica"], GY: ["GUY", "Sudamérica"], PY: ["PRY", "Sudamérica"],
  PE: ["PER", "Sudamérica"], SR: ["SUR", "Sudamérica"], UY: ["URY", "Sudamérica"], VE: ["VEN", "Sudamérica"],
  BZ: ["BLZ", "Centroamérica"], CR: ["CRI", "Centroamérica"], SV: ["SLV", "Centroamérica"], GT: ["GTM", "Centroamérica"],
  HN: ["HND", "Centroamérica"], MX: ["MEX", "Centroamérica"], NI: ["NIC", "Centroamérica"], PA: ["PAN", "Centroamérica"],
  AG: ["ATG", "Caribe"], BS: ["BHS", "Caribe"], BB: ["BRB", "Caribe"], CU: ["CUB", "Caribe"], DM: ["DMA", "Caribe"],
  DO: ["DOM", "Caribe"], GD: ["GRD", "Caribe"], HT: ["HTI", "Caribe"], JM: ["JAM", "Caribe"], KN: ["KNA", "Caribe"],
  LC: ["LCA", "Caribe"], VC: ["VCT", "Caribe"], TT: ["TTO", "Caribe"],
  CA: ["CAN", "Norteamérica"], US: ["USA", "Norteamérica"],
  XX: [null, "Otro"],
};

const avisos = [];
const sql = v => v == null ? "NULL" : typeof v === "number" || typeof v === "boolean" ? String(v) : "'" + String(v).replace(/'/g, "''") + "'";
function upsert(tabla, cols, llave, filas) {
  if (!filas.length) return `-- ${tabla}: sin filas\n`;
  const resto = cols.filter(c => !llave.includes(c));
  return `INSERT INTO ${tabla} (${cols.join(", ")}) VALUES\n` +
    filas.map(f => "  (" + cols.map(c => sql(f[c])).join(", ") + ")").join(",\n") +
    `\nON CONFLICT (${llave.join(", ")}) DO ` +
    (resto.length ? "UPDATE SET " + resto.map(c => `${c} = EXCLUDED.${c}`).join(", ") : "NOTHING") + ";\n";
}
const unico = (filas, k, que) => {
  const vistos = new Set();
  for (const f of filas) { if (vistos.has(f[k])) throw new Error(`${que} repetido: ${f[k]}`); vistos.add(f[k]); }
};

// países
const paises = L.countries.map(c => {
  const x = PAISES[c.id];
  if (!x) avisos.push(`país ${c.id} sin subregión: queda en «Otro» (agréguenlo a PAISES)`);
  return { codigo: c.id, iso3: x ? x[0] : null, nombre_es: c.es, nombre_en: c.en, subregion: x ? x[1] : "Otro" };
});
unico(paises, "codigo", "país");

// roles
const roles = L.roles.map((r, i) => ({ codigo: r.id, nombre_es: r.es, nombre_en: r.en, orden: i + 1 }));

// preguntas: 5 árboles, el cronosaurio, la propuesta del mapa y los trinos
const K = L.kronos, mangle = L.trees.find(t => t.id === "mangle");
const preguntas = [
  ...L.trees.map((t, i) => ({ codigo: t.id, bloque: "arbol", tipo: "abierta", texto_es: t.q.es, texto_en: t.q.en,
    arbol: t.id, arbol_es: t.n.es, arbol_en: t.n.en, orden: i + 1 })),
  { codigo: K.id, bloque: "cronosaurio", tipo: "abierta", texto_es: K.q.es, texto_en: K.q.en,
    arbol: K.id, arbol_es: K.n.es, arbol_en: K.n.en, orden: L.trees.length + 1 },
  // «Proponer un proyecto» en el mapa: la web llena {r} con la región y guarda el canto en el manglar
  { codigo: "propuesta", bloque: "mapa", tipo: "abierta", texto_es: L.ui.es.prop_q, texto_en: L.ui.en.prop_q,
    arbol: "mangle", arbol_es: mangle && mangle.n.es, arbol_en: mangle && mangle.n.en, orden: L.trees.length + 2 },
  ...L.quick.map((q, i) => ({ codigo: q.id, bloque: "trinos",
    tipo: q.scale ? "escala" : q.multi ? "opcion_multiple" : "opcion_unica",
    texto_es: q.q.es, texto_en: q.q.en,
    escala_min: q.scale ? 1 : null, escala_max: q.scale || null,
    escala_etiquetas_es: q.scale ? `1 = ${q.lo.es} · ${q.scale} = ${q.hi.es}` : null,
    escala_etiquetas_en: q.scale ? `1 = ${q.lo.en} · ${q.scale} = ${q.hi.en}` : null,
    orden: 20 + i + 1 })),
].map(p => ({ arbol: null, arbol_es: null, arbol_en: null, escala_min: null, escala_max: null,
  escala_etiquetas_es: null, escala_etiquetas_en: null, activa: true, ...p }));
unico(preguntas, "codigo", "código de pregunta");

// pistas: las de cada árbol y las cuatro preguntas de los proyectos del mapa (van con el manglar)
const pistas = [
  ...L.trees.flatMap(t => (t.hints || []).map((h, j) => ({ codigo: `${t.id}.${j + 1}`, pregunta_codigo: t.id,
    contexto: "arbol", orden: j + 1, texto_es: h.q.es, texto_en: h.q.en }))),
  ...(M.ui.es.qs || []).map((q, j) => ({ codigo: `proyecto.${j + 1}`, pregunta_codigo: "mangle",
    contexto: "proyecto", orden: 10 + j + 1, texto_es: q, texto_en: (M.ui.en.qs || [])[j] || q })),
];
unico(pistas, "codigo", "código de pista");

// opciones de los trinos de selección
const opciones = L.quick.flatMap(q => (q.opts || []).map((o, j) => ({ pregunta_codigo: q.id, codigo: o.id,
  texto_es: o.es, texto_en: o.en, orden: j + 1 })));

// regiones, ODS y proyectos del mapa
const regiones = Object.entries(M.regions).map(([codigo, r]) => ({ codigo, nombre_es: r.n.es, nombre_en: r.n.en }));
const ods = Object.entries(M.ods).map(([n, o]) => ({ numero: +n, nombre_es: o.es, nombre_en: o.en }));
// mismo código que arma map.js (región + orden dentro de la región), salvo que el proyecto traiga «code» propio
const porRegion = {};
const proyectos = M.projects.map(p => {
  porRegion[p.r] = (porRegion[p.r] || 0) + 1;
  return { codigo: p.code || `${p.r}-${porRegion[p.r]}`, region_codigo: p.r, nombre_es: p.name.es, nombre_en: p.name.en,
    ciudad: p.city || null, anio: p.year || null, ods: p.ods || [] };
});
unico(proyectos, "codigo", "código de proyecto");
if (!M.projects.some(p => p.code)) avisos.push("los proyectos no traen «code» fijo: el código sale del orden (MET-1, MET-2…); fijarlo antes de usar datos reales (ver LEEME)");
const proyectosOds = proyectos.flatMap(p => p.ods.map(n => ({ proyecto_codigo: p.codigo, ods_numero: n })));

// Sin fecha a propósito: los mismos datos dan siempre el mismo archivo, así
// Git (y la revisión automática del repositorio) solo muestran cambios reales.
const salida = `-- GENERADO por generar-catalogos.mjs desde listen-data.js y map-data.js.
-- No editar a mano: cambien la web y vuelvan a generarlo. Se puede correr varias veces.
SET client_encoding = 'UTF8';
SET search_path = public, pg_temp;

BEGIN;

${upsert("paises", ["codigo", "iso3", "nombre_es", "nombre_en", "subregion"], ["codigo"], paises)}
${upsert("roles", ["codigo", "nombre_es", "nombre_en", "orden"], ["codigo"], roles)}
${upsert("preguntas", ["codigo", "bloque", "tipo", "texto_es", "texto_en", "arbol", "arbol_es", "arbol_en",
  "escala_min", "escala_max", "escala_etiquetas_es", "escala_etiquetas_en", "orden", "activa"], ["codigo"], preguntas)}
UPDATE preguntas SET activa = false WHERE codigo NOT IN (${preguntas.map(p => sql(p.codigo)).join(", ")});

${upsert("pistas", ["codigo", "pregunta_codigo", "contexto", "orden", "texto_es", "texto_en"], ["codigo"], pistas)}
${upsert("opciones", ["pregunta_codigo", "codigo", "texto_es", "texto_en", "orden"], ["pregunta_codigo", "codigo"], opciones)}
${upsert("regiones", ["codigo", "nombre_es", "nombre_en"], ["codigo"], regiones)}
${upsert("ods", ["numero", "nombre_es", "nombre_en"], ["numero"], ods)}
${upsert("proyectos", ["codigo", "region_codigo", "nombre_es", "nombre_en", "ciudad", "anio"], ["codigo"], proyectos)}
DELETE FROM proyectos_ods WHERE proyecto_codigo IN (${proyectos.map(p => sql(p.codigo)).join(", ")});
${upsert("proyectos_ods", ["proyecto_codigo", "ods_numero"], ["proyecto_codigo", "ods_numero"], proyectosOds)}
COMMIT;
`;
const destino = join(AQUI, "catalogos.sql");
writeFileSync(destino, salida, "utf8");
console.log(`Escribí ${destino}`);
console.log(`  ${paises.length} países · ${roles.length} roles · ${preguntas.length} preguntas · ${pistas.length} pistas · ` +
  `${opciones.length} opciones · ${regiones.length} regiones · ${ods.length} ODS · ${proyectos.length} proyectos`);
for (const a of avisos) console.log("  Ojo: " + a);
